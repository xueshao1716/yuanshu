import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createComputerUse } from '../../engine/computer-use/controller.mjs';
import registry from '../../engine/tools/confirm-registry.mjs';
import { approveStep } from '../helpers/approve-computer-step.mjs';

// 2026-12-16：dry-run（试运行只预览不执行）与「连按两次 Esc」急停。

const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const tick = () => new Promise((resolve) => setImmediate(resolve));

function fixture(t, { escStop = false } = {}) {
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-cu-dry-'));
  let now = 1000;
  const calls = [], pushes = [], observed = [], screenCalls = [], markCalls = [];
  const winA = { handle: '100', pid: 10, started: 'start', title: 'Canvas', process: 'paint', foreground: true };
  const adapter = {
    supported: true,
    windows: async () => [winA],
    foreground: async () => winA,
    observe: async (w) => { observed.push(w); return { window: w, elements: [{ id: '1.2', name: 'Body', type: 'Edit', value: 'before', actions: ['type', 'click', 'scroll'] }] }; },
    screen: async (w, opts) => {
      screenCalls.push(w);
      fs.writeFileSync(opts.outPath, Buffer.concat([PNG_HEAD, Buffer.alloc(16)]));
      return { width: 100, height: 50, bounds: { x: 0, y: 0, width: 100, height: 50 } };
    },
    mark: async (source, points, opts) => { markCalls.push({ source, points }); fs.writeFileSync(opts.outPath, fs.readFileSync(source)); return { ok: true }; },
    act: async (args) => { calls.push(args); return { ok: true, executed: args }; },
  };
  const service = createComputerUse({ adapter, registry, now: () => now, sessionExists: (s) => s === 's1', wsRoot,
    push: (sid, type, data) => pushes.push({ sid, type, data }), log: () => {}, escStop });
  t.after(() => { try { service.stop(); } catch {} try { registry.cancelAll('s1'); } catch {} try { fs.rmSync(wsRoot, { recursive: true, force: true }); } catch {} });
  return { service, calls, pushes, observed, screenCalls, markCalls };
}

test('dry-run 授权：coordinates 点击只返回预览，不触达原生层、不弹确认', async (t) => {
  const f = fixture(t);
  const st = await f.service.grant({ sessionId: 's1', coordinates: true, dryRun: true });
  assert.equal(st.grant.dryRun, true, 'status 要带 dryRun');
  const seen = await f.service.observe('s1', { mode: 'screen' });
  assert.equal(seen.mode, 'screen');
  const out = await f.service.act('s1', { action: 'click', observationId: seen.observationId, x: 12, y: 8 });
  assert.equal(out.dryRun, true);
  assert.equal(out.executed, false);
  assert.equal(out.action, 'click');
  assert.equal(out.x, 12); assert.equal(out.y, 8);
  assert.match(out.notice, /试运行/);
  // 2026-12-16：dry-run 标注预览图——在截图副本上按坐标画十字，不触达真实输入
  assert.equal(f.markCalls.length, 1, '应生成带标记的预览图');
  assert.deepEqual(f.markCalls[0].points, [{ x: 12, y: 8 }]);
  assert.ok(out.media?.url, '预览图应作为 media 展示给对话');
  assert.ok(out.preview?.file, '预览图文件路径应存在');
  assert.equal(Object.getOwnPropertyDescriptor(out, 'screenshotPath')?.enumerable, false);
  assert.equal(f.calls.length, 0, 'dry-run 不得调用 adapter.act');
  assert.equal(f.pushes.length, 0, 'dry-run 不弹确认卡');
});

test('dry-run 树模式：click/type/scroll 都只预览；observation 不消耗，可连续预览', async (t) => {
  const f = fixture(t);
  await f.service.grant({ sessionId: 's1', dryRun: true });
  const seen = await f.service.observe('s1');
  const n = f.observed.length;
  const click = await f.service.act('s1', { action: 'click', observationId: seen.observationId, elementId: '1.2' });
  const type = await f.service.act('s1', { action: 'type', observationId: seen.observationId, elementId: '1.2', text: 'hello' });
  const scroll = await f.service.act('s1', { action: 'scroll', observationId: seen.observationId, elementId: '1.2', direction: 'down' });
  assert.equal(click.dryRun, true); assert.equal(click.element.id, '1.2');
  assert.equal(type.dryRun, true); assert.equal(type.text, 'hello');
  assert.equal(scroll.dryRun, true); assert.equal(scroll.direction, 'down');
  assert.equal(f.calls.length, 0);
  assert.equal(f.observed.length, n, 'dry-run 不应再读取一次控件树');
  assert.equal(f.pushes.length, 0);
});

