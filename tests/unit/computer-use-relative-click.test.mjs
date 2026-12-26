import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createComputerUse } from '../../engine/computer-use/controller.mjs';
import { validateCoordinateAction, describeCoordinate, auditFields } from '../../engine/computer-use/coordinates.mjs';
import { COMPUTER_TOOL_SCHEMA } from '../../engine/computer-use/tools.mjs';
import { CUA_RUN_CODE_SCHEMA } from '../../engine/computer-use/cua-code.mjs';
import registry from '../../engine/tools/confirm-registry.mjs';
import { approveStep } from '../helpers/approve-computer-step.mjs';

// 2026-12-25：Phase 3 —— 相对坐标（0–999）、右键/中键/双击/按住，审批超时可配。
const bounds = { x: 100, y: 50, width: 800, height: 600 };

test('相对坐标：0–999 按观察窗口尺寸换算；默认像素坐标行为不变', () => {
  assert.deepEqual(validateCoordinateAction({ action: 'click', x: 500, y: 500, relative: true }, bounds), { action: 'click', x: 400, y: 300, relative: true });
  assert.deepEqual(validateCoordinateAction({ action: 'click', x: 999, y: 999, relative: true }, bounds), { action: 'click', x: 799, y: 599, relative: true });
  assert.deepEqual(validateCoordinateAction({ action: 'click', x: 10, y: 20 }, bounds), { action: 'click', x: 10, y: 20 });
  assert.deepEqual(validateCoordinateAction({ action: 'move', x: 250, y: 500, relative: true }, bounds), { action: 'move', x: 200, y: 300, relative: true });
  assert.deepEqual(validateCoordinateAction({ action: 'drag', x: 0, y: 0, x2: 999, y2: 999, relative: true }, bounds), { action: 'drag', x1: 0, y1: 0, x2: 799, y2: 599, relative: true });
  assert.throws(() => validateCoordinateAction({ action: 'click', x: 1000, y: 0, relative: true }, bounds), /0–999/);
  assert.throws(() => validateCoordinateAction({ action: 'click', x: -1, y: 0, relative: true }, bounds), /0–999/);
  assert.throws(() => validateCoordinateAction({ action: 'click', x: 1.5, y: 0, relative: true }, bounds), /0–999/);
  const d = describeCoordinate({ action: 'click', x: 400, y: 300, relative: true });
  assert.match(d, /相对坐标 0–999/);
  assert.deepEqual(auditFields({ action: 'click', x: 400, y: 300, relative: true }), { relative: true, x: 400, y: 300 });
});

test('click：button / double / holdMs 校验与转发字段；默认仍只有 action/x/y', () => {
  assert.deepEqual(validateCoordinateAction({ action: 'click', x: 10, y: 20, button: 'right', double: true, holdMs: 800 }, bounds), { action: 'click', x: 10, y: 20, button: 'right', double: true, holdMs: 800 });
  assert.deepEqual(validateCoordinateAction({ action: 'click', x: 10, y: 20, button: 'middle' }, bounds), { action: 'click', x: 10, y: 20, button: 'middle' });
  assert.deepEqual(validateCoordinateAction({ action: 'click', x: 10, y: 20, holdMs: 0 }, bounds), { action: 'click', x: 10, y: 20 });
  assert.throws(() => validateCoordinateAction({ action: 'click', x: 10, y: 20, button: 'back' }, bounds), /left \/ right \/ middle/);
  assert.throws(() => validateCoordinateAction({ action: 'click', x: 10, y: 20, double: 'yes' }, bounds), /布尔/);
  assert.throws(() => validateCoordinateAction({ action: 'click', x: 10, y: 20, holdMs: 5001 }, bounds), /0–5000/);
  assert.match(describeCoordinate({ action: 'click', x: 10, y: 20, button: 'right', holdMs: 300 }), /右键点击.*按住 300ms/);
  assert.match(describeCoordinate({ action: 'click', x: 10, y: 20, double: true }), /双击/);
});

test('controller：relative + 右键双击按住 原样经 adapter.act 与审计；审批超时可配', async t => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'cua-rel-'));
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
  const calls = [], pushes = [];
  const winA = { handle: '100', pid: 10, started: 'start', title: 'Canvas', process: 'paint', foreground: true };
  const adapter = {
    supported: true,
    windows: async () => [winA],
    foreground: async () => winA,
    observe: async w => ({ window: w, elements: [] }),
    screen: async (_w, { outPath }) => { fs.writeFileSync(outPath, png); return { width: 800, height: 600, bounds: { x: 0, y: 0, width: 800, height: 600 } }; },
    act: async args => { calls.push(args); return { ok: true }; },
  };
  const service = createComputerUse({ adapter, registry, now: () => 1000, wsRoot: ws, sessionExists: s => s === 's1' || s === 's2', push: (sid, type, data) => pushes.push({ sid, type, data }), log: () => {}, approvalTimeoutMs: 5000 });
  t.after(() => { try { service.stop(); } catch {} try { registry.cancelAll('s1'); registry.cancelAll('s2'); } catch {} });
  await service.grant({ sessionId: 's1', coordinates: true, trust: true, fullScreen: false });
  const obs = await service.observe('s1', { mode: 'screen', window: 'w1' }).catch(async () => service.observe('s1', { mode: 'screen', window: winA.title }));
  assert.equal(obs.width, 800);
  const r = await approveStep(service.act('s1', { action: 'click', observationId: obs.observationId, x: 500, y: 500, relative: true, button: 'right', double: true, holdMs: 700 }));
  assert.equal(r.ok, true);
  const call = calls.at(-1);
  assert.equal(call.x, 400); assert.equal(call.y, 300);
  assert.equal(call.relative, true); assert.equal(call.button, 'right'); assert.equal(call.double, true); assert.equal(call.holdMs, 700);

  // 未授权时的授权卡超时来自 approvalTimeoutMs（上限/下限 clamp 到 5s–600s）
  const f = createComputerUse({ adapter, registry, now: () => 2000, wsRoot: ws, sessionExists: s => s === 's1', push: (sid, type, data) => pushes.push({ sid, type, data }), log: () => {}, approvalTimeoutMs: 5000 });
  const pending = f.observe('s1').catch(e => e);
  await new Promise(r => setImmediate(r));
  const card = pushes.filter(x => x.type === 'confirm' && x.data?.toolName === 'computer-grant').at(-1);
  assert.equal(card.data.expiresAt, 2000 + 5000);
  f.stop(); await pending;
});

test('工具/描述/schema 暴露 relative、button、double、holdMs；Windows 原生脚本支持 ClickAtEx', () => {
  const props = COMPUTER_TOOL_SCHEMA.function.parameters.properties;
  assert.ok(props.relative && props.button && props.double && props.holdMs);
  assert.deepEqual(props.button.enum, ['left', 'right', 'middle']);
  assert.match(COMPUTER_TOOL_SCHEMA.function.description, /relative:true/);
  assert.match(CUA_RUN_CODE_SCHEMA.function.description, /button:"left"\|"right"\|"middle"/);
  assert.match(CUA_RUN_CODE_SCHEMA.function.description, /relative:true/);
  const ps = fs.readFileSync(new URL('../../engine/computer-use/windows-uia.ps1', import.meta.url), 'utf8');
  assert.ok(ps.includes('ClickAtEx'));
  assert.ok(ps.includes('MOUSEEVENTF_RIGHTDOWN') && ps.includes('MOUSEEVENTF_MIDDLEDOWN'));
  assert.ok(ps.includes('$request.holdMs'));
});
