import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createOverlay, OVERLAY_SCRIPT } from '../../engine/computer-use/overlay.mjs';
import { createComputerUse } from '../../engine/computer-use/controller.mjs';
import registry from '../../engine/tools/confirm-registry.mjs';
import { approveStep } from '../helpers/approve-computer-step.mjs';
import { parseCuaSteps } from '../../frontend/src/lib/cua-steps.mjs';

// 2026-12-25：Phase 4 —— 原生窗口高亮/虚拟指针覆盖层 + 对话内可折叠操作行。
test('overlay：Windows 下异步拉起点击穿透 PowerShell/WinForms 覆盖层，传 bounds/points/duration；非 Windows 静默跳过', () => {
  const calls = [];
  let ended = '', unrefd = false;
  const fakeSpawn = (cmd, args, opts) => { calls.push({ cmd, args, opts }); return { on: () => {}, stdin: { on: () => {}, end: (s) => { ended = s } }, unref: () => { unrefd = true } }; };
  const show = createOverlay({ enabled: true, platform: 'win32', spawnImpl: fakeSpawn });
  const ok = show({ bounds: { x: 300, y: 200, width: 320, height: 200 }, points: [[380.4, 260.6]], action: 'click', mode: 'screen', title: '测试', durationMs: 50 });
  assert.equal(ok, true);
  assert.equal(calls.length, 1);
  assert.ok(calls[0].args.includes('-Sta'));
  assert.ok(calls[0].args.includes(OVERLAY_SCRIPT));
  assert.equal(calls[0].opts.detached, true);
  const body = JSON.parse(ended);
  assert.deepEqual(body.bounds, { x: 300, y: 200, width: 320, height: 200 });
  assert.deepEqual(body.points, [[380, 261]]);
  assert.equal(body.durationMs, 300, '最短 300ms');
  assert.equal(unrefd, true);
  const off = createOverlay({ enabled: false, platform: 'win32', spawnImpl: fakeSpawn });
  assert.equal(off({ bounds: { x: 0, y: 0, width: 10, height: 10 } }), false);
  const osx = createOverlay({ enabled: true, platform: 'darwin', spawnImpl: fakeSpawn });
  assert.equal(osx({ bounds: { x: 0, y: 0, width: 10, height: 10 } }), false);
  assert.equal(show({ bounds: { x: 0, y: 0, width: 0, height: 10 } }), false);
  const ps = fs.readFileSync(OVERLAY_SCRIPT, 'utf8');
  assert.ok(ps.includes('ShowWithoutActivation') && ps.includes('0x20') && ps.includes('0x08000000'));
  assert.ok(ps.includes('DrawEllipse') && ps.includes('FromArgb(245, 47, 128, 255)'));
});

test('controller：observe/click 触发 overlay（窗口 bounds + 屏幕坐标指针；relative 已换算）', async t => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'cua-ov-'));
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
  const overlays = [];
  const winA = { handle: '100', pid: 10, started: 'start', title: 'Canvas', process: 'paint', foreground: true, bounds: { x: 100, y: 50, width: 800, height: 600 } };
  const adapter = {
    supported: true, windows: async () => [winA], foreground: async () => winA,
    observe: async w => ({ window: w, elements: [] }),
    screen: async (_w, { outPath }) => { fs.writeFileSync(outPath, png); return { width: 800, height: 600, bounds: { x: 100, y: 50, width: 800, height: 600 } }; },
    act: async () => ({ ok: true }),
  };
  const service = createComputerUse({ adapter, registry, now: () => 1000, wsRoot: ws, sessionExists: s => s === 'ov1', push: () => {}, log: () => {}, overlay: p => overlays.push(p) });
  t.after(() => { try { service.stop(); } catch {} try { registry.cancelAll('ov1'); } catch {} });
  await service.grant({ sessionId: 'ov1', coordinates: true, trust: true });
  const tree = await service.observe('ov1', { window: 'Canvas' });
  const treeOv = overlays.at(-1);
  assert.equal(treeOv.mode, 'tree'); assert.equal(treeOv.action, 'observe');
  assert.deepEqual(treeOv.bounds, { x: 100, y: 50, width: 800, height: 600 });
  const obs = await service.observe('ov1', { mode: 'screen', window: 'Canvas' });
  assert.equal(obs.width, 800);
  assert.equal(overlays.at(-1).mode, 'screen');
  await approveStep(service.act('ov1', { action: 'click', observationId: obs.observationId, x: 500, y: 500, relative: true, button: 'right', double: true, holdMs: 700 }), 'ov1');
  const clickOv = overlays.at(-1);
  assert.equal(clickOv.action, 'click');
  assert.equal(clickOv.mode, 'screen');
  assert.deepEqual(clickOv.points, [[500, 350]], '截图相对(400,300) + 窗口原点(100,50) = 屏幕 (500,350)');
});

test('cua_run_code 操作行解析：识别步骤标签/右键双击相对坐标/拖动，保留程序输出；Message 渲染可折叠行', () => {
  const output = [
    '── 程序输出 ──', '[inspect] wins 2', '── 操作步骤 ──', '1. windows', '2. observe {"mode":"screen","window":"w1"}', '3. click {"observationId":"o","x":500,"y":500,"relative":true,"button":"right","double":true,"holdMs":700}', '4. drag {"x1":0,"y1":0,"x2":999,"y2":999,"relative":true}', '5. type {"text":"[4 字]"}', '── 返回值 ──', '803',
  ].join('\n');
  const r = parseCuaSteps(output);
  assert.equal(r.steps.length, 5);
  assert.equal(r.steps[0].label, '列出窗口');
  assert.equal(r.steps[1].label, '截图观察'); assert.match(r.steps[1].detail, /w1/);
  assert.equal(r.steps[2].label, '右键双击'); assert.match(r.steps[2].detail, /相对 \(500, 500\) 按住 700ms/);
  assert.equal(r.steps[3].label, '拖动'); assert.match(r.steps[3].detail, /相对 \(0, 0\) → \(999, 999\)/);
  assert.equal(r.steps[4].label, '输入文本'); assert.match(r.steps[4].detail, /4/);
  assert.match(r.rest, /── 返回值 ──/); assert.match(r.rest, /803/); assert.match(r.rest, /wins 2/);
  assert.deepEqual(parseCuaSteps('plain text'), { steps: [], rest: 'plain text' });
  const ui = fs.readFileSync(new URL('../../frontend/src/components/chat/Message.tsx', import.meta.url), 'utf8');
  for (const s of ['parseCuaSteps', '操作步骤（', 'cuaSteps.steps.map', '程序输出 / 返回值']) assert.ok(ui.includes(s), `Message 缺 ${s}`);
});
