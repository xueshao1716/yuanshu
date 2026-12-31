import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { sparsePatterns, readBuildInfo, writeBuildInfo } from '../../engine/install-update.mjs';
import { createRollbackHandler, readUpdateState, recordPreUpdate, statePath } from '../../engine/update-rollback.mjs';
import * as archive from '../../engine/update-rollback-state.mjs';

function fixture(t, kind = 'source', confirm = true) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu rollback '));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', [
    '-c', 'user.name=test', '-c', 'user.email=test@localhost', '-c', 'commit.gpgsign=false', ...args,
  ], { cwd: root, encoding: 'utf8', windowsHide: true, stdio: 'pipe' }).trim();
  const put = (name, value) => fs.writeFileSync(path.join(root, name), value);
  const read = name => fs.readFileSync(path.join(root, name), 'utf8');
  git('init', '-q', '-b', 'main');
  put('.gitignore', 'node_modules/\nsecret.local\n');
  for (const name of ['service', 'frontend', 'mcp-server']) {
    const dir = name === 'service' ? '' : name + '/';
    if (dir) fs.mkdirSync(path.join(root, dir));
    const pkg = { name, version: '1.0.0', private: true };
    put(dir + 'package.json', JSON.stringify(pkg));
    put(dir + 'package-lock.json', JSON.stringify({ ...pkg, lockfileVersion: 3, packages: { '': pkg } }));
    put(dir + '.npmrc', 'offline=true\nupdate-notifier=false\n');
  }
  put('version.json', '{"version":"3.18.2"}');
  put('secret.local', 'shipped');
  git('add', '.');
  git('add', '-f', 'secret.local');
  git('commit', '-qm', 'before');
  const previousSha = git('rev-parse', 'HEAD');
  git('switch', '-qc', 'release');
  git('rm', '-q', 'secret.local');
  put('version.json', '{"version":"3.18.3"}');
  git('commit', '-qam', 'after');
  const targetSha = git('rev-parse', 'HEAD');
  git('switch', '-q', 'main');
  if (kind === 'install') {
    git('config', 'core.sparseCheckout', 'true');
    put('.git/info/sparse-checkout', sparsePatterns());
    git('read-tree', '-mu', 'HEAD');
    writeBuildInfo(root, previousSha);
    put('.token', 'private');
  }
  const anchor = recordPreUpdate(root, undefined, { kind, previousSha, targetSha });
  git('merge', '--ff-only', 'release');
  if (kind === 'install') writeBuildInfo(root, targetSha);
  if (confirm) {
    assert.equal(archive.confirmUpdate(root, targetSha), true);
    delete anchor.pending;
  }
  const restarts = [], installs = [], lock = { busy: false };
  const execute = (file, args, options) => {
    if (file === 'git') {
      assert.ok(!args.includes('--hard'));
      return { ok: true, out: git(...args) };
    }
    installs.push([path.relative(root, options.cwd), args.at(-1)]);
    return { ok: true, out: '' };
  };
  const handle = opts => createRollbackHandler({ root, platform: 'linux', execute, lock,
    classify: () => kind, scheduleRestart: () => restarts.push('restart'), ...opts });
  return { root, previousSha, targetSha, anchor, put, read, git, handle, restarts, installs, execute, lock };
}

async function request(handle) {
  const res = { writeHead(status) { this.status = status; }, end(text) { this.body = JSON.parse(text); } };
  await handle(res);
  return res;
}

test('留档记录真实双版本和分支，留在 Git 元数据中，不污染源码树', t => {
  const f = fixture(t);
  assert.equal(f.anchor?.previousSha, f.previousSha);
  assert.equal(f.anchor.targetSha, f.targetSha);
  assert.equal(f.anchor.previousVersion, '3.18.2');
  assert.equal(f.anchor.targetVersion, '3.18.3');
  assert.equal(f.anchor.branch, 'refs/heads/main');
  assert.equal(path.dirname(statePath(f.root)), path.join(f.root, '.git'));
  assert.equal(f.git('status', '--porcelain'), '');
  assert.equal(recordPreUpdate(f.root, undefined, { kind: 'source', previousSha: f.targetSha, targetSha: f.targetSha }), null);
  assert.deepEqual(readUpdateState(f.root), f.anchor);
});

