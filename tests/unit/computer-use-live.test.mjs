import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createComputerUse } from '../../engine/computer-use/controller.mjs';
import { createLiveStream } from '../../engine/computer-use/live.mjs';
import registry from '../../engine/tools/confirm-registry.mjs';

// 2026-12-16：连续画面流 —— 授权期间为观察过的窗口保留最新帧（observe 复用 + 前端实时预览）。

const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fixture(t, live) {
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-cu-live-'));
  let now = 1000;
  const screenCalls = [], observedWindows = [], ensured = [];
  const winA = { handle: '100', pid: 10, started: 'start', title: 'Canvas', process: 'paint', foreground: true };
  const adapter = {
    supported: true,
    windows: async () => [winA],
    foreground: async () => winA,
    observe: async (w) => { observedWindows.push(w); return { window: w, elements: [{ id: '1', name: 'Body', type: 'Edit', value: '', actions: ['click'] }] }; },
    screen: async (w, opts) => { screenCalls.push(w); fs.writeFileSync(opts.outPath, Buffer.concat([PNG_HEAD, Buffer.alloc(8)])); return { width: 100, height: 50, bounds: { x: 5, y: 6, width: 100, height: 50 } }; },
    act: async () => ({ ok: true }),
  };
  const service = createComputerUse({ adapter, registry, now: () => now, sessionExists: (s) => s === 's1', wsRoot,
    push: () => {}, log: () => {}, escStop: false, live });
  t.after(() => { try { service.stop(); } catch {} try { registry.cancelAll('s1'); } catch {} try { fs.rmSync(wsRoot, { recursive: true, force: true }); } catch {} });
  return { service, screenCalls, observedWindows, ensured, winA };
}

test('observe screen：没有最新帧时用按需截图，并启动该窗口的连续采集', async (t) => {
  const ensured = [];
  const live = { ensure: (w) => { ensured.push(w); return { ok: true }; }, latestFor: () => null, snapshot: () => ({ ok: false, error: 'no frame' }), stop: () => {} };
  const f = fixture(t, live);
  await f.service.grant({ sessionId: 's1', coordinates: true });
  const seen = await f.service.observe('s1', { mode: 'screen' });
  assert.equal(f.screenCalls.length, 1);
  assert.equal(seen.width, 100); assert.equal(seen.bounds.x, 5);
  assert.equal(ensured.length, 1);
  assert.equal(ensured[0].handle, '100');
  assert.equal(seen.source, undefined);
});

test('observe screen：最新帧够新且窗口在前台时直接复用，不再拉起按需截图', async (t) => {
  const frameDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-live-frame-'));
  const framePath = path.join(frameDir, 'latest.png');
  fs.writeFileSync(framePath, Buffer.concat([PNG_HEAD, Buffer.alloc(8)]));
  t.after(() => { try { fs.rmSync(frameDir, { recursive: true, force: true }); } catch {} });
  const ensured = [];
  const live = {
    ensure: (w) => { ensured.push(w); return { ok: true }; },
    latestFor: (w) => (String(w.handle) === '100' ? { file: framePath, meta: { width: 80, height: 40, bounds: { x: 10, y: 20, width: 80, height: 40 } } } : null),
    snapshot: () => ({ ok: true }),
    stop: () => {},
  };
  const f = fixture(t, live);
  await f.service.grant({ sessionId: 's1', coordinates: true });
  const seen = await f.service.observe('s1', { mode: 'screen' });
  assert.equal(f.screenCalls.length, 0, '有最新帧时不应再调用 adapter.screen');
  assert.equal(seen.width, 80); assert.equal(seen.height, 40);
  assert.equal(seen.bounds.x, 10); assert.equal(seen.bounds.y, 20);
  assert.equal(seen.source, 'live');
  assert.ok(seen.image?.url, '观察结果仍应带图片 URL');
  assert.equal(ensured.length, 1);
});

test('停止授权会停掉连续采集；liveSnapshot 透传 / 缺省给出不可用提示', async (t) => {
  let stops = 0;
  const live = { ensure: () => ({ ok: true }), latestFor: () => null, stop: () => { stops++; }, snapshot: () => ({ ok: true, image: 'data:image/jpeg;base64,AA==' }) };
  const f = fixture(t, live);
  assert.equal(f.service.liveSnapshot().ok, true);
  await f.service.grant({ sessionId: 's1', coordinates: true });
  f.service.stop();
  assert.equal(stops, 1);
  // 没有 live 依赖时：缺省不可用
  const f2 = fixture(t, null);
  const snap = f2.service.liveSnapshot();
  assert.equal(snap.ok, false);
  assert.match(snap.error, /不可用/);
});

