import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { packages, deviceChecks, baseline, sourceVersion } from './client-contract.mjs';
import { hashArgs } from './run-effects.mjs';

export const paused = (message, reason = 'task_stage_incomplete') => ({ complete: false, reason, message });
export const keyFor = job => 'client:' + hashArgs(job);
export function jobFor(contract, runId, item, action, attempt) {
  return { runId, action, attempt, id: item.id, file: item.file, version: contract.version,
    baseline: contract.baseline, digest: action === 'build' ? null : item.digest };
}

export function outputFile(root, runId, id) {
  if (!root || !path.isAbsolute(root) || !/^[a-zA-Z0-9_-]{1,100}$/.test(runId)) throw Error('构建目录或运行编号无效');
  const dir = path.resolve(root);
  if (path.relative(dir, fs.realpathSync.native(dir)) !== '') throw Error('构建目录不可使用链接');
  return path.join(dir, runId + '-' + id + packages[id].ext);
}

export async function fingerprint(file, signal) {
  const before = await fs.promises.lstat(file);
  if (!before.isFile() || before.nlink !== 1 || !before.size || path.relative(file, await fs.promises.realpath(file))) throw Error('不是独立常规文件');
  const handle = await fs.promises.open(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try {
    const same = stat => ['dev','ino','size','mtimeMs','ctimeMs','nlink'].every(k => before[k] === stat[k]);
    if (!same(await handle.stat())) throw Error('打开时文件变化');
    const hash = createHash('sha256');
    for await (const chunk of handle.createReadStream({ autoClose: false, signal })) hash.update(chunk);
    if (!same(await fs.promises.lstat(file))) throw Error('读取时文件变化');
    return hash.digest('hex');
  } finally { await handle.close(); }
}

export function problem(job, proof) {
  if (!proof) return job.action === 'device' ? '真机待测，请提供授权实验室的逐项记录' : '缺少受信构建或检查器';
  if (!['runId','id','action','version','baseline','attempt','file'].every(k => job[k] === proof[k])
      || !/^[0-9a-f]{64}$/.test(proof.digest) || (job.digest && job.digest !== proof.digest)
      || proof.arch !== packages[job.id].arch) return '回执与本次构建、版本或架构不匹配';
  if (job.action === 'build') return '';
  if (job.action === 'device' && (proof.source !== 'device-lab' || ![proof.model, proof.os].every(v => typeof v === 'string' && v.trim())
      || proof.workbench !== job.version || !Number.isInteger(proof.coldStarts) || proof.coldStarts < 3)) return '真机待测：缺少设备、配套版本或三次冷启动记录';
  const checks = job.action === 'device' ? deviceChecks : packages[job.id].checks;
  const missing = checks.filter(k => proof.checks?.[k] !== true);
  if (proof.checks?.nativeCapabilities === false) missing.push('安卓原生控制或更新接口缺失');
  return missing.length ? '验收未通过：' + missing.join('、') : '';
}

export function validState(contract, runId, state) {
  return contract?.kind === 'client-packages' && !contract.block && contract.baseline === baseline
    && contract.version === sourceVersion() && state?.v === 2 && state.runId === runId
    && hashArgs(state.contract) === hashArgs(contract) && contract.clients.length > 0
    && contract.clients.every(id => Object.hasOwn(packages, id) && state.items?.[id]?.id === id
      && Number.isInteger(state.items[id].attempts) && state.items[id].attempts >= 0 && state.items[id].attempts <= 3);
}

export async function auditClients({ contract, runId, state, effects, host, signal }) {
  if (!validState(contract, runId, state) || !effects?.inspect?.(runId)?.ok)
    return paused(contract?.block || '交付基线、版本、检查点或回执损坏，请重新建任务。', 'task_stage_state');
  const rows = [];
  const seen = new Set();
  const changed = [];
  let complete = true;
  for (const id of contract.clients) {
    const item = state.items[id];
    const label = packages[id].label;
    const needsDevice = id === 'android' && contract.device;
    const missing = part => { complete = false; rows.push(label + '：' + part); };
    if (!item.build) { missing(item.error || '未构建'); continue; }
    try {
      if (item.file !== outputFile(host.root, runId, id) || seen.has(item.digest)
          || await fingerprint(item.file, signal) !== item.digest) throw Error();
      seen.add(item.digest);
      let count = 0;
      for (const action of needsDevice ? ['build','inspect','device'] : ['build','inspect']) {
        const key = item[action];
        if (!key) break;
        const job = jobFor(contract, runId, item, action, action === 'device' ? item.deviceReads : action === 'inspect' ? item.attempts : 1);
        const receipt = effects.get(runId, key);
        if (key !== keyFor(job) || receipt?.state !== 'completed' || receipt.toolName !== 'client_' + action
            || receipt.result?.digest !== item.digest || problem(job, receipt.result)) throw Error();
        count++;
      }
      if (!item.inspect || count < 2) missing('已生成，' + (item.error || '包待检'));
      else if (needsDevice && count !== 3) missing('包检查通过，' + (item.error || '真机待测'));
      else rows.push(label + '：包检查通过' + (needsDevice ? '，真机通过' : '，未做运行实测') + ' · ' + path.basename(item.file));
    } catch {
      changed.push(id);
      missing('包或回执已变化，相关验收失效，请核查后重新建任务');
    }
  }
  const message = rows.join('\n') + (complete ? '\n已通过本次要求的检查，未发布。' : '\n任务未完成，请按缺项补充证据。');
  if (changed.length) return { ...paused(message, 'task_stage_changed'), changed };
  return complete ? { complete, message } : paused(message);
}
