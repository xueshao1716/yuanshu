import fs from 'node:fs';
import { clientHost } from './client-host.mjs';
import { packages } from './client-contract.mjs';
import { auditClients, fingerprint, jobFor, keyFor, outputFile, paused, problem, validState } from './client-evidence.mjs';
import { policyDecide } from './dsh-keys.mjs';
import { gateSandboxCall } from './yuanshu-sandbox.mjs';

export function createClientDelivery({ contract, runId, effects, save, restored, host = clientHost(), note, legacyResume }) {
  const fresh = !restored && !legacyResume;
  const state = fresh ? { v: 2, runId, contract, items: Object.fromEntries(contract.clients.map(id => [id, { id, attempts: 0 }])) }
    : structuredClone(restored);
  const available = typeof save === 'function' && runId && effects?.inspect?.(runId)?.ok;
  const invalid = !available || !validState(contract, runId, state);
  if (fresh && available) save(structuredClone(state));
  const check = signal => auditClients({ contract, runId, state, effects, host, signal });
  const unavailable = () => paused(contract.block || '无法核对交付目标、版本或回执，请重新建任务。', 'task_stage_state');
  let restore = !fresh;
  const skipped = new Set();
  const persist = () => save(structuredClone(state));
  function defer(item, message, permanent = true) {
    item.error = message;
    item.blocked = permanent;
    skipped.add(item.id);
    persist();
    return null;
  }
  function next() {
    for (const id of contract.clients) {
      const item = state.items[id];
      if (skipped.has(id) || item.blocked) continue;
      if (!item.build) return [item, 'build'];
      if (!item.inspect && item.attempts < 3) return [item, 'inspect'];
    }
    const apk = state.items.android;
    if (contract.device && apk?.inspect && !apk.device && !apk.blocked && !skipped.has('android')) return [apk, 'device'];
    return [];
  }

  async function advance({ signal, deadline, sandboxMode, guard } = {}) {
    if (invalid || !effects.inspect(runId)?.ok) return unavailable();
    if (signal?.aborted || Date.now() >= deadline) return paused('已停止调度，保留检查点。');
    if (!['workspace-write','danger-full-access'].includes(sandboxMode)) return paused('当前权限不允许构建。');
    if (restore) {
      restore = false;
      const verdict = await check(signal);
      if (verdict.complete || verdict.reason === 'task_stage_state') return verdict;
      for (const id of verdict.changed || []) skipped.add(id);
      if (signal?.aborted || Date.now() >= deadline) return paused('已停止调度，保留检查点。');
    }
    const [item, action] = next();
    if (!item) return check(signal);
    const id = item.id;
    if (!host.root) return defer(item, '未配置受信构建目录和适配器', false);
    let file;
    try { file = outputFile(host.root, runId, id); }
    catch { return defer(item, '请核对受信输出目录，不允许链接'); }
    if (action === 'build') {
      try { fs.lstatSync(file); return defer(item, '目标文件已存在，拒绝覆盖或冒用旧包'); }
      catch (error) { if (error.code !== 'ENOENT') return defer(item, '无法检查目标路径'); }
      item.file = file;
    } else if (item.file !== file) return defer(item, '构建目录已变化');
    const attempt = action === 'device' ? (item.deviceReads || 0) + 1 : action === 'inspect' ? item.attempts + 1 : 1;
    const job = jobFor(contract, runId, item, action, attempt);
    const key = keyFor(job);
    const toolName = 'client_' + action;
    if (policyDecide(toolName, job)?.decision === 'deny'
        || !(await gateSandboxCall({ mode: sandboxMode, name: toolName, args: job })).ok)
      return defer(item, '所需权限未获批准');
    if (signal?.aborted) return paused('已取消。');
    const blocked = guard?.()
    if (blocked) return paused(blocked.message, blocked.pauseReason)
    const reservation = effects.begin(runId, key, { toolName, replayPolicy: 'never' });
    if (reservation.action !== 'execute') return defer(item, '上次操作状态需核实，不自动重放');
    if (action === 'inspect') item.attempts++;
    if (action === 'device') item.deviceReads = attempt;
    note?.(packages[id].label + '：' + ({ build: '构建', inspect: '核对成品', device: '读取已授权的真机记录' })[action]);
    let proof;
    try {
      proof = await host.run({ ...job }, { signal, deadline });
      if (signal?.aborted) throw Error('aborted');
      if (proof && await fingerprint(file, signal) !== proof.digest) {
        effects.complete(runId, key, { isError: true });
        return defer(item, '成品摘要不符或已变化');
      }
    } catch {
      effects.markUncertain(runId, key, 'client_adapter_error');
      return defer(item, '执行结果不确定，请核对适配器及产物，不自动重放');
    }
    const issue = problem(job, proof);
    if (issue) {
      effects.complete(runId, key, { isError: true, issue });
      if (action === 'inspect' && proof && issue.startsWith('验收未通过') && !issue.includes('signature') && item.attempts < 3) {
        item.error = issue;
        persist();
        note?.(issue + '，仅重检该包。');
        return null;
      }
      // A missing device record is read-only. Try again only on explicit resume.
      if (action === 'device' && !proof) return defer(item, issue, false);
      return defer(item, issue);
    }
    effects.complete(runId, key, proof);
    item[action] = key;
    if (action === 'inspect' || action === 'device') state.lastVerifiedAt = new Date().toISOString();
    item.digest = proof.digest;
    item.error = null;
    persist();
    return null;
  }
  return { advance, check, get outputRoot() {
    try {
      outputFile(host.root,runId,contract.clients[0])
      return fs.statSync(host.root).isDirectory() ? host.root : null
    } catch { return null }
  }, blocker: () => invalid ? unavailable().message : null, reason: () => 'task_stage_state' };
}

export async function checkClientRun(run, effects, host = clientHost()) {
  const verdict = await auditClients({ contract: run.clientContract, runId: run.id, state: run.checkpoint?.taskStages, effects, host });
  return { ...verdict, clientVerified: verdict.complete === true };
}
