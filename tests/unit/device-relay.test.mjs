import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDeviceRelayStore, createHostRelayRunner } from '../../engine/device-relay.mjs';
import { createPairing, claimPairing, approvePairing, listDevices, getDeviceRecord, setDeviceCapabilities, verifyDeviceToken, revokeDevice, DEFAULT_DEVICE_CAPABILITIES } from '../../engine/pairing.mjs';

// 2.249.0 多端接力：授权设备能力、手机发起/电脑执行/手机控制、离线待确认、回执才算停止、
// 重连不重复启动、撤权后不能派发。

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-relay-'));
  t.after(() => { try { fs.rmSync(root, { recursive: true, force: true }); } catch {} });
  return root;
}
const PHONE_CAPS = ['view', 'initiate', 'control', 'preview'];
function devices(entries) {
  const map = new Map(entries.map(d => [d.id, d]));
  return { map, getter: id => map.get(id) || null };
}
function fakeManager() {
  const runs = new Map(); let createCount = 0;
  return {
    runs, get createCount() { return createCount; },
    create(body) { createCount++; const run = { id: `run${createCount}`, ...body, status: 'running', phase: 'thinking', step: '', resultPreview: '' }; runs.set(run.id, run); return run; },
    get(id) { return runs.get(id) || null; },
    stop(id) { const r = runs.get(id); if (r && !['completed', 'failed', 'stopped', 'interrupted'].includes(r.status)) r.status = 'stopped'; return r; },
  };
}

test('设备能力清单：默认不含接收执行；主机可改；撤权后设备与记录消失', (t) => {
  const root = fixture(t);
  assert.deepEqual([...DEFAULT_DEVICE_CAPABILITIES], ['view', 'initiate', 'control', 'preview']);
  createPairing();
  const p = createPairing(); // 上一步只是确保 sweep 可用
  const claimed = claimPairing(p.code, { deviceName: '测试手机' });
  assert.equal(claimed.ok, true);
  const approved = approvePairing(root, p.code, { ua: 'relay-test' });
  assert.equal(approved.ok, true);
  const dev = getDeviceRecord(root, approved.deviceId);
  assert.ok(dev);
  assert.deepEqual(dev.capabilities, ['view', 'initiate', 'control', 'preview']);
  assert.equal(dev.capabilities.includes('receive'), false);
  // 设为接收执行端（非法能力名被丢弃，顺序按标准清单）
  const set = setDeviceCapabilities(root, approved.deviceId, ['receive', 'view', 'bogus', 'control']);
  assert.equal(set.ok, true);
  assert.deepEqual(set.device.capabilities, ['view', 'receive', 'control']);
  assert.deepEqual(listDevices(root).find(x => x.id === approved.deviceId).capabilities, ['view', 'receive', 'control']);
  assert.deepEqual(verifyDeviceToken(root, approved.token).capabilities, ['view', 'receive', 'control']);
  // 撤权后令牌失效、记录查不到；旧设备能力不可再改
  const revoked = revokeDevice(root, approved.deviceId);
  assert.equal(revoked.ok, true);
  assert.equal(verifyDeviceToken(root, approved.token), null);
  assert.equal(getDeviceRecord(root, approved.deviceId), null);
  assert.equal(setDeviceCapabilities(root, approved.deviceId, ['view']).ok, false);
});

test('发起/幂等/能力检查：同 clientRequestId 不重复建档；没 initiate 不能派发；没 receive 不能当执行端；撤权后拒绝', (t) => {
  const root = fixture(t);
  const ds = devices([
    { id: 'phoneA', name: '我的手机', capabilities: [...PHONE_CAPS], lastSeenAt: null },
    { id: 'phoneB', name: '只读手机', capabilities: ['view'], lastSeenAt: null },
  ]);
  const store = createDeviceRelayStore({ wsRoot: root, deviceGetter: ds.getter });
  const a = { kind: 'device', id: 'phoneA', name: '我的手机' };
  const j1 = store.createJob(a, { title: '剪 30 秒预告', prompt: '把昨天的素材剪成 30 秒预告', clientRequestId: 'req-1' });
  assert.equal(j1.status, 'queued');
  const j1b = store.createJob(a, { title: '剪 30 秒预告', prompt: '把昨天的素材剪成 30 秒预告', clientRequestId: 'req-1' });
  assert.equal(j1b.id, j1.id, '重连/重试幂等');
  assert.equal(store.listJobs(a).length, 1);
  const j2 = store.createJob(a, { title: '第二件事', prompt: '生成周报', clientRequestId: 'req-2' });
  assert.notEqual(j2.id, j1.id);
  assert.equal(store.listJobs(a).length, 2);
  // 无 initiate 不能发起
  assert.throws(() => store.createJob({ kind: 'device', id: 'phoneB', name: '只读手机' }, { prompt: 'x' }), err => err.status === 403);
  // 无 receive 不能作为执行端
  assert.throws(() => store.createJob(a, { prompt: 'x', executor: 'phoneA' }), err => err.status === 403);
  ds.map.get('phoneA').capabilities.push('receive');
  const j3 = store.createJob(a, { title: '远端执行', prompt: '在这台设备上执行', executor: 'phoneA', clientRequestId: 'req-3' });
  assert.equal(j3.executor, 'phoneA');
  // 撤权：再派发/控制直接 403
  ds.map.delete('phoneA');
  assert.throws(() => store.createJob(a, { prompt: '撤权后不能再派发' }), err => err.status === 403);
  assert.throws(() => store.requestControl(a, j1.id, 'stop'), err => err.status === 403);
});