test('第二次快进冲突仍可回滚首次更新；分支、记录或 HEAD 变化则拒绝撤销', async t => {
  const f = fixture(t, 'source', false);
  assert.equal(f.anchor.pending, true);
  f.git('switch', '-q', 'release');
  f.put('version.json', '{"version":"3.18.4"}');
  f.put('blocked.txt', 'remote');
  f.git('add', '.');
  f.git('commit', '-qm', 'third');
  const targetSha = f.git('rev-parse', 'HEAD');
  f.git('switch', '-q', 'main');
  const save = () => recordPreUpdate(f.root, undefined, { kind: 'source', previousSha: f.targetSha, targetSha });
  assert.equal(save(), null, '上次更新未确认，不得覆盖');
  assert.equal(archive.confirmUpdate(f.root, targetSha), false);
  assert.equal(archive.confirmUpdate(f.root, f.targetSha), true);
  assert.equal(archive.confirmUpdate(f.root, f.targetSha), true);
  const confirmed = readUpdateState(f.root);
  assert.equal(confirmed.pending, undefined);
  const pending = save();
  assert.ok(pending);
  assert.equal(archive.confirmUpdate(f.root, targetSha), false, '尚未快进');
  assert.deepEqual(Object.keys(pending), Object.keys(f.anchor));
  f.put('blocked.txt', 'local');
  assert.throws(() => f.git('merge', '--ff-only', 'release'));
  assert.equal(f.read('blocked.txt'), 'local');
  assert.equal(f.git('rev-parse', 'HEAD'), f.targetSha);
  assert.equal(typeof archive.discardFailedUpdate, 'function');
  f.git('switch', '-qc', 'other');
  assert.equal(archive.discardFailedUpdate(f.root, pending), false);
  f.git('switch', '-q', 'main');
  fs.writeFileSync(statePath(f.root), JSON.stringify(confirmed));
  assert.equal(archive.discardFailedUpdate(f.root, pending), false);
  fs.writeFileSync(statePath(f.root), JSON.stringify(pending));
  assert.equal(archive.discardFailedUpdate(f.root, pending), true);
  assert.deepEqual(readUpdateState(f.root), confirmed);
  assert.equal(archive.discardFailedUpdate(f.root, pending), false);
  fs.unlinkSync(path.join(f.root, 'blocked.txt'));
  const next = save();
  f.git('merge', '--ff-only', 'release');
  assert.equal(archive.discardFailedUpdate(f.root, next), false);
  assert.deepEqual(readUpdateState(f.root), next);
  assert.equal((await request(f.handle())).status, 200);
  assert.equal(f.git('rev-parse', 'HEAD'), f.targetSha);
});

test('真实默认执行器离线回滚、依赖安装、可再次快进，不宣称已自动重启', { timeout: 60000 }, async t => {
  const f = fixture(t);
  const res = await request(f.handle({ execute: undefined, platform: process.platform, scheduleRestart: () => false }));
  assert.equal(res.status, 200, res.body.error);
  assert.equal(res.body.restartScheduled, false);
  assert.equal(res.body.version, '3.18.2');
  assert.match(res.body.message, /手动重启/);
  assert.match(res.body.message, /静默更新/);
  assert.equal(readUpdateState(f.root), null);
  assert.equal(f.git('rev-parse', 'HEAD'), f.previousSha);
  assert.equal(f.git('status', '--porcelain'), '');
  f.git('merge', '--ff-only', 'release');
  assert.equal(f.git('rev-parse', 'HEAD'), f.targetSha);
});

test('源码依赖失败保留锚点，允许在旧 HEAD 重试；版本复核通过才重启', async t => {
  const f = fixture(t);
  const snapshots = [];
  let broken = true;
  const handle = f.handle({
    execute: (file, ...args) => file === 'npm' && broken ? { ok: false, err: 'offline' } : f.execute(file, ...args),
    preflight: async ({ target }) => ({ sha: target }),
    verify: async ({ snapshot }) => { snapshots.push(snapshot.sha); },
  });
  const failed = await request(handle);
  assert.equal(failed.body.stage, 'dependencies', failed.body.error);
  assert.equal(archive.confirmUpdate(f.root, f.targetSha), false);
  assert.equal(failed.body.codeUpdated, true);
  assert.equal(f.restarts.length, 0);
  assert.equal(f.lock.busy, false);
  assert.equal(readUpdateState(f.root).previousSha, f.previousSha);
  broken = false;
  const retry = await request(handle);
  assert.equal(retry.status, 200, retry.body.error);
  assert.deepEqual(f.installs, ['', 'frontend', 'mcp-server'].map(dir => [dir, '--include=dev']));
  assert.deepEqual(snapshots, [f.previousSha]);
  assert.equal(f.restarts.length, 1);
  assert.equal(f.lock.busy, true);
});

