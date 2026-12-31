// 新锚点只放在仓库元数据内。工作区根目录的旧文件仅作历史展示，不能授权移动分支。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { atomicWriteJson } from './atomic-io.mjs';

const NAME = '.yuanshu-update-state.json';
// 只允许本次更新用原返回值撤销自己的留档；旧锚点不嵌套写入新记录。
const pending = new WeakMap();
const sha = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
const version = value => typeof value === 'string' && /^\d+\.\d+\.\d+(?:[-+][\w.+-]+)?$/.test(value);
const lstat = file => fs.lstatSync(file, { throwIfNoEntry: false });
const gitSync = args => execFileSync('git', args, { encoding: 'utf8', windowsHide: true,
  stdio: 'pipe', timeout: 15000 }).trim();

export function statePath(root) {
  const dir = path.join(root, '.git');
  if (lstat(dir)?.isFile()) return path.join(gitSync(['-C', root, 'rev-parse', '--absolute-git-dir']), NAME);
  return path.join(dir, NAME);
}

function parse(file) {
  const stat = lstat(file);
  if (!stat?.isFile() || stat.size > 16384) throw Error('留档不是正常文件');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function history(root) {
  const data = parse(path.join(root, NAME));
  return sha(data?.previousSha) && ['git', 'install'].includes(data.kind)
    && typeof data.recordedAt === 'string' && Number.isFinite(Date.parse(data.recordedAt))
    && typeof data.previousVersion === 'string' ? data : null;
}

export function validLegacyState(root) {
  try { return !!history(root); } catch { return false; }
}

export function validAnchor(data) {
  return sha(data?.previousSha) && sha(data.targetSha) && data.previousSha !== data.targetSha
    && ['install', 'source'].includes(data.kind) && version(data.previousVersion) && version(data.targetVersion)
    && typeof data.branch === 'string' && data.branch.startsWith('refs/heads/')
    && typeof data.recordedAt === 'string' && Number.isFinite(Date.parse(data.recordedAt));
}

export function readUpdateState(root) {
  try {
    const file = statePath(root);
    if (!lstat(file)) return history(root);
    const data = parse(file);
    return validAnchor(data) ? data : null;
  } catch { return null; }
}

/** 在 fetch 与基线核验完成后、快进前调用。失败或同一提交不覆盖旧锚点。 */
export function recordPreUpdate(root, git, { kind, previousSha, targetSha } = {}) {
  try {
    if (!lstat(path.join(root, '.git'))?.isDirectory() || !sha(targetSha)) return null;
    const run = (...args) => {
      const cmd = ['-C', root, ...args];
      if (!git) return gitSync(cmd);
      const result = git(cmd);
      if (!result?.ok) throw Error('读取版本失败');
      return String(result.out).trim();
    };
    const head = run('rev-parse', 'HEAD');
    previousSha ??= head;
    if (!sha(previousSha) || previousSha !== head || targetSha === head) return null;
    const readVersion = id => JSON.parse(run('show', id + ':version.json')).version;
    const state = { kind, previousSha, targetSha, pending: true, previousVersion: readVersion(head),
      targetVersion: readVersion(targetSha), branch: run('symbolic-ref', 'HEAD'), recordedAt: new Date().toISOString() };
    if (!validAnchor(state)) return null;
    const file = statePath(root);
    let prior = null;
    if (lstat(file)) {
      const existing = parse(file);
      if (existing !== null && !validAnchor(existing)) return null;
      if (existing?.pending && existing.targetSha === head) return null;
      if (existing && !existing.rollbackStarted && existing.previousSha === previousSha && existing.targetSha === targetSha
        && existing.branch === state.branch && existing.kind === kind) return existing;
      if (existing?.targetSha === head && existing.targetVersion === state.previousVersion
        && existing.branch === state.branch && existing.kind === kind && !existing.rollbackStarted) prior = existing;
    }
    atomicWriteJson(file, state);
    pending.set(state, { file, prior, saved: JSON.stringify(state) });
    return state;
  } catch { return null; }
}

/** 快进失败后调用。若分支、HEAD 或留档已变化，保留现场交人工核对。 */
export function discardFailedUpdate(root, state) {
  try {
    const entry = pending.get(state);
    if (!entry || JSON.stringify(state) !== entry.saved || !lstat(path.join(root, '.git'))?.isDirectory()
      || entry.file !== statePath(root) || gitSync(['-C', root, 'symbolic-ref', 'HEAD']) !== state.branch
      || gitSync(['-C', root, 'rev-parse', 'HEAD']) !== state.previousSha) return false;
    if (entry.prior) atomicWriteJson(checkAnchor(root, state), entry.prior);
    else consumeAnchor(root, state);
    pending.delete(state);
    return true;
  } catch { return false; }
}

/** 依赖安装、核验和盖章均成功才确认；同版重试可能没有产生锚点。 */
export function confirmUpdate(root, targetSha) {
  try {
    if (!sha(targetSha) || !lstat(path.join(root, '.git'))?.isDirectory()
      || gitSync(['-C', root, 'rev-parse', 'HEAD']) !== targetSha) return false;
    const file = statePath(root);
    const state = lstat(file) ? parse(file) : null;
    if (state === null) return true;
    if (!validAnchor(state) || state.targetSha !== targetSha || state.rollbackStarted
      || gitSync(['-C', root, 'symbolic-ref', 'HEAD']) !== state.branch) return false;
    if (state.pending) {
      checkAnchor(root, state);
      delete state.pending;
      atomicWriteJson(file, state);
    }
    return true;
  } catch { return false; }
}

export function checkAnchor(root, state) {
  const file = statePath(root);
  if (JSON.stringify(parse(file)) !== JSON.stringify(state)) throw Error('留档已变化，请核对');
  return file;
}

export function markRollback(root, state) {
  const file = checkAnchor(root, state);
  state.rollbackStarted = true;
  atomicWriteJson(file, state);
}

export function consumeAnchor(root, state) {
  const file = checkAnchor(root, state);
  // 存在历史文件时使用空标记，避免下次读取复活已作废的旧记录。
  if (lstat(path.join(root, NAME))) atomicWriteJson(file, null);
  else fs.unlinkSync(file);
}