test('host 执行：手机发起 → 电脑建会话/run → 进度与预览同步 → 完成；重复 tick/重连不重复启动', async (t) => {
  const root = fixture(t);
  const ds = devices([{ id: 'phoneA', name: '我的手机', capabilities: [...PHONE_CAPS], lastSeenAt: null }]);
  const store = createDeviceRelayStore({ wsRoot: root, deviceGetter: ds.getter });
  const manager = fakeManager();
  let sessionCount = 0;
  const runner = createHostRelayRunner({ store, manager, createSession: async () => `sess-${++sessionCount}`, getModel: () => ({ provider: 'p', id: 'm' }) });
  const a = { kind: 'device', id: 'phoneA', name: '我的手机' };
  const job = store.createJob(a, { title: '剪 30 秒预告', prompt: '把昨天的素材剪成 30 秒预告', clientRequestId: 'run-1' });

  await runner.tick();
  let cur = store.getJob(a, job.id);
  assert.equal(cur.status, 'running');
  assert.equal(cur.runId, 'run1');
  assert.equal(cur.sessionId, 'sess-1');
  assert.ok(cur.startReceipt?.at);
  assert.equal(manager.createCount, 1);
  assert.equal(sessionCount, 1);
  assert.match(manager.runs.get('run1').message, /多端接力任务/);

  // 重连/重复 tick：只同步，不再建 run/会话
  await runner.tick();
  await runner.tick();
  cur = store.getJob(a, job.id);
  assert.equal(manager.createCount, 1);
  assert.equal(sessionCount, 1);
  assert.equal(cur.runId, 'run1');

  // 模型流式输出（delta 事件）累积成预览；重连读取游标不重复拼接
  const deltaEvents = [{ seq: 1, type: 'delta', data: { text: 'RE' } }, { seq: 2, type: 'delta', data: { text: 'LAY' } }];
  manager.readAfter = (id, after) => id === 'run1' ? deltaEvents.filter(e => e.seq > after) : [];
  await runner.tick();
  cur = store.getJob(a, job.id);
  assert.equal(cur.preview.text, 'RELAY');
  await runner.tick();
  assert.equal(store.getJob(a, job.id).preview.text, 'RELAY', '同一批 delta 不重复拼接');

  const run = manager.runs.get('run1');
  run.phase = 'executing'; run.step = 'tool:read'; await runner.tick();
  cur = store.getJob(a, job.id);
  assert.equal(cur.progress.percent, 55);
  assert.match(cur.progress.message, /tool:read/);
  run.phase = 'delivering'; run.resultPreview = '已有阶段预览'; await runner.tick();
  cur = store.getJob(a, job.id);
  assert.equal(cur.progress.percent, 85);
  assert.equal(cur.preview.text, '已有阶段预览');
  run.status = 'completed'; run.phase = 'completed'; run.resultPreview = '成品已交付'; await runner.tick();
  cur = store.getJob(a, job.id);
  assert.equal(cur.status, 'completed');
  assert.equal(cur.progress.percent, 100);
  assert.equal(cur.preview.text, '成品已交付');
  assert.equal(manager.createCount, 1);
});

