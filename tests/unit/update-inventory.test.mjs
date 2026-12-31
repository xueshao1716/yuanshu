import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { preflight, verify } from '../../engine/update-inventory.mjs';

const shim = process.platform === 'win32' ? '.cmd' : '';
function fixture(t, kind = 'source') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-inventory-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const put = (file, data) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), typeof data === 'string' ? data : JSON.stringify(data), { mode: 0o755 });
  };
  const remove = file => fs.unlinkSync(path.join(root, file));
  const run = (...args) => execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@localhost',
    '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...args],
  { cwd: root, stdio: 'pipe', windowsHide: true, encoding: 'utf8' }).trim();
  const git = async args => {
    try { return { ok: true, out: run(...args) }; }
    catch (e) { return { ok: false, err: e.stderr }; }
  };
  const commit = () => {
    run('add', '.');
    run('commit', '-qm', 'release');
    return run('rev-parse', 'HEAD');
  };
  const tool = dir => dir ? 'vite' : 'typescript';
  const command = dir => dir ? 'vite' : 'tsc';
  const packages = (dir, name, version = '1') => {
    const pkg = { version: '1.0.0', dependencies: name ? { [name]: version } : {} };
    const modules = name ? { ['node_modules/' + name]: { version } } : {};
    if (dir !== 'mcp-server/') {
      pkg.devDependencies = { [tool(dir)]: '1' };
      modules['node_modules/' + tool(dir)] = { version: '1', bin: { [command(dir)]: 'cli.js' }, dev: true };
    }
    put(dir + 'package.json', pkg);
    put(dir + 'package-lock.json', { packages: { '': pkg, ...modules, 'node_modules/other-os': { optional: true } } });
  };
  run('init', '-q');
  put('.gitignore', 'node_modules/\n');
  put('version.json', { version: '1.0.0' });
  put('server.mjs', 'const routes = [["POST", "/api/chat", handler]];');
  put('engine/unified-chat.mjs', 'export async function handleUnifiedChat() {}');
  put('engine/session.mjs', 'import "./state.mjs";');
  put('engine/state.mjs', 'export const ready = true');
  put('mcp-server/index.mjs', 'export const main = 1');
  put('frontend/dist/index.html', '<script src="./assets/index-1.js"></script>');
  put('frontend/dist/assets/index-1.js', '"1.0.0";import("./lazy.js")');
  put('frontend/dist/assets/lazy.js', 'export default 1');
  put('docs/说明.md', 'old');
  put('skills/assistant/SKILL.md', 'assistant');
  for (const [dir, name] of [['', 'ws'], ['frontend/', 'react'], ['mcp-server/', '@modelcontextprotocol/sdk']]) {
    packages(dir, name);
    if (dir === 'frontend/' && kind === 'install') continue;
    put(dir + 'node_modules/' + name + '/package.json', { name, version: '1' });
    if (dir !== 'mcp-server/' && kind === 'source') {
      put(dir + 'node_modules/' + tool(dir) + '/package.json', { name: tool(dir), version: '1' });
      put(dir + 'node_modules/' + tool(dir) + '/cli.js', 'run()');
      put(dir + 'node_modules/.bin/' + command(dir) + shim, 'tool');
    }
  }
  const before = commit();
  const target = () => {
    const sha = commit();
    run('switch', '-q', '--detach', before);
    return { root, kind, git, target: sha };
  };
  return { put, remove, run, packages, target, initial: { root, kind, git, target: before } };
}

test('前端换指纹、正常删文档、依赖升版和回滚不按数量误杀，必须核对实际落盘', async t => {
  const f = fixture(t);
  f.remove('docs/说明.md');
  f.put('engine/update-new.mjs', 'export function addedInUpdate() {}');
  f.put('frontend/dist/index.html', '<script src="/assets/index-2.js?v=2"></script>');
  f.put('frontend/dist/assets/index-2.js', '"1.0.0";import("./lazy.js")');
  f.packages('', 'ws', '2');
  const args = f.target();
  const snapshot = await preflight(args);
  await assert.rejects(verify({ ...args, snapshot }), /提交|HEAD/);
  f.run('switch', '-q', '--detach', args.target);
  await assert.rejects(verify({ ...args, snapshot }), /ws/);
  f.put('node_modules/ws/package.json', { name: 'ws', version: '2' });
  await verify({ ...args, snapshot });
  const rollback = await preflight(f.initial);
  f.run('switch', '-q', '--detach', f.initial.target);
  f.put('node_modules/ws/package.json', { name: 'ws', version: '1' });
  await verify({ ...f.initial, snapshot: rollback });
});

