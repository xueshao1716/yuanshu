import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { frontend } from '../../engine/update-inventory-features.mjs';
import { keepRepoFile } from '../../engine/install-update.mjs';
import { pruneDist } from '../../scripts/prune-dist.mjs';
import { releaseSuites } from '../../scripts/release-integrity.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const tracked = new Set(execFileSync('git', ['ls-files', '-z'], {
  cwd: root, encoding: 'utf8', maxBuffer: 64 << 20,
}).split('\0').filter(Boolean));
const web = 'frontend/dist/';
const board = 'assets/Board-Dgbc02Fx.js';
const shared = 'assets/message-circle-DMALv2q8.js';

test('两个旧看板和共享依赖必须随 Git 入库，不能靠运行区残留', () => {
  for (const prefix of [web, 'app/dist/']) {
    for (const file of [board, 'assets/Board-BjIyNQ5P.js', shared])
      assert.ok(tracked.has(prefix + file), prefix + file);
  }
});

test('不依赖最近的 Git 历史也保留旧页面共享分块', () => {
  const result = pruneDist({ distDir: path.join(root, web), extraEntries: [] });
  assert.ok(!result.orphans.includes(path.basename(shared)), shared);
});

test('历史资源缺失时必须在删除任意分块前阻断', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-history-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.writeFileSync(path.join(dir, 'index.html'), '<script src="./assets/index-AAAAAAAA.js"></script>');
  fs.writeFileSync(path.join(dir, 'assets/index-AAAAAAAA.js'), '');
  const orphan = path.join(dir, 'assets/Lost-AAAAAAAA.js');
  fs.writeFileSync(orphan, 'preserve');
  assert.throws(() => pruneDist({ distDir: dir, apply: true, extraEntries: [] }), /历史资源/);
  assert.equal(fs.readFileSync(orphan, 'utf8'), 'preserve');
});

test('直接运行同步命令也要在清空客户端或覆盖 public 前核验历史文件', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-sync-history-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'scripts'));
  for (const name of ['sync-frontend.mjs', 'frontend-history.mjs', 'frontend-history'])
    fs.cpSync(path.join(root, 'scripts', name), path.join(dir, 'scripts', name), { recursive: true });
  for (const prefix of ['app/dist', 'public', 'frontend/dist']) {
    fs.mkdirSync(path.join(dir, prefix), { recursive: true });
    fs.writeFileSync(path.join(dir, prefix, 'index.html'), prefix);
  }
  assert.throws(() => execFileSync(process.execPath, ['scripts/sync-frontend.mjs'], {
    cwd: dir, stdio: 'pipe', windowsHide: true,
  }), /历史资源缺失/);
  for (const prefix of ['app/dist', 'public'])
    assert.equal(fs.readFileSync(path.join(dir, prefix, 'index.html'), 'utf8'), prefix);
});

test('强制发布检查不得遗漏历史兼容回归', () => {
  assert.ok(releaseSuites['frontend-history.test.mjs'] >= 11);
  for (const file of ['installer/build.mjs', 'installer/build-linux.mjs'])
    assert.ok(fs.readFileSync(path.join(root, file), 'utf8').includes('assertHistoryBundle(appDir, manifest)'), file);
  const release = fs.readFileSync(path.join(root, 'scripts/release-integrity.mjs'), 'utf8');
  assert.ok(release.includes('assertHistoryBundle(repo,') && release.includes('client: true'));
});

test('安装图标及脚本直接引用的标识都必须存在', async () => {
  const files = new Map([
    [web + 'index.html', '<script src="./assets/index-x.js"></script><link href="/manifest.webmanifest">'],
    [web + 'assets/index-x.js', '"1.0.0";const mark="/branding/app.svg"'],
    [web + 'manifest.webmanifest', '{"icons":[{"src":"/icons/large.png"}]}'],
    [web + 'branding/app.svg', ''], [web + 'icons/large.png', ''],
  ]);
  const read = file => files.get(file);
  assert.equal((await frontend({ files, read }, '1.0.0', true)).assets.size, 4);
  files.delete(web + 'icons/large.png');
  await assert.rejects(frontend({ files, read }, '1.0.0', true), /large\.png/);
});