test('暂停/继续/停止都要执行端回执：待确认期间绝不显示已停止；暂停后继续用同一会话不重复启动', async (t) => {
  const root = fixture(t);
  const ds = devices([{ id: 'phoneA', name: '我的手机', capabilities: [...PHONE_CAPS], lastSeenAt: null }]);
  const store = createDeviceRelayStore({ wsRoot: root, deviceGetter: ds.getter });
  const manager = fakeManager();
  let sessionCount = 0;
  const runner = createHostRelayRunner({ store, manager, createSession: async () => `sess-${++sessionCount}`, getModel: () => ({ provider: 'p', id: 'm' }) });
  const a = { kind: 'device', id: 'phoneA', name: '我的手机' };
  const job = store.createJob(a, { title: '长任务', prompt: '生成一份长报告', clientRequestId: 'ctl-1' });
  await runner.tick();
  const run1 = manager.runs.get('run1');

  // 暂停请求 → 待确认
  let cur = store.requestControl(a, job.id, 'pause');
  assert.equal(cur.status, 'running');
  assert.equal(cur.displayStatus, 'pausing');
  assert.equal(cur.pendingControl.action, 'pause');
  assert.equal(cur.pausedAt, '');
  await runner.tick(); // 发出 stop，尚未终态
  cur = store.getJob(a, job.id);
  assert.equal(cur.status, 'running', '执行端未回执前仍是 running');
  assert.equal(cur.displayStatus, 'pausing');
  assert.equal(run1.status, 'stopped');
  await runner.tick(); // 运行终态 → 回执
  cur = store.getJob(a, job.id);
  assert.equal(cur.status, 'paused');
  assert.equal(cur.displayStatus, 'paused');
  assert.equal(cur.pendingControl, null);
  assert.ok(cur.pausedAt);
  assert.match(cur.progress.message, /已暂停（执行端已回执）/);

  // 继续 → 待确认 → runner 建新 run（同一会话）→ running
  cur = store.requestControl(a, job.id, 'resume');
  assert.equal(cur.status, 'paused');
  assert.equal(cur.displayStatus, 'resuming');
  assert.equal(cur.pendingControl.action, 'resume');
  await runner.tick();
  cur = store.getJob(a, job.id);
  assert.equal(cur.status, 'running');
  assert.equal(cur.pendingControl, null);
  assert.equal(cur.runId, 'run2');
  assert.deepEqual(cur.runIds, ['run1', 'run2']);
  assert.equal(manager.createCount, 2);
  assert.equal(sessionCount, 1, '继续用同一会话，不新开会话');
  assert.equal(manager.runs.get('run2').sessionId, 'sess-1');
  assert.equal(manager.runs.get('run2').clientRequestId, `${job.id}:resume:1`);
  await runner.tick();
  assert.equal(manager.createCount, 2, '继续后再次 tick 不重复启动');

  // 停止请求 → 待确认（绝不立即显示 stopped）→ 运行停下后回执 → stopped
  const run2 = manager.runs.get('run2'); run2.phase = 'executing';
  cur = store.requestControl(a, job.id, 'stop');
  assert.equal(cur.status, 'running');
  assert.equal(cur.displayStatus, 'stopping');
  assert.equal(cur.pendingControl.action, 'stop');
  assert.equal(cur.stopAckAt, '');
  assert.equal(store.getJob(a, job.id).status === 'stopped', false);
  await runner.tick(); // 调 manager.stop；此时 run2 已被假 manager 设为 stopped，但还没回执
  cur = store.getJob(a, job.id);
  assert.equal(cur.status, 'running');
  assert.equal(cur.displayStatus, 'stopping');
  assert.equal(cur.pendingControl.action, 'stop');
  await runner.tick(); // 看到 run 终态 → 回执
  cur = store.getJob(a, job.id);
  assert.equal(cur.status, 'stopped');
  assert.equal(cur.displayStatus, 'stopped');
  assert.equal(cur.pendingControl, null);
  assert.ok(cur.stopAckAt);
  assert.match(cur.progress.message, /已停止（执行端已回执）/);
});

