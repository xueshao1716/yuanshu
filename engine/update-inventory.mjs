import fs from 'node:fs/promises';
import path from 'node:path';
import { keepRepoFile } from './install-update.mjs';
import { dependencies, checkInstalled, readJson } from './update-inventory-deps.mjs';
import { capabilities, frontend } from './update-inventory-features.mjs';

async function output(git, args) {
  const result = await git(args);
  if (!result.ok || typeof result.out !== 'string') throw Error('无法核实文件清单：git ' + args[0]);
  return result.out;
}

async function tree(git, ref, kind) {
  const listing = await output(git, ['ls-tree', '-r', '-z', ref]);
  if (!listing.endsWith('\0')) throw Error('文件清单为空或被截断');
  const files = new Map();
  for (const line of listing.slice(0, -1).split('\0')) {
    const match = /^(100644|100755) blob ([0-9a-f]{40})\t(.+)$/u.exec(line);
    if (!match) throw Error('文件清单包含异常类型或路径');
    const [, , id, file] = match;
    if (file.includes('\\') || file.includes(':') || file.split('/').some(p => ['', '.', '..'].includes(p)))
      throw Error('文件清单路径异常');
    if (kind === 'source' || keepRepoFile(file)) files.set(file, id);
  }
  return files;
}

async function disk(root, git, ref, files) {
  // Git 负责内容与行尾规则；另查每个文件，避免稀疏检出缺项被 skip-worktree 隐藏。
  const diff = await output(git, ['diff', '--name-only', '-z', '--no-ext-diff', ref, '--']);
  if (diff) throw Error('文件与提交不符：' + diff.split('\0')[0]);
  const paths = [...files.keys()];
  for (let i = 0; i < paths.length; i += 32) {
    await Promise.all(paths.slice(i, i + 32).map(async file => {
      const stat = await fs.lstat(path.join(root, file)).catch(() => null);
      if (!stat?.isFile()) throw Error('缺少受跟踪文件：' + file);
    }));
  }
}

async function inventory({ root, kind, git }, ref, files, current, deep = !current) {
  // 候选版本只读有变化的清单、核心模块与主包。不能对数千份文件逐个启动 Git。
  async function read(file) {
    if (!files.has(file)) throw Error('提交缺少文件：' + file);
    const data = current && current.get(file) !== files.get(file)
      ? await output(git, ['cat-file', 'blob', files.get(file)])
      : await fs.readFile(path.join(root, file), 'utf8').catch(() => null);
    if (!data?.trim()) throw Error('无法读取文件或内容为空：' + file);
    return data;
  }
  const view = { kind, read, files };
  const version = (await readJson(read, 'version.json'))?.version;
  if (!version) throw Error('缺少版本信息');
  const deps = await dependencies(view, version);
  const features = await capabilities(view);
  const ui = await frontend(view, version, deep);
  return { ref, version, files, deps, features, ui };
}

function compare(before, after) {
  for (const name of before.features)
    if (!after.features.has(name)) throw Error('核心功能缺失：' + name);
  for (const name of before.deps.features)
    if (!after.deps.features.has(name)) throw Error('依赖或命令缺失：' + name);
}

export async function preflight({ root, kind, git, target, state }) {
  if (!['source', 'install'].includes(kind) || !/^[0-9a-f]{40}$/.test(target)) throw Error('清单目标不明确');
  const ref = (await output(git, ['rev-parse', 'HEAD'])).trim();
  if (!/^[0-9a-f]{40}$/.test(ref)) throw Error('无法确认当前提交');
  const files = await tree(git, ref, kind);
  await disk(root, git, ref, files);
  // 回滚处理器已核验留档与分支。坏版本仍须工作树干净，但不能要求它可运行，
  // 也不能要求旧版拥有新版新增的功能。切换前就深查旧目标，切换后再核实落盘。
  if (state !== undefined) {
    if (state?.kind !== kind || state.previousSha !== target ||
        (ref !== state.targetSha && !(ref === target && state.rollbackStarted === true)))
      throw Error('回滚留档与清单不匹配');
    const expected = await inventory({ root, kind, git }, target,
      ref === target ? files : await tree(git, target, kind), files, true);
    if (expected.version !== state.previousVersion) throw Error('回滚留档与目标版本不匹配');
    return { root, kind, before: null, expected, pending: await checkInstalled(root, expected.deps) };
  }
  const before = await inventory({ root, kind, git }, ref, files);
  const expected = ref === target ? before :
    await inventory({ root, kind, git }, target, await tree(git, target, kind), files);
  compare(before, expected);
  const pending = await checkInstalled(root, before.deps);
  return { root, kind, before, expected, pending };
}

export async function verify({ root, kind, git, target, snapshot }) {
  if (snapshot?.kind !== kind || snapshot.root !== root || snapshot.expected?.ref !== target)
    throw Error('清单与目标不匹配');
  const ref = (await output(git, ['rev-parse', 'HEAD'])).trim();
  if (ref !== target) throw Error('实际提交与目标不符');
  const files = snapshot.expected.files;
  await disk(root, git, ref, files);
  const actual = await inventory({ root, kind, git }, ref, files);
  if (snapshot.before) compare(snapshot.before, actual);
  compare(snapshot.expected, actual);
  const missing = await checkInstalled(root, actual.deps);
  if (missing.length) throw Error('依赖或命令未就绪：' + missing.slice(0, 5).join('、'));
}