test('递归核查录音脚本、new URL 图片和 CSS 文件内的资源，不把外部链接当成本地文件', async () => {
  const contents = new Map([
    [web + 'index.html', '<script src="./assets/index-test.js"></script>'],
    [web + 'assets/index-test.js', '"1.0.0";import("./page.css");new URL(`audio.js`,import.meta.url);new URL("image.webp", import.meta.url)'],
    [web + 'assets/audio.js', 'import("./nested.js")'],
    [web + 'assets/nested.js', 'const logo="/assets/portraits/logo.png"'],
    [web + 'assets/portraits/logo.png', ''],
    [web + 'assets/page.css', 'a{background:url("./depth.webp?v=2")}b{background:url(https://example.invalid/logo.png)}'],
    [web + 'assets/depth.webp', ''],
    [web + 'assets/image.webp', ''],
  ]);
  const check = () => frontend({ files: contents, read: file => contents.get(file) }, '1.0.0', true);
  assert.equal((await check()).assets.size, 7);
  for (const name of ['audio.js', 'nested.js', 'image.webp', 'depth.webp', 'portraits/logo.png']) {
    const file = web + 'assets/' + name, saved = contents.get(file);
    contents.delete(file);
    await assert.rejects(check, err => err.message.includes(file));
    contents.set(file, saved);
  }
});

test('固定入口逐版递归重算，不能删掉整份基准或缩减引用范围', async () => {
  const expected = { '3.16.0': ['index-BFfUnsXM.js', 251], '3.18.6': ['index-BQEliIT4.js', 253] };
  for (const [version, [name, count]] of Object.entries(expected)) {
    const manifest = 'scripts/frontend-history/' + version + '.json';
    assert.ok(tracked.has(manifest), manifest);
    const { html, sha256 } = JSON.parse(fs.readFileSync(path.join(root, manifest)));
    const read = f => f === web + 'index.html' ? html : fs.readFileSync(path.join(root, f), 'utf8');
    const graph = await frontend({ files: tracked, read }, version, true);
    assert.equal(graph.entry, web + 'assets/' + name);
    assert.equal(graph.assets.size, count);
    assert.deepEqual(graph.assets, new Set(Object.keys(sha256).map(f => web + f)));
  }
});

test('安装清单必须包含旧文件及基准，即使本地同名文件存在', async () => {
  const { assertHistoryBundle } = await import('../../scripts/frontend-history.mjs');
  const files = new Set([...tracked].filter(keepRepoFile));
  assertHistoryBundle(root, files);
  for (const name of [web + board, web + 'assets/capture-worklet-CvN6lzW2.js', 'scripts/frontend-history/3.18.6.json', 'public/portraits/companion.png']) {
    const subset = new Set(files);
    subset.delete(name);
    assert.throws(() => assertHistoryBundle(root, subset), err => err.message.includes(name));
  }
});

test('客户端必须跟踪同一组历史文件，安装版无需 app 目录', async () => {
  const { assertHistoryBundle } = await import('../../scripts/frontend-history.mjs');
  assertHistoryBundle(root, tracked, { client: true });
  const subset = new Set(tracked);
  subset.delete('app/dist/' + board);
  assert.throws(() => assertHistoryBundle(root, subset, { client: true }), /app\/dist\/assets\/Board-Dgbc02Fx/);
});

test('篡改同名脚本或二进制、修改清单自证均被阻断', async t => {
  const { assertHistoryBundle } = await import('../../scripts/frontend-history.mjs');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-stage-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const stage = new Set(['public/portraits/companion.png']);
  for (const version of ['3.16.0', '3.18.6']) {
    const file = 'scripts/frontend-history/' + version + '.json';
    stage.add(file);
    for (const name of Object.keys(JSON.parse(fs.readFileSync(path.join(root, file))).sha256)) stage.add(web + name);
  }
  for (const file of stage) {
    fs.mkdirSync(path.dirname(path.join(tmp, file)), { recursive: true });
    fs.copyFileSync(path.join(root, file), path.join(tmp, file));
  }
  assertHistoryBundle(tmp, stage);
  for (const name of [web + board, web + 'icons/icon-192.png', 'scripts/frontend-history/3.16.0.json']) {
    const file = path.join(tmp, name), saved = fs.readFileSync(file);
    if (name.endsWith('.json')) {
      const obj = JSON.parse(saved);
      delete obj.sha256[board];
      fs.writeFileSync(file, JSON.stringify(obj));
    } else fs.appendFileSync(file, Buffer.from([255]));
    assert.throws(() => assertHistoryBundle(tmp, stage), err => err.message.includes(name));
    fs.writeFileSync(file, saved);
  }
});