test('live 模块：采集助手启停/最新帧/预览（注入 spawn，不真的起 PowerShell）', async (t) => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-live-mod-'));
  t.after(() => { try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {} });
  const spawned = []; let kills = 0;
  const spawn = (cmd, args) => { spawned.push({ cmd, args }); return { on() {}, kill() { kills++; } }; };
  let nowVal = 100000;
  const live = createLiveStream({ enabled: true, spawn, now: () => nowVal, tmpRoot, log: () => {} });
  assert.equal(live.snapshot().ok, false);
  assert.equal(live.ensure({ handle: '1234', pid: 42 }).ok, true);
  assert.equal(spawned.length, 1);
  assert.match(spawned[0].args.join(' '), /live-capture\.ps1/);
  const dir = spawned[0].args[spawned[0].args.indexOf('-OutDir') + 1];
  fs.writeFileSync(path.join(dir, 'latest.png'), PNG_HEAD);
  fs.writeFileSync(path.join(dir, 'latest.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
  const meta = (extra = {}) => JSON.stringify({ at: 99000, handle: '1234', pid: 42, foreground: true, width: 80, height: 40, bounds: { x: 10, y: 20, width: 80, height: 40 }, title: 'Demo', ...extra });
  fs.writeFileSync(path.join(dir, 'meta.json'), meta());
  const fresh = live.latestFor({ handle: '1234' });
  assert.ok(fresh?.file.endsWith('latest.png'));
  const snap = live.snapshot();
  assert.equal(snap.ok, true); assert.equal(snap.width, 80); assert.equal(snap.title, 'Demo');
  assert.ok(snap.image.startsWith('data:image/jpeg;base64,'));
  assert.equal(snap.fresh, true);
  // 不在前台：observe 不应用最新帧（回退按需截图）
  fs.writeFileSync(path.join(dir, 'meta.json'), meta({ foreground: false }));
  assert.equal(live.latestFor({ handle: '1234' }), null);
  // 过期
  fs.writeFileSync(path.join(dir, 'meta.json'), meta({ at: 90000 }));
  assert.equal(live.latestFor({ handle: '1234' }), null);
  // 别的窗口
  fs.writeFileSync(path.join(dir, 'meta.json'), meta());
  assert.equal(live.latestFor({ handle: '9999' }), null);
  // 换窗口：重启采集助手
  assert.equal(live.ensure({ handle: '5678', pid: 43 }).ok, true);
  assert.equal(spawned.length, 2);
  assert.equal(kills, 1);
  live.stop();
  assert.equal(live.snapshot().ok, false);
  // 禁用时全部安全返回
  const off = createLiveStream({ enabled: false, spawn, tmpRoot });
  assert.equal(off.ensure({ handle: '1' }).ok, false);
  assert.equal(off.snapshot().ok, false);
  assert.equal(off.latestFor({ handle: '1' }), null);
});

test('接线契约：server 注入 live；路由有 /api/computer/live；面板有实时预览；ps1 约束', () => {
  const server = fs.readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8');
  assert.match(server, /createLiveStream\(\{[\s\S]*?enabled:\s*process\.platform === 'win32'/);
  assert.match(server, /createComputerUse\(\{[\s\S]*?live:\s*computerLive/);
  const routes = fs.readFileSync(new URL('../../engine/computer-use/routes.mjs', import.meta.url), 'utf8');
  assert.ok(routes.includes('/api/computer/live') && routes.includes('liveSnapshot'));
  const panel = fs.readFileSync(new URL('../../frontend/src/components/panels/ComputerUsePanel.tsx', import.meta.url), 'utf8');
  for (const w of ['实时预览', '/api/computer/live']) assert.ok(panel.includes(w), w);
  const helper = fs.readFileSync(new URL('../../engine/computer-use/live-capture.ps1', import.meta.url), 'utf8');
  for (const w of ['CopyFromScreen', 'latest.png', 'latest.jpg', 'meta.json']) assert.ok(helper.includes(w), w);
  assert.equal([...helper].filter((ch) => ch.charCodeAt(0) > 127).length, 0, 'live-capture.ps1 必须 ASCII-only');
  const ctrl = fs.readFileSync(new URL('../../engine/computer-use/controller.mjs', import.meta.url), 'utf8');
  for (const w of ['live?.latestFor', 'live?.ensure', 'live?.stop', 'liveSnapshot']) assert.ok(ctrl.includes(w), w);
});
