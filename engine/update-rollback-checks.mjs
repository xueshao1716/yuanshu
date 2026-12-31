import fs from 'node:fs';
import path from 'node:path';
import { BUILD_INFO, readBuildInfo } from './install-update.mjs';
import { checkAnchor, validAnchor, validLegacyState } from './update-rollback-state.mjs';

const stat = file => fs.lstatSync(file, { throwIfNoEntry: false });

async function checked(git, ...args) {
  const result = await git(args);
  if (!result?.ok || typeof result.out !== 'string') throw Error('无法确认 Git 状态和版本历史，请核对本地仓库');
  return result.out;
}

// 稀疏检出和忽略规则会让普通 Git 状态漏报覆盖风险；逐层 lstat，不沿链接离开根目录。
function collision(root, name) {
  let current = root;
  const parts = name.split('/');
  for (const [i, part] of parts.entries()) {
    if (!part || part === '.' || part === '..' || part.includes('\\') || path.isAbsolute(part)) return true;
    current = path.join(current, part);
    const entry = stat(current);
    if (!entry) return false;
    if (!entry.isDirectory() || i === parts.length - 1) return true;
  }
  return true;
}

export async function checkTree({ root, git, kind, state }, expected) {
  if (!validAnchor(state) || state.kind !== kind || !stat(path.join(root, '.git'))?.isDirectory())
    throw Error('没有可核验的更新留档，请人工核对历史版本');
  checkAnchor(root, state);
  const stamp = stat(path.join(root, BUILD_INFO));
  const build = stamp?.isFile() && readBuildInfo(root);
  if ((kind === 'install' || stamp) && ![state.previousSha, state.targetSha].includes(build?.commit)) {
    throw Error('构建标记与更新记录不一致');
  }
  const branch = (await checked(git, 'symbolic-ref', 'HEAD')).trim();
  const head = (await checked(git, 'rev-parse', 'HEAD')).trim();
  if (state.branch !== branch || (expected ? head !== expected : ![state.targetSha, state.previousSha].includes(head))) {
    throw Error('当前分支或提交已变更，不能自动回滚');
  }
  const status = await checked(git, 'status', '--porcelain', '-z', '--untracked-files=' + (kind === 'install' ? 'no' : 'all'));
  for (const item of status.split('\0').filter(Boolean)) {
    if (item === '?? .yuanshu-update-state.json' && validLegacyState(root)) continue;
    if (item === '?? ' + BUILD_INFO && build) continue;
    throw Error('存在本地改动或未跟踪文件，已停止回滚，请先备份并核对');
  }
  if (!stat(path.join(root, 'version.json'))?.isFile()
    || JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')).version !==
      (head === state.previousSha ? state.previousVersion : state.targetVersion)) throw Error('磁盘版本与留档不一致');
  checkAnchor(root, state);
  return head;
}

export async function checkHistory({ root, git, state }) {
  await checked(git, 'merge-base', '--is-ancestor', state.previousSha, state.targetSha);
  for (const [id, version] of [[state.previousSha, state.previousVersion], [state.targetSha, state.targetVersion]]) {
    if (JSON.parse(await checked(git, 'show', id + ':version.json')).version !== version) throw Error('留档版本与提交不一致');
  }
  const added = await checked(git, 'diff', '--name-status', '-z', '--no-renames', '--diff-filter=A',
    state.targetSha, state.previousSha, '--');
  const entries = added.split('\0');
  if (entries.pop() !== '' || entries.length % 2) throw Error('无法核对新增路径');
  for (let i = 0; i < entries.length; i += 2) {
    if (entries[i] !== 'A' || collision(root, entries[i + 1])) throw Error('回滚路径与本地文件冲突，请备份并核对');
  }
}

export async function dependencyDirs({ root, git, kind }) {
  const dirs = kind === 'install' ? ['', 'mcp-server'] : ['', 'frontend', 'mcp-server'];
  const names = dirs.flatMap(dir => ['package.json', 'package-lock.json'].map(name => dir ? dir + '/' + name : name));
  const tracked = (await checked(git, 'ls-files', '-z', '--', ...names)).split('\0');
  return dirs.filter(dir => {
    const files = names.filter(file => path.posix.dirname(file) === (dir || '.'));
    if (dir === 'mcp-server' && !files.some(file => tracked.includes(file))) return false;
    if (!stat(path.join(root, dir))?.isDirectory() || !files.every(file =>
      tracked.includes(file) && stat(path.join(root, file))?.isFile())) throw Error('依赖清单或锁文件缺失，请先核对');
    return true;
  }).map(dir => path.join(root, dir));
}