for (const [reason, change, expected] of [
  ['核心导出消失', f => f.put('engine/unified-chat.mjs', 'export const dummy = 1'), /handleUnifiedChat/],
  ['接口移除', f => f.put('server.mjs', 'const routes = []'), /api\/chat/],
  ['直接依赖被删', f => f.packages('', null), /ws/],
  ['技能入口被删', f => f.remove('skills/assistant/SKILL.md'), /skills\/assistant/],
  ['锁文件版本不符', f => f.put('mcp-server/package-lock.json', { version: '0.9.0', packages: { '': {} } }), /锁文件/],
  ['间接导入模块被删', f => f.remove('engine/state.mjs'), /engine\/state\.mjs/],
  ['新增模块引用未提交文件', f => f.put('engine/new.mjs', 'import("./missing.mjs")'), /engine\/missing\.mjs/],
  ['前端入口版本不符', f => f.put('frontend/dist/assets/index-1.js', '"0.9.0"'), /版本/],
  ['懒加载不在目标树', f => f.remove('frontend/dist/assets/lazy.js'), /lazy\.js/],
  ['锁文件被删', f => f.remove('mcp-server/package-lock.json'), /mcp-server\/package-lock/],
]) test('变更前拒绝：' + reason, async t => {
  const f = fixture(t);
  change(f);
  const args = f.target();
  await assert.rejects(preflight(args), expected);
  assert.equal(f.run('rev-parse', 'HEAD'), f.initial.target);
});

for (const [kind, reason, change] of [
  ['source', '新版新增技能', f => f.put('skills/new/SKILL.md', 'new')],
  ['install', '新版深层懒加载缺包', f => f.put('frontend/dist/assets/lazy.js', 'import("./missing.js")')],
]) test('受检回滚只以旧目标为基线：' + reason, async t => {
  const f = fixture(t, kind);
  change(f);
  const { target: targetSha } = f.target();
  f.run('switch', '-q', '--detach', targetSha);
  const state = { kind, targetSha, previousSha: f.initial.target, previousVersion: '1.0.0' };
  const args = { ...f.initial, state };
  await assert.rejects(preflight(f.initial), /skills\/new|missing\.js/);
  const snapshot = await preflight(args);
  f.put('engine/state.mjs', 'user edit');
  await assert.rejects(preflight(args), /engine\/state\.mjs/);
  f.put('engine/state.mjs', 'export const ready = true');
  f.run('switch', '-q', '--detach', args.target);
  await verify({ ...args, snapshot });
  f.remove('node_modules/ws/package.json');
  await assert.rejects(verify({ ...args, snapshot }), /ws/);
  await preflight({ ...args, state: { ...state, rollbackStarted: true } });
});

test('受检回滚仍拒绝不匹配的留档和旧目标深层缺包', async t => {
  const f = fixture(t);
  f.put('frontend/dist/assets/lazy.js', 'import("./lost.js")');
  const args = f.target();
  const state = { kind: args.kind, targetSha: f.initial.target, previousSha: args.target, previousVersion: '1.0.0' };
  await assert.rejects(preflight({ ...args, state: { ...state, previousSha: state.targetSha } }), /留档/);
  await assert.rejects(preflight({ ...args, state }), /lost\.js/);
});

test('源码核对开发工具、命令垫片和全部跟踪文件；缺失 MCP 可以补装但不可带病重启', async t => {
  const { remove, put, initial } = fixture(t);
  const sdk = 'mcp-server/node_modules/@modelcontextprotocol/sdk/package.json';
  remove(sdk);
  const args = { ...initial, snapshot: await preflight(initial) };
  await assert.rejects(verify(args), /sdk/);
  put(sdk, { name: '@modelcontextprotocol/sdk', version: '1' });
  await verify(args);
  for (const file of ['frontend/node_modules/.bin/vite' + shim, 'node_modules/.bin/tsc' + shim,
    'node_modules/typescript/cli.js', 'frontend/node_modules/react/package.json']) {
    remove(file);
    await assert.rejects(verify(args), /vite|tsc|typescript|react/);
    put(file, 'restored');
  }
  remove('docs/说明.md');
  await assert.rejects(verify(args), /说明|文件/);
});

test('安装版只核对入包清单及生产依赖，缺失运行模块仍失败', async t => {
  const { run, remove, initial } = fixture(t, 'install');
  run('sparse-checkout', 'set', '--no-cone', '/*', '!/docs/', '!/frontend/', '/frontend/dist/');
  const args = { ...initial, snapshot: await preflight(initial) };
  await verify(args);
  remove('engine/unified-chat.mjs');
  await assert.rejects(verify(args), /文件|unified-chat/);
});

test('清单缺尾和安装后新增的工作树改动均不能通过', async t => {
  const { initial, put } = fixture(t);
  const git = async args => {
    const result = await initial.git(args);
    if (args[0] === 'ls-tree') result.out = result.out.slice(0, -1);
    return result;
  };
  await assert.rejects(preflight({ ...initial, git }), /截断/);
  const snapshot = await preflight(initial);
  put('engine/state.mjs', 'tampered');
  await assert.rejects(verify({ ...initial, snapshot }), /engine\/state\.mjs/);
});