test('dry-run 仍做校验：越界坐标、未知控件和密码控件拒绝', async (t) => {
  const f = fixture(t);
  await f.service.grant({ sessionId: 's1', coordinates: true, dryRun: true });
  const seen = await f.service.observe('s1', { mode: 'screen' });
  await assert.rejects(() => f.service.act('s1', { action: 'click', observationId: seen.observationId, x: 999, y: 0 }), /坐标|0≤x/);
  const tree = await f.service.observe('s1');
  await assert.rejects(() => f.service.act('s1', { action: 'click', observationId: tree.observationId, elementId: 'nope' }), /不支持/);
  assert.equal(f.calls.length, 0);
});

test('非 dry-run 授权照常执行（单步确认）——dry-run 不是默认', async (t) => {
  const f = fixture(t);
  const st = await f.service.grant({ sessionId: 's1', coordinates: true, trust: true });
  assert.equal(st.grant.dryRun, false);
  const seen = await f.service.observe('s1', { mode: 'screen' });
  const out = await approveStep(f.service.act('s1', { action: 'click', observationId: seen.observationId, x: 5, y: 5 }));
  assert.equal(out.ok, true);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].x, 5);
});

test('连按两次 Esc：触发即撤销授权、停止监听、清空观察', async (t) => {
  let trigger = null, watcherStopped = 0;
  const f = fixture(t, { escStop: (onStop) => { trigger = onStop; return { stop() { watcherStopped++; } }; } });
  await f.service.grant({ sessionId: 's1' });
  assert.equal(typeof trigger, 'function', '授权后应启动 Esc 监听');
  const seen = await f.service.observe('s1');
  assert.ok(seen.observationId);
  trigger();
  await tick();
  assert.equal(f.service.status().enabled, false, 'Esc 急停后授权应失效');
  assert.equal(f.service.status().grant, null);
  assert.ok(watcherStopped >= 1, '急停后监听应被停掉');
  assert.equal(f.calls.length, 0);
});

test('主动 stop 也会停掉 Esc 监听（不残留进程）', async (t) => {
  let watcherStopped = 0;
  const f = fixture(t, { escStop: () => ({ stop() { watcherStopped++; } }) });
  await f.service.grant({ sessionId: 's1' });
  f.service.stop();
  assert.equal(watcherStopped, 1);
});

test('接线契约：服务端启用 Esc 监听；面板有 dry-run 选项和 Esc 文案；ps1 为 ASCII-only', () => {
  const server = fs.readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8');
  assert.match(server, /createComputerUse\(\{[\s\S]*?escStop:\s*process\.platform === 'win32'/);
  const panel = fs.readFileSync(new URL('../../frontend/src/components/panels/ComputerUsePanel.tsx', import.meta.url), 'utf8');
  for (const word of ['只预览不执行', 'dryRun', '连按两次 Esc', 'dry-run']) assert.ok(panel.includes(word), word);
  const tools = fs.readFileSync(new URL('../../engine/computer-use/tools.mjs', import.meta.url), 'utf8');
  assert.ok(tools.includes('只预览不执行（dry-run）') && tools.includes('连按两次 Esc'));
  const ps1 = fs.readFileSync(new URL('../../engine/computer-use/esc-watch.ps1', import.meta.url), 'utf8');
  assert.ok(ps1.includes('GetAsyncKeyState') && ps1.includes('StopFile'));
  assert.equal([...ps1].filter((ch) => ch.charCodeAt(0) > 127).length, 0, 'esc-watch.ps1 必须 ASCII-only');
  const controller = fs.readFileSync(new URL('../../engine/computer-use/controller.mjs', import.meta.url), 'utf8');
  assert.ok(controller.includes('esc-watch.ps1') && controller.includes('emergency-stop'));
});
