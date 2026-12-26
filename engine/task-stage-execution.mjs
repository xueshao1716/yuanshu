import path from 'node:path';
import { createClientDelivery } from './client-delivery.mjs';
import { canonicalArtifactPath, evidenceHash, inspectArtifacts } from './task-evidence-artifacts.mjs';
import { STAGE_ACCEPT, STAGE_PLAN, STAGE_RECEIPT_TOOLS, sameStagePath, taskStageRequirements, validateTaskStagePlan } from './task-stage-plan.mjs';
import {
  TASK_STAGE_WRITE_TOOLS as WRITE, artifactCheck, checkTaskStageCompletion, evidenceFailures,
  fileSnapshot, journalStamp, matchingReceipt, safelyGetReceipts, stampedReceipt,
} from './task-stage-evidence.mjs';

export { checkTaskStageCompletion } from './task-stage-evidence.mjs';

const MAX_ATTEMPTS = 3;
const READ_ONLY = new Set([...STAGE_RECEIPT_TOOLS, 'search_files', 'activate_skill', 'list_channels', 'request_tool', 'todo_read']);
const failure = (text, denied = false) => ({ text, isError: true, ...(denied ? { denied, stageRejected: true } : {}) });
const success = text => ({ text, isError: false });
const currentStage = state => state.stages.find(stage => stage.status === 'active');

