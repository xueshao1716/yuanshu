import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createComputerUse } from '../../engine/computer-use/controller.mjs';
import { createLiveStream } from '../../engine/computer-use/live.mjs';
import registry from '../../engine/tools/confirm-registry.mjs';
import { approveStep } from '../helpers/approve-computer-step.mjs';

// 2026-12-16：全屏 Drive 模式（window:"screen"）——虚拟桌面截图 + 任意窗口坐标动作，
// 需授权显式勾选 fullScreen；默认关闭；仅 screen 坐标，不提供控件树。

const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fixture(t, live = null) {
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-cu-full-'));
  let now = 1000;
  const calls = [], pushes = [], screenFullCalls = [], ensured = [];
  const winA = { handle: '100', pid: 10, started: 'start', title: 'Doc', process: 'notepad', foreground: true };
  const adapter = {
    supported: true,
    windows: async () => [winA],
    foreground: async () => winA,
    observe: async (w) => ({ window: w, elements: [{ id: '1', name: 'Body', type: 'Edit', value: '', actions: ['click', 'type'] }] }),
    screen: async (w, opts) => { fs.writeFileSync(opts.outPath, Buffer.concat([PNG_HEAD, Buffer.alloc(8)])); return { width: 100, height: 50, bounds: { x: 0, y: 0, width: 100, height: 50 } }; },
    screenFull: async (opts) => { screenFullCalls.push(opts); fs.writeFileSync(opts.outPath, Buffer.concat([PNG_HEAD, Buffer.alloc(8)])); return { width: 200, height: 100, bounds: { x: 0, y: 0, width: 200, height: 100 } }; },
    act: async (args) => { calls.push(args); return { ok: true, executed: args }; },
  };
  const service = createComputerUse({ adapter, registry, now: () => now, sessionExists: (s) => s === 's1', wsRoot,
    push: (sid, type, data) => pushes.push({ sid, type, data }), log: () => {}, escStop: false, live });
  t.after(() => { try { service.stop(); } catch {} try { registry.cancelAll('s1'); } catch {} try { fs.rmSync(wsRoot, { recursive: true, force: true }); } catch {} });
  return { service, calls, pushes, screenFullCalls, ensured };
}

test('未勾选 fullScreen：window:"screen" 被拒绝，不进行全屏截图', async (t) => {
  const f = fixture(t);
  await f.service.grant({ sessionId: 's1', coordinates: true });
  assert.equal(f.service.status().grant.fullScreen, false);
  await assert.rejects(() => f.service.observe('s1', { mode: 'screen', window: 'screen' }), /未开启全屏/);
  assert.equal(f.screenFullCalls.length, 0);
});

test('fullScreen 授权：全屏观察用虚拟桌面范围，坐标动作带 fullScreen 标记到原生层', async (t) => {
  const f = fixture(t);
  const st = await f.service.grant({ sessionId: 's1', coordinates: true, fullScreen: true, trust: true });
  assert.equal(st.grant.fullScreen, true);
  const seen = await f.service.observe('s1', { mode: 'screen', window: 'screen' });
  assert.equal(seen.mode, 'screen');
  assert.equal(seen.window.fullScreen, true);
  assert.equal(seen.fullScreen, true);
  assert.equal(seen.width, 200); assert.equal(seen.height, 100);
  assert.equal(seen.bounds.width, 200);
  assert.equal(seen.image.url ? true : false, true);
  assert.equal(f.screenFullCalls.length, 1);
  const out = await approveStep(f.service.act('s1', { action: 'click', observationId: seen.observationId, x: 10, y: 20 }));
  assert.equal(out.ok, true);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].fullScreen, true);
  assert.equal(f.calls[0].x, 10);
  assert.equal(f.calls[0].bounds.width, 200);
  assert.equal(f.pushes.length, 1, '全屏操作必须确认');
});

test('全屏观察不支持控件树动作（必须用坐标）', async (t) => {
  const f = fixture(t);
  await f.service.grant({ sessionId: 's1', coordinates: true, fullScreen: true, trust: true });
  const seen = await f.service.observe('s1', { mode: 'screen', window: 'screen' });
  await assert.rejects(() => f.service.act('s1', { action: 'click', observationId: seen.observationId, elementId: '1' }), /全屏观察只支持坐标动作/);
  // tree 模式观察全屏也不允许
  await assert.rejects(() => f.service.observe('s1', { mode: 'tree', window: 'screen' }), /全屏观察只支持 mode:"screen"/);
  assert.equal(f.calls.length, 0);
});

