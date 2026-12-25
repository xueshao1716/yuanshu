import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createComputerUse } from '../../engine/computer-use/controller.mjs';
import registry from '../../engine/tools/confirm-registry.mjs';

// 2026-12-25：Phase 2（opt-in）——应用级持久授权：同一进程批准一次，后续新会话不再逐应用弹卡。
const tick = () => new Promise(r => setImmediate(r));
function fixture(t, { appApproval = true, wsRoot } = {}) {
  const ws = wsRoot || fs.mkdtempSync(path.join(os.tmpdir(), 'cua-app-'));
  let now = 1000;
  const pushes = [];
  const winA = { handle: '100', pid: 10, title: 'Canvas', process: 'paint', foreground: true };
  const winB = { handle: '200', pid: 20, title: 'Other', process: 'notepad' };
  const adapter = { supported: true, windows: async () => [winA, winB], foreground: async () => winA, observe: async w => ({ window: w, elements: [] }), act: async () => ({ ok: true }) };
  const service = createComputerUse({ adapter, registry, now: () => now, wsRoot: ws, appApproval, sessionExists: s => ['app-s1', 'app-s2'].includes(s), push: (sid, type, data) => pushes.push({ sid, type, data }), log: () => {} });
  t.after(() => { try { service.stop(); } catch {} for (const s of ['app-s1', 'app-s2']) { try { registry.cancelAll(s); } catch {} } });
  return { service, pushes, ws, winA, winB };
}

test('应用级持久授权（opt-in）：新应用弹 computer-app 卡，批准后持久记住；新会话不再弹', async t => {
  const f = fixture(t);
  await f.service.grant({ sessionId: 'app-s1', coordinates: true, trust: false });
  const p = f.service.observe('app-s1', { window: 'Canvas' });
  await tick(); await tick();
  const pending = registry.list().find(x => x.sessionId === 'app-s1' && x.toolName === 'computer-app');
  assert.ok(pending, '首次 observe 新应用应弹 computer-app 卡');
  assert.ok(f.pushes.some(x => x.type === 'confirm' && x.data.toolName === 'computer-app' && x.data.sessionId === 'app-s1'));
  registry.settle('app-s1', pending.id, true);
  const obs = await p;
  assert.equal(obs.window.process, 'paint');
  assert.ok(f.service.apps().some(a => a.process === 'paint'));
  const saved = JSON.parse(fs.readFileSync(path.join(f.ws, '记忆', '运行时', '电脑应用授权.json'), 'utf8'));
  assert.ok(saved.apps.paint, '批准后应落到本机应用授权文件');

  // 新服务/新会话（模拟重启后）同一个应用不再要求应用卡，只需会话级桌面授权
  const f2 = fixture(t, { wsRoot: f.ws });
  await f2.service.grant({ sessionId: 'app-s2', coordinates: true });
  const p2 = f2.service.observe('app-s2', { window: 'Canvas' });
  let notifiedApp = false;
  for (let i = 0; i < 4; i++) { await tick(); if (registry.list().some(x => x.sessionId === 'app-s2' && x.toolName === 'computer-app')) notifiedApp = true; }
  assert.equal(notifiedApp, false, '已持久授权的应用不应再弹应用卡');
  const obs2 = await p2;
  assert.equal(obs2.window.process, 'paint');

  // 撤销后再次观察会重新弹卡
  const rv = f2.service.revokeApp('paint');
  assert.equal(rv.revoked, true);
  assert.ok(!f2.service.apps().some(a => a.process === 'paint'));
});

test('应用级持久授权默认关闭：旧的全桌面会话授权行为不变（不弹 computer-app 卡）', async t => {
  const f = fixture(t, { appApproval: false });
  await f.service.grant({ sessionId: 'app-s1', coordinates: true });
  const obs = await f.service.observe('app-s1', { window: 'Canvas' });
  assert.equal(obs.window.process, 'paint');
  assert.ok(!f.pushes.some(x => x.type === 'confirm' && x.data?.toolName === 'computer-app'));
  assert.deepEqual(f.service.apps(), []);
});