export function createTaskStageExecution({ runId, wsRoot, effects, message, restored, legacyResume = false, save, note, contract, host }) {
  const requirements = taskStageRequirements(message, wsRoot);
  if (!runId) return null;
  if (requirements?.kind === 'client-packages' && !contract) {
    if (contract === null) return null;
    contract = requirements;
  }
  if (contract) return createClientDelivery({ contract, runId, effects, save, restored, host, note, legacyResume });
  if (!runId || !wsRoot || !effects || typeof save !== 'function' || legacyResume && restored == null) return null;
  if (!restored && !requirements) return null;
  let state = restored;
  const persist = next => { save(next); state = next; };
  const notify = text => { try { note?.(text); } catch {} };
  if (!state) persist({ v: 1, runId, requirements, stages: [], blocked: null, control: null });
  const goodState = state.v === 1 && state.runId === runId && state.requirements && Array.isArray(state.stages);
  const block = (code, message) => {
    persist({ ...state, blocked: { code, message } });
    notify(message);
  };
  const blocker = () => goodState ? state.blocked?.message || null : '无法核对本次运行的阶段记录，请开启新任务。';
  const reason = () => goodState ? state.blocked?.code || null : 'task_stage_state';

  if (goodState && (!state.blocked || state.blocked.code === 'task_stage_changed')) {
    const accepted = state.stages.filter(stage => ['passed', 'invalidated'].includes(stage.status));
    const changed = evidenceFailures({ wsRoot, effects, runId, stages: accepted });
    const stages = state.stages.map(stage => {
      if (!accepted.includes(stage)) return stage;
      const dependency = stage.dependsOn.find(id => changed.has(id));
      if (dependency && !changed.has(stage.id)) changed.set(stage.id, '依赖阶段 ' + dependency + ' 需要重新核对。');
      const status = changed.has(stage.id) ? 'invalidated' : 'passed';
      return status === stage.status ? stage : { ...stage, status };
    });
    if (stages.some((stage, i) => stage !== state.stages[i]) || state.blocked?.code === 'task_stage_changed') {
      const blocked = changed.size ? { code: 'task_stage_changed', message: [...changed.values()].join(' ') } : null;
      persist({ ...state, stages, blocked });
      if (blocked) notify(blocked.message);
    }
  }

  const prompt = () => {
    if (!state.stages.length) {
      const required = state.requirements.requiredPaths.join('、');
      return '【后台任务验收】先调用 task_stage_plan 提交至少两个有实际目标的阶段，再执行工具。'
        + '阶段按顺序执行，每件产物只归一个阶段。只读阶段可用 read 或 web_search 的成功回执。'
        + '使用 write/edit 制作产物，只核对已有文件时声明 source=read。完成当前阶段请调用 task_stage_accept。'
        + '验收失败只处理该阶段。没有宿主验收结果，不得宣告完成。'
        + (required ? ' 指定产物：' + required : '')
        + (state.requirements.minOutputs > 1 ? ' 至少交付 ' + state.requirements.minOutputs + ' 项。' : '');
    }
    const stage = currentStage(state);
    return stage
      ? '【后台任务验收】当前阶段 ' + stage.id + '（' + stage.goal + '），尝试 ' + stage.attempts + '/' + MAX_ATTEMPTS
        + '。' + (stage.outputs.length ? '产物：' + stage.outputs.map(out => out.path + ' [' + out.check + '/' + out.source + ']').join('、') : '所需回执：' + stage.receiptTool)
        + '。' + (stage.failure ? '上次验收问题：' + stage.failure + ' ' : '') + '完成后调用 task_stage_accept。'
      : '【后台任务验收】所有阶段均已验收，可总结实际完成的交付物及检查范围。';
  };

  function control(name, args, key) {
    if (!goodState || !key) return failure(blocker() || '缺少运行回执编号。');
    if (state.control?.key === key) return state.control.result;
    if (blocker()) return failure(blocker(), true);
    if (name === STAGE_PLAN) {
      if (state.stages.length) return failure('计划已锁定，请按当前阶段继续。');
      let stages;
      try { stages = validateTaskStagePlan(wsRoot, state.requirements, args?.stages); }
      catch (error) { return failure(error.message); }
      const paths = stages.flatMap(stage => stage.outputs.map(item => item.path));
      const baseline = inspectArtifacts(wsRoot, paths, () => null);
      for (const output of stages.flatMap(stage => stage.outputs)) {
        const row = baseline.find(item => item.path === output.path);
        const snapshot = row.digest ? { digest: row.digest } : fileSnapshot(wsRoot, output.path);
        if (snapshot.error || (row.error && snapshot.digest)) return failure(output.path + ' 无法建立初始指纹或产物超出检查限额。');
        output.initialDigest = snapshot.digest;
      }
      stages[0].status = 'active';
      stages[0].attempts = 1;
      const result = success('已建立 ' + stages.length + ' 个阶段。' + ' 当前阶段：' + stages[0].id + '。');
      persist({ ...state, stages, control: { key, result } });
      notify(result.text);
      return result;
    }
    const stage = currentStage(state);
    if (!stage || args?.id !== stage.id) return failure(stage ? '只可以验收当前阶段 ' + stage.id + '。' : '当前没有可验收的阶段。');
    const receipts = safelyGetReceipts(effects, runId);
    if (!receipts) {
      const message = '工具回执不可读取，请恢复回执或开启新任务。';
      block('task_stage_state', message);
      return failure(message);
    }
    const evidence = [];
    const problems = [];
    if (stage.outputs.length) {
      const manifest = state.stages.flatMap(item => item.outputs);
      const definitions = new Map(stage.outputs.map(output => [output.path, output]));
      const artifacts = inspectArtifacts(wsRoot, manifest.map(output => output.path),
        (file, bytes) => definitions.has(file) ? artifactCheck(definitions.get(file), bytes) : null);
      for (const output of stage.outputs) {
        const current = artifacts.find(item => item.path === output.path);
        const receipt = matchingReceipt(receipts, runId, stage.id, output.path, output.source);
        const digest = receipt?.result.taskStageEvidence.digest;
        if (!current?.digest) problems.push(output.path + '：文件缺失、不可读取或超过检查限额');
        else if (!digest || digest !== current.digest) problems.push(output.path + '：没有与当前文件匹配的阶段回执');
        else if (current.objective?.status !== 'PASS') problems.push(output.path + '：' + (current.objective?.message || '无法核验格式'));
        else evidence.push({ receiptKey: receipt.key, path: output.path, digest, check: current.objective.scope, size: current.size });
      }
    } else {
      const receipt = receipts.findLast(entry => entry.toolName === stage.receiptTool && stampedReceipt(entry, runId, stage.id)?.resultDigest);
      if (!receipt) problems.push('缺少可核对的 ' + stage.receiptTool + ' 成功回执');
      else evidence.push({ receiptKey: receipt.key, check: stage.receiptTool });
    }
    const stages = state.stages.map(item => ({ ...item }));
    const changed = stages.find(item => item.id === stage.id);
    let blocked = null;
    let result;
    if (problems.length) {
      changed.failure = problems.slice(0, 5).join('；') + (problems.length > 5 ? '，其余 ' + (problems.length - 5) + ' 项' : '');
      if (stage.attempts >= MAX_ATTEMPTS) {
        changed.status = 'blocked';
        blocked = { code: 'task_stage_retries', message: '阶段 ' + stage.id + ' 三次验收仍未通过。' + changed.failure + '。请处理失败项后发起新任务。' };
        result = failure(blocked.message);
      } else {
        changed.attempts++;
        result = failure('阶段 ' + stage.id + ' 的第 ' + stage.attempts + ' 次验收未通过。' + changed.failure
          + '。剩余 ' + (MAX_ATTEMPTS - stage.attempts) + ' 次尝试，只处理本阶段。');
      }
    } else {
      changed.status = 'passed';
      changed.evidence = evidence;
      changed.failure = null;
      const next = stages.find(item => item.status === 'pending');
      if (next && next.dependsOn.every(id => stages.find(item => item.id === id)?.status === 'passed')) {
        next.status = 'active';
        next.attempts = 1;
      }
      result = success('阶段 ' + stage.id + ' 已验收。' + (next ? '进入阶段 ' + next.id + '。' : '全部阶段已验收，结束前将再次核对产物。'));
    }
    persist({ ...state, stages, blocked, control: { key, result } });
    notify(result.text);
    return result;
  }

  async function execute(name, args, dispatch, toolContext) {
    if (blocker()) return failure(blocker(), true);
    const stage = currentStage(state);
    if (!stage) return failure(state.stages.length ? '全部阶段已验收，请总结交付。' : '请先提交完整阶段计划。', true);
    if (!READ_ONLY.has(name) && !WRITE.has(name)) {
      const message = '阶段 ' + stage.id + ' 需要工具 ' + name + '，其写入或外部结果无法在这次运行中核对。请确认该动作后单独执行。';
      // Unknown external effects must never enter the automatic retry path.
      if (!['bash', 'pwsh', 'dsh', 'run_code', 'verify_check'].includes(name)) block('task_stage_external', message);
      return failure(message, true);
    }
    let output;
    if (args?.path && (WRITE.has(name) || name === 'read')) {
      let relative;
      try { relative = canonicalArtifactPath(wsRoot, args.path); } catch { /* Read may have another purpose. */ }
      output = stage.outputs.find(item => relative && sameStagePath(item.path, relative));
    }
    let guardedWrite;
    if (WRITE.has(name)) {
      if (output?.source !== 'write') return failure('仅允许写入当前阶段声明的产物。', true);
      const receipts = safelyGetReceipts(effects, runId);
      const last = receipts && matchingReceipt(receipts, runId, stage.id, output.path, 'write');
      const expected = last?.result.taskStageEvidence.digest ?? output.initialDigest;
      guardedWrite = file => {
        const now = fileSnapshot(wsRoot, output.path);
        return sameStagePath(file, path.resolve(wsRoot, output.path)) && !!receipts && !now.error && now.digest === expected;
      };
      if (!guardedWrite(path.resolve(wsRoot, output.path))) {
        const message = output.path + ' 在计划或上次写入后已变化，或文件状态无法核对。请先检查文件后开启新任务。';
        block('task_stage_write_changed', message);
        return failure(message, true);
      }
    }
    if (output) args = { ...args, path: path.resolve(wsRoot, output.path) };
    const before = name === 'read' && output ? fileSnapshot(wsRoot, output.path) : null;
    const raw = await dispatch(name, args, guardedWrite
      ? { ...toolContext, guardedStageWrite: guardedWrite, stageWriteSnapshot: () => fileSnapshot(wsRoot, output.path) }
      : toolContext);
    if (raw?.stageWriteConflict) block('task_stage_write_changed', output.path + ' 在写入前已变化，请检查文件后开启新任务。');
    if (raw?.isError === true || raw?.uncertain || !raw || typeof raw !== 'object') return raw;
    // Only the host supplies evidence. It enters the same atomic receipt as the
    // successful tool result and survives interruption before stage acceptance.
    const { taskStageEvidence: ignored, stageWriteSnapshot, ...result } = raw;
    const target = output && (WRITE.has(name) || output.source === 'read');
    const actual = target ? WRITE.has(name) ? stageWriteSnapshot : fileSnapshot(wsRoot, output.path) : null;
    const data = actual?.digest && (!before || before.digest === actual.digest)
      ? { path: output.path, digest: actual.digest }
      : !stage.outputs.length && name === stage.receiptTool && typeof raw.text === 'string' && raw.text.trim()
        ? { resultDigest: evidenceHash(raw.text) } : null;
    if (data) return { ...result, isError: false, taskStageEvidence: journalStamp(runId, stage, data) };
    if (WRITE.has(name)) {
      const message = output.path + ' 已收到写入结果，但无法保存文件指纹，请核对实际文件。';
      block('task_stage_receipt', message);
      return failure(message, true);
    }
    return result;
  }

  return {
    blocker, reason, control, execute, prompt,
    isControl: name => name === STAGE_PLAN || name === STAGE_ACCEPT,
    check: () => checkTaskStageCompletion({ runId, wsRoot, effects, state }),
    ready: () => state.stages.length > 0 && state.stages.every(stage => stage.status === 'passed'),
    recoverControl: key => state.control?.key === key ? state.control.result : null,
    pauseUncertain(name) {
      if (!blocker()) block('task_stage_uncertain', '工具 ' + name + ' 的上次执行结果不确定。请核对现场后开启新任务。');
    },
    pauseDenied(name) {
      if (!blocker()) block('task_stage_permission', '工具 ' + name + ' 所需权限未获批准。请检查权限后重新发起。');
    },
  };
}
