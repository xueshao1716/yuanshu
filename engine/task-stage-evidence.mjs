import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { inspectArtifacts } from './task-evidence-artifacts.mjs';
import { inspectArtifactBytes } from './task-evidence-objective.mjs';
import { reviewStoragePath } from './review-file-safety.mjs';
import { sameStagePath } from './task-stage-plan.mjs';

export const TASK_STAGE_WRITE_TOOLS = new Set(['write', 'edit']);

export function fileSnapshot(wsRoot, file) {
  const row = inspectArtifacts(wsRoot, [file], () => null)[0];
  if (row.digest) return { digest: row.digest };
  try {
    fs.lstatSync(reviewStoragePath(wsRoot, file));
  } catch (error) {
    if (error?.code === 'ENOENT') return { digest: null };
  }
  return { error: row.error };
}

export function artifactCheck(output, bytes) {
  if (output.check === 'json' || output.check === 'image') return inspectArtifactBytes(output.path, bytes);
  if (output.check === 'node-syntax') {
    const ext = path.extname(output.path).toLowerCase();
    const check = mode => spawnSync(process.execPath, ['--check', '--input-type=' + mode], {
      input: bytes, env: { ...process.env, NODE_OPTIONS: '' }, windowsHide: true, timeout: 2000, maxBuffer: 8192,
    }).status === 0;
    const ok = bytes.length > 0 && (ext === '.mjs' ? check('module') : ext === '.cjs' ? check('commonjs') : check('commonjs') || check('module'));
    return { status: ok ? 'PASS' : 'FAIL', scope: 'node-syntax', message: 'Node.js 语法检查未通过或文件为空' };
  }
  try {
    const value = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (value.trim() && !value.includes('\0') && (!output.includes || value.includes(output.includes))) {
      return { status: 'PASS', scope: output.includes ? 'text-contains' : 'nonempty-text' };
    }
  } catch { /* Invalid UTF-8. */ }
  return { status: 'FAIL', message: '文本为空、编码无效或不含约定内容' };
}

export function safelyGetReceipts(effects, runId) {
  const ledger = effects?.inspect(runId);
  return ledger?.ok ? ledger.steps : null;
}

export function journalStamp(runId, stage, data) {
  return { runId, stageId: stage.id, ...data };
}

export function stampedReceipt(step, runId, stageId) {
  const stamp = step?.result?.taskStageEvidence;
  return step?.state === 'completed' && step.result?.isError === false
    && stamp?.runId === runId && stamp.stageId === stageId ? stamp : null;
}

export function matchingReceipt(receipts, runId, stageId, artifact, source) {
  return receipts.findLast(step => {
    const stamp = stampedReceipt(step, runId, stageId);
    const allowed = source === 'read' ? step.toolName === 'read' : TASK_STAGE_WRITE_TOOLS.has(step.toolName);
    return allowed && stamp?.path && sameStagePath(stamp.path, artifact);
  });
}

export function evidenceFailures({ wsRoot, effects, runId, stages }) {
  const failures = new Map();
  if (!stages.length) return failures;
  const mark = (stage, reason) => {
    if (!failures.has(stage.id)) failures.set(stage.id, reason);
  };
  const receipts = safelyGetReceipts(effects, runId);
  const files = stages.flatMap(stage => stage.outputs.map(output => output.path));
  const live = inspectArtifacts(wsRoot, files, () => null);
  for (const stage of stages) {
    if (!receipts) { mark(stage, '工具回执不可读取，请恢复回执或开启新任务。'); continue; }
    const outputs = stage.outputs;
    if (!outputs.length) {
      const proof = stage.evidence[0];
      const receipt = receipts.find(entry => entry.key === proof?.receiptKey);
      if (!stampedReceipt(receipt, runId, stage.id)?.resultDigest || receipt.toolName !== stage.receiptTool) {
        mark(stage, stage.id + ' 缺少对应的成功回执。');
      }
    }
    for (const output of outputs) {
      const proof = stage.evidence.find(item => item.path === output.path);
      const actual = live.find(item => item.path === output.path);
      const receipt = receipts.find(entry => entry.key === proof?.receiptKey);
      const stamp = stampedReceipt(receipt, runId, stage.id);
      const allowed = output.source === 'read' ? receipt?.toolName === 'read' : TASK_STAGE_WRITE_TOOLS.has(receipt?.toolName);
      if (!proof?.digest || !allowed || !stamp || stamp.path !== output.path || stamp.digest !== proof.digest
          || !actual?.digest || actual.digest !== proof.digest) {
        mark(stage, output.path + ' 缺失、已变化或回执无法核对。请检查原文件后恢复任务。');
      }
    }
  }
  return failures;
}

export function checkTaskStageCompletion({ runId, wsRoot, effects, state }) {
  if (state == null) return null;
  if (state.v !== 1 || state.runId !== runId || !Array.isArray(state.stages)) {
    return { complete: false, reason: 'task_stage_state', message: '阶段检查点无法核对，请开启新任务。' };
  }
  if (state.blocked) return { complete: false, reason: state.blocked.code, message: state.blocked.message };
  if (!state.stages.length || state.stages.some(stage => stage.status !== 'passed')) {
    return { complete: false, reason: 'task_stage_incomplete', message: '仍有必需阶段待验收。' };
  }
  const failures = evidenceFailures({ wsRoot, effects, runId, stages: state.stages });
  return failures.size
    ? { complete: false, reason: 'task_stage_changed', message: [...failures.values()].join(' ') }
    : { complete: true };
}