test('安装版保留运行数据和稀疏边界，校验失败不改章；成功后复原旧章', async t => {
  const f = fixture(t, 'install');
  const failed = await request(f.handle({ verify: async () => { throw Error('bad file'); } }));
  assert.equal(failed.body.stage, 'verify', failed.body.error);
  assert.equal(readBuildInfo(f.root).commit, f.targetSha);
  assert.equal(f.restarts.length, 0);
  f.installs.length = 0;
  const retry = await request(f.handle());
  assert.equal(retry.status, 200, retry.body.error);
  assert.deepEqual(f.installs, ['', 'mcp-server'].map(dir => [dir, '--omit=dev']));
  assert.equal(readBuildInfo(f.root).commit, f.previousSha);
  assert.equal(readBuildInfo(f.root).version, '3.18.2');
  assert.equal(f.read('.token'), 'private');
  assert.equal(fs.existsSync(path.join(f.root, 'frontend/package.json')), false);
  f.git('merge', '--ff-only', 'release');
  assert.equal(f.git('rev-parse', 'HEAD'), f.targetSha);
});

for (const kind of ['source', 'install']) {
  test(kind + ' 拦截未跟踪或被忽略的冲突、受跟踪改动及本地提交，不写文件', async t => {
    const f = fixture(t, kind);
    const handle = f.handle();
    f.put('secret.local', 'private');
    assert.equal((await request(handle)).status, 409);
    assert.equal(f.read('secret.local'), 'private');
    fs.unlinkSync(path.join(f.root, 'secret.local'));
    f.put('version.json', 'local');
    assert.equal((await request(handle)).status, 409);
    assert.equal(f.read('version.json'), 'local');
    f.git('commit', '-qam', 'local');
    const local = f.git('rev-parse', 'HEAD');
    assert.equal((await request(handle)).status, 409);
    assert.equal(f.git('rev-parse', 'HEAD'), local);
    assert.equal(f.restarts.length + f.installs.length, 0);
  });
}

test('共享锁、未知环境、缺失分类、开发区、预检拒绝时不移动 HEAD', async t => {
  const f = fixture(t);
  for (const opts of [{ lock: { busy: true } }, { classify: () => 'unknown' }, { classify: undefined },
    { classify: () => 'development' }, { preflight: async () => { throw Error('blocked'); } }]) {
    assert.equal((await request(f.handle(opts))).status, 409);
  }
  assert.equal(f.git('rev-parse', 'HEAD'), f.targetSha);
  assert.equal(f.restarts.length + f.installs.length, 0);
});

test('校验时留档被替换，不能覆盖新留档、盖章或重启', async t => {
  const f = fixture(t, 'install');
  const res = await request(f.handle({ verify: async () => fs.writeFileSync(statePath(f.root), 'replaced') }));
  assert.equal(res.status, 500);
  assert.equal(f.restarts.length, 0);
  assert.equal(readBuildInfo(f.root).commit, f.targetSha);
  assert.equal(fs.readFileSync(statePath(f.root), 'utf8'), 'replaced');
});

test('旧根文件仅兼容读取；已盖章源码必须复原旧章，不复活历史锚点', async t => {
  const f = fixture(t);
  const name = '.yuanshu-update-state.json';
  const legacy = JSON.stringify({ previousSha: f.previousSha, recordedAt: new Date().toISOString(),
    previousVersion: '2026-10-12T10:11:12', kind: 'git' });
  f.put(name, 'bad data');
  assert.equal((await request(f.handle())).status, 409);
  f.put(name, legacy);
  writeBuildInfo(f.root, f.targetSha);
  const res = await request(f.handle());
  assert.equal(res.status, 200, res.body.error);
  assert.equal(readBuildInfo(f.root).commit, f.previousSha);
  assert.equal(f.read(name), legacy);
  assert.equal(readUpdateState(f.root), null);
  fs.unlinkSync(statePath(f.root));
  assert.deepEqual(readUpdateState(f.root), JSON.parse(legacy));
  assert.equal((await request(f.handle({ lock: { busy: false } }))).status, 409);
});

test('非回滚重试的旧 HEAD 不执行依赖安装，状态无法读取也不切换', async t => {
  const f = fixture(t);
  const res = await request(f.handle({ execute: (file, args, opts) => args.includes('status')
    ? { ok: false, err: 'locked' } : f.execute(file, args, opts) }));
  assert.equal(res.status, 409);
  assert.equal(f.git('rev-parse', 'HEAD'), f.targetSha);
  f.git('reset', '--keep', f.previousSha);
  assert.equal((await request(f.handle())).status, 409);
  assert.equal(f.restarts.length + f.installs.length, 0);
});