test('全屏连续流：observe 复用最新帧（source:"live"），并启动 fullScreen 采集', async (t) => {
  const frameDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-full-frame-'));
  const framePath = path.join(frameDir, 'latest.png');
  fs.writeFileSync(framePath, Buffer.concat([PNG_HEAD, Buffer.alloc(8)]));
  t.after(() => { try { fs.rmSync(frameDir, { recursive: true, force: true }); } catch {} });
  const ensured = [];
  const live = {
    ensure: (target) => { ensured.push(target); return { ok: true }; },
    latestFor: (target) => (target.fullScreen === true ? { file: framePath, meta: { width: 200, height: 100, bounds: { x: 0, y: 0, width: 200, height: 100 } } } : null),
    snapshot: () => ({ ok: true, fullScreen: true }),
    stop: () => {},
  };
  const f = fixture(t, live);
  await f.service.grant({ sessionId: 's1', coordinates: true, fullScreen: true });
  const seen = await f.service.observe('s1', { mode: 'screen', window: 'screen' });
  assert.equal(f.screenFullCalls.length, 0, '有全屏最新帧时不应再按需截图');
  assert.equal(seen.source, 'live');
  assert.equal(seen.width, 200);
  assert.equal(ensured.length, 1);
  assert.equal(ensured[0].fullScreen, true);
  assert.equal(f.service.liveSnapshot().fullScreen, true);
});

test('live 模块支持全屏采集：-FullScreen 参数、meta handle=screen、无前台要求', async (t) => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-full-mod-'));
  t.after(() => { try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {} });
  const spawned = []; let kills = 0;
  const spawn = (cmd, args) => { spawned.push({ cmd, args }); return { on() {}, kill() { kills++; } }; };
  let nowVal = 100000;
  const live = createLiveStream({ enabled: true, spawn, now: () => nowVal, tmpRoot, log: () => {} });
  assert.equal(live.ensure({ fullScreen: true }).ok, true);
  assert.equal(spawned.length, 1);
  assert.ok(spawned[0].args.includes('-FullScreen'));
  assert.ok(!spawned[0].args.includes('-Handle'));
  const dir = spawned[0].args[spawned[0].args.indexOf('-OutDir') + 1];
  fs.writeFileSync(path.join(dir, 'latest.png'), PNG_HEAD);
  fs.writeFileSync(path.join(dir, 'latest.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ at: 99000, handle: 'screen', pid: 0, foreground: false, fullScreen: true, width: 200, height: 100, bounds: { x: 0, y: 0, width: 200, height: 100 }, title: 'Full screen (virtual desktop)' }));
  assert.ok(live.latestFor({ fullScreen: true })?.file.endsWith('latest.png'));
  assert.equal(live.latestFor({ handle: '1234' }), null, '窗口 target 不能复用全屏帧');
  const snap = live.snapshot();
  assert.equal(snap.ok, true); assert.equal(snap.fullScreen, true);
  assert.ok(snap.image.startsWith('data:image/jpeg;base64,'));
  // 同一个全屏目标复用助手，不重复 spawn
  assert.equal(live.ensure({ fullScreen: true }).ok, true);
  assert.equal(spawned.length, 1);
  live.stop();
  assert.equal(kills, 1);
});

test('接线契约：工具描述/面板/native 全屏入口齐全', () => {
  const tools = fs.readFileSync(new URL('../../engine/computer-use/tools.mjs', import.meta.url), 'utf8');
  assert.ok(tools.includes('允许全屏坐标（Drive 模式）') && tools.includes('window:"screen"'));
  const panel = fs.readFileSync(new URL('../../frontend/src/components/panels/ComputerUsePanel.tsx', import.meta.url), 'utf8');
  for (const w of ['允许全屏坐标', 'fullScreen', 'Drive 模式']) assert.ok(panel.includes(w), w);
  const ps = fs.readFileSync(new URL('../../engine/computer-use/windows-uia.ps1', import.meta.url), 'utf8');
  for (const w of ["mode -eq 'screen-full'", 'Assert-PointSafe', 'Assert-ForegroundSafe', '$request.fullScreen -eq $true']) assert.ok(ps.includes(w), w);
  const win = fs.readFileSync(new URL('../../engine/computer-use/windows.mjs', import.meta.url), 'utf8');
  assert.ok(win.includes('screenFull') && win.includes("mode:'screen-full'"));
  const ctrl = fs.readFileSync(new URL('../../engine/computer-use/controller.mjs', import.meta.url), 'utf8');
  for (const w of ['FULLSCREEN_DENIED', 'fullScreen:active.fullScreen===true', 'adapter.screenFull']) assert.ok(ctrl.includes(w), w);
  const helper = fs.readFileSync(new URL('../../engine/computer-use/live-capture.ps1', import.meta.url), 'utf8');
  assert.ok(helper.includes('[switch]$FullScreen') && helper.includes("'screen'"));
  assert.equal([...helper].filter((ch) => ch.charCodeAt(0) > 127).length, 0, 'live-capture.ps1 必须 ASCII-only');
});
