import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { backupNow, restoreBackup } from '../../engine/data-guard.mjs';

async function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-restore-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const workspaceRoot = path.join(root, 'ws'), outside = path.join(root, 'outside');
  const cfg = { backupRoot: path.join(root, 'backups'), keyFile: path.join(root, 'backup.key') };
  const targetWorkspace = path.join(root, 'target');
  const targets = { targetWorkspace, targetSessionsDir: path.join(root, 'sessions'), targetAgentDir: path.join(root, 'agent') };
  fs.mkdirSync(outside);
  fs.mkdirSync(path.join(workspaceRoot, '项目', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(workspaceRoot, '项目', 'demo', 'file.txt'), 'restored');
  await backupNow({ ...cfg, workspaceRoot });
  return { outside, targetWorkspace, restore: options => restoreBackup({ ...cfg, ...targets, ...options }) };
}

for (const kind of ['目标根目录', '根目录的父级', '文件的中间目录']) {
  test('拒绝恢复到目录链接：' + kind, async t => {
    const { outside, targetWorkspace, restore } = await fixture(t);
    const linked = kind === '文件的中间目录' ? path.join(targetWorkspace, '项目', 'demo') : targetWorkspace;
    fs.mkdirSync(path.dirname(linked), { recursive: true });
    fs.symlinkSync(outside, linked, 'junction');
    const target = kind === '根目录的父级' ? path.join(targetWorkspace, 'child') : targetWorkspace;
    await assert.rejects(restore({ targetWorkspace: target, allowOverwrite: kind === '文件的中间目录' }), /链接/);
    assert.deepEqual(fs.readdirSync(outside), []);
  });
}

for (const kind of ['符号链接', '硬链接', '普通文件']) {
  test('覆盖恢复的目标文件：' + kind, async t => {
    const { outside, targetWorkspace, restore } = await fixture(t);
    const original = path.join(outside, 'original.txt'), dest = path.join(targetWorkspace, '项目', 'demo', 'file.txt');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(original, 'untouched');
    if (kind === '普通文件') {
      fs.writeFileSync(dest, 'original');
      assert.equal((await restore({ allowOverwrite: true })).ok, true);
      assert.equal(fs.readFileSync(dest, 'utf8'), 'restored');
      return;
    }
    if (kind === '硬链接') fs.linkSync(original, dest);
    else {
      try { fs.symlinkSync(original, dest, 'file'); }
      catch (e) {
        if (e.code !== 'EPERM' || process.platform !== 'win32') throw e;
        // Windows 普通用户可能无创建文件符号链接的权限，在文件位置放置真实 junction。
        t.diagnostic('文件符号链接无权限，改用文件位置的目录联接检查最后一段');
        fs.symlinkSync(outside, dest, 'junction');
      }
    }
    await assert.rejects(restore({ allowOverwrite: true }), /链接/);
    assert.equal(fs.readFileSync(original, 'utf8'), 'untouched');
  });
}