test('离线执行端：停止请求保持「待确认」不下发；队列中停止需执行端回执；撤权后排队任务不启动', async (t) => {
  const root = fixture(t);
  const ds = devices([
    { id: 'phoneA', name: '我的手机', capabilities: [...PHONE_CAPS], lastSeenAt: null },
    { id: 'phoneR', name: '离线电脑', capabilities: ['view', 'initiate', 'receive', 'control', 'preview'], lastSeenAt: '2026-01-01T00:00:00.000Z' },
  ]);
  const store = createDeviceRelayStore({ wsRoot: root, deviceGetter: ds.getter });
  const manager = fakeManager();
  const runner = createHostRelayRunner({ store, manager, createSession: async () => 'sess-1', getModel: () => null });
  const a = { kind: 'device', id: 'phoneA', name: '我的手机' };

  // 执行端是离线设备：手机请求停止 → pending + 离线，不能变成 stopped
  const remote = store.createJob(a, { title: '远端任务', prompt: '在另一台电脑执行', executor: 'phoneR', clientRequestId: 'remote-1' });
  assert.equal(remote.executorOnline, false);
  let cur = store.requestControl(a, remote.id, 'stop');
  assert.equal(cur.status, 'queued');
  assert.equal(cur.displayStatus, 'stopping');
  assert.equal(cur.pendingControl.action, 'stop');
  assert.equal(cur.executorOnline, false);
  await runner.tick();
  cur = store.getJob(a, remote.id);
  assert.equal(cur.status, 'queued', 'host worker 不接管远端任务，未回执前保持待确认');
  assert.equal(cur.displayStatus, 'stopping');
  assert.equal(manager.createCount, 0);

  // host 队列任务：停止也要回执后才 stopped，且不创建 run
  const queuedHost = store.createJob(a, { title: '排队任务', prompt: '本机执行', executor: 'host', clientRequestId: 'q-1' });
  cur = store.requestControl(a, queuedHost.id, 'stop');
  assert.equal(cur.status, 'queued'); assert.equal(cur.displayStatus, 'stopping');
  await runner.tick();
  cur = store.getJob(a, queuedHost.id);
  assert.equal(cur.status, 'stopped');
  assert.ok(cur.stopAckAt);
  assert.equal(manager.createCount, 0, '排队中停止的任务不应启动执行');

  // 撤权：排队中的 host 任务不再启动，直接取消
  const j = store.createJob(a, { title: '撤权测试', prompt: '不应被执行', executor: 'host', clientRequestId: 'revoke-1' });
  ds.map.delete('phoneA');
  await runner.tick();
  const cancelled = store.getJob({ kind: 'host', id: 'host' }, j.id);
  assert.equal(cancelled.status, 'cancelled');
  assert.match(cancelled.error, /撤权/);
  assert.equal(manager.createCount, 0);
  assert.throws(() => store.createJob(a, { prompt: '撤权后再派发' }), err => err.status === 403);
});

test('运行中撤权：执行端主动停止当前 run 并取消任务（不再派发）', async (t) => {
  const root = fixture(t);
  const ds = devices([{ id: 'phoneA', name: '我的手机', capabilities: [...PHONE_CAPS], lastSeenAt: null }]);
  const store = createDeviceRelayStore({ wsRoot: root, deviceGetter: ds.getter });
  const manager = fakeManager();
  const runner = createHostRelayRunner({ store, manager, createSession: async () => 'sess-1', getModel: () => null });
  const a = { kind: 'device', id: 'phoneA', name: '我的手机' };
  const job = store.createJob(a, { title: '运行中撤权', prompt: '长任务', executor: 'host', clientRequestId: 'run-revoke' });
  await runner.tick();
  assert.equal(store.getJob(a, job.id).status, 'running');
  ds.map.delete('phoneA');
  await runner.tick();
  const cur = store.getJob({ kind: 'host', id: 'host' }, job.id);
  assert.equal(manager.runs.get('run1').status, 'stopped');
  assert.equal(cur.status, 'cancelled');
  assert.match(cur.error, /撤权/);
  assert.equal(manager.createCount, 1);
});

test('API 路由/前端接线契约：设备能力、任务控制、待确认文案与导航入口存在', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const server = read('../../server.mjs');
  for (const s of ['createDeviceRelayRoutes', 'createDeviceRelayStore', 'createHostRelayRunner', 'requestActor', 'createDeviceRelayRoutes({']) assert.ok(server.includes(s), s);
  const relayApi = read('../../engine/device-relay-api.mjs');
  for (const s of ['/api/relay/devices', '/api/relay/jobs', '/control', '/claim', '/progress', '/ack', '/finish']) assert.ok(relayApi.includes(s), s);
  const relay = read('../../engine/device-relay.mjs');
  for (const s of ['pendingControl', 'stopAckAt', 'executorOnline', 'clientRequestId', 'initiate', 'receive', 'control', 'preview']) assert.ok(relay.includes(s), s);
  const ui = read('../../frontend/src/pages/Relay.tsx');
  for (const s of ['多端接力', '待确认', '离线', '停止', '暂停', '继续', '预览', '发起', '接收执行', '能力', '撤权']) assert.ok(ui.includes(s), s);
  const api = read('../../frontend/src/api.ts');
  assert.ok(api.includes('export const RelayApi') && api.includes('/api/relay/jobs'));
  const nav = read('../../frontend/src/nav.ts');
  assert.ok(nav.includes("relay: '多端接力'") && nav.includes("'relay'"));
});
