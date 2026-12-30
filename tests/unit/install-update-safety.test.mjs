import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { readBuildInfo, writeBuildInfo, updateInstalledApp } from '../../engine/install-update.mjs';

function fixture(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-git-upgrade-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const remote = path.join(base, 'upstream'), root = path.join(base, 'app');
  const cmd = (cwd, ...args) => execFileSync('git', [
    '-c', 'user.name=test', '-c', 'user.email=test@localhost', '-c', 'commit.gpgsign=false',
    ...(cwd === remote ? ['-c', 'core.autocrlf=false'] : []), ...args,
  ], { cwd, windowsHide: true, encoding: 'utf8', stdio: 'pipe' }).trim();
  const put = (dir, file, content) => fs.writeFileSync(path.join(dir, file), content);
  function commit(dir, version) {
    put(dir, 'server.mjs', version);
    cmd(dir, 'add', 'server.mjs');
    cmd(dir, 'commit', '-qm', version);
    return cmd(dir, 'rev-parse', 'HEAD');
  }
  fs.mkdirSync(remote);
  fs.mkdirSync(root);
  cmd(remote, 'init', '-q', '-b', 'main');
  fs.mkdirSync(path.join(remote, 'tests'));
  put(remote, 'tests/excluded.txt', 'not installed');
  // Windows 安装包从 CRLF 工作树复制，Git 对象里的同一份文本是 LF。
  put(root, 'package-lock.json', '{}\r\n');
  put(remote, 'package-lock.json', '{}\n');
  cmd(remote, 'add', '.');
  const before = commit(remote, 'old');
  put(root, 'server.mjs', 'old');
  put(root, '.token', 'preserve');
  writeBuildInfo(root, before);
  const after = commit(remote, 'new');
  async function update(npm = async () => ({ ok: true })) {
    return updateInstalledApp({ root, sources: [pathToFileURL(remote).href], npm,
      git: async args => {
        try { return { ok: true, out: cmd(root, ...args) }; }
        catch (error) { return { ok: false, err: error.stderr }; }
      },
    });
  }
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');
  return { root, remote, cmd, put, update, commit, read, before, after };
}

test('首次升级不覆盖手改的安装文件；干净树才快进；禁止覆盖未跟踪冲突', async t => {
  const f = fixture(t);
  f.put(f.root, 'server.mjs', 'edited');
  const blocked = await f.update();
  assert.equal(blocked.ok, false);
  assert.equal(f.read('server.mjs'), 'edited');
  assert.equal(readBuildInfo(f.root).commit, f.before);
  f.put(f.root, 'server.mjs', 'old');
  const updated = await f.update();
  assert.equal(updated.ok, true, updated.error);
  assert.equal(f.read('server.mjs'), 'new');
  assert.equal(f.read('.token'), 'preserve');
  assert.ok(!fs.existsSync(path.join(f.root, 'tests/excluded.txt')));
  f.put(f.root, 'new.mjs', 'local');
  f.put(f.remote, 'new.mjs', 'remote');
  f.cmd(f.remote, 'add', 'new.mjs');
  f.commit(f.remote, 'next');
  const collision = await f.update();
  assert.equal(collision.stage, 'preflight');
  assert.equal(f.read('new.mjs'), 'local');
  assert.equal(f.cmd(f.root, 'rev-parse', 'HEAD'), f.after);
});

test('安装版已有 Git：脏树和独立提交均不可被更新覆盖', async t => {
  const f = fixture(t);
  const updated = await f.update();
  assert.equal(updated.ok, true, updated.error);
  f.commit(f.remote, 'next');
  f.put(f.root, 'server.mjs', 'edited');
  assert.equal((await f.update()).ok, false);
  assert.equal(f.read('server.mjs'), 'edited');
  const local = f.commit(f.root, 'private');
  assert.equal((await f.update()).ok, false);
  assert.equal(f.cmd(f.root, 'rev-parse', 'HEAD'), local);
  assert.equal(f.read('server.mjs'), 'private');
});

test('依赖失败不提前盖章，重试成功才写新标记', async t => {
  const f = fixture(t);
  const failed = await f.update(async () => ({ ok: false, err: 'offline' }));
  assert.equal(failed.stage, 'dependencies', failed.error);
  assert.equal(readBuildInfo(f.root).commit, f.before);
  const retry = await f.update();
  assert.equal(retry.ok, true, retry.error);
  assert.equal(readBuildInfo(f.root).commit, f.after);
});

test('构建标记写入失败不能报成功', async t => {
  const f = fixture(t);
  const failed = await f.update(async () => {
    f.put(f.root, 'version.json', 'invalid json');
    return { ok: true };
  });
  assert.equal(failed.ok, false);
  assert.equal(failed.stage, 'stamp');
  assert.equal(readBuildInfo(f.root).commit, f.before);
});
