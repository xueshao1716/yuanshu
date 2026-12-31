import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { activeWorkReasons } from '../../engine/auto-update.mjs';

// 3.2.0 更新/重启前等正在执行的任务跑完：除对话轮次外，接力/自主工作/例行任务/后台作业也要等。

test('自主项目在等待停止回执期间仍然阻止重启', () => {
  assert.equal(activeWorkReasons({ autonomyRuns: [{ status: 'stopping' }] })[0]?.kind, 'autonomy');
});

test('没有活动任务时为空，不阻止更新', () => {
  assert.deepEqual(activeWorkReasons(), []);
  assert.deepEqual(activeWorkReasons({
    runs: [{ status: 'completed' }, { status: 'failed' }, { status: 'stopped' }, { status: 'interrupted' }],
    relayJobs: [{ status: 'queued' }, { status: 'waiting_partner' }, { status: 'done' }],
    autonomyRuns: [{ status: 'queued' }, { status: 'waiting_partner' }, { status: 'blocked_offline' }, { status: 'completed' }],
    timeTasks: [{ running: false }],
    backgroundRunning: 0,
  }), []);
});

test('对话/接力/自主/例行/后台任一正在执行都会报告，等待伙伴与排队不拦更新', () => {
  const reasons = activeWorkReasons({
    runs: [{ status: 'running' }, { status: 'completed' }, { status: 'waiting' }],
    relayJobs: [{ status: 'running' }, { status: 'queued' }, { status: 'completed' }],
    autonomyRuns: [{ status: 'running' }, { status: 'waiting_partner' }, { status: 'blocked_offline' }, { status: 'queued' }],
    timeTasks: [{ running: true }, { running: false }, {}],
    backgroundRunning: 2,
  });
  assert.deepEqual(reasons.map(r => r.kind), ['runs', 'relay', 'autonomy', 'routines', 'background']);
  assert.deepEqual(reasons.map(r => r.count), [2, 1, 1, 1, 2]);
  assert.match(reasons[0].label, /2 个对话\/任务轮次/);
  assert.match(reasons[1].label, /1 个多端接力任务/);
  assert.match(reasons[2].label, /1 个自主工作项目/);
  assert.match(reasons[3].label, /1 个例行任务/);
  assert.match(reasons[4].label, /2 个后台作业/);
});

test('只有其一时也只报那一个', () => {
  assert.deepEqual(activeWorkReasons({ backgroundRunning: 1 }).map(r => r.kind), ['background']);
  assert.deepEqual(activeWorkReasons({ timeTasks: [{ running: true }] }).map(r => r.kind), ['routines']);
  assert.deepEqual(activeWorkReasons({ autonomyRuns: [{ status: 'running' }] }).map(r => r.kind), ['autonomy']);
  assert.deepEqual(activeWorkReasons({ relayJobs: [{ status: 'running' }] }).map(r => r.kind), ['relay']);
});

test('接线契约：手动 /api/update/apply 与自动更新都会先查 updateBusySnapshot', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const server = read('../../server.mjs');
  assert.ok(server.includes('activeWorkReasons'));
  assert.ok(server.includes('let updateBusySnapshot = () => { throw'));
  assert.ok(server.includes('isIdle: () => updateBusySnapshot().length === 0'));
  assert.ok(!server.includes('const pick = fn => { try { return fn(); } catch { return []; } }'));
  assert.ok(server.includes('updateBusySnapshot = () =>'));
  assert.ok(server.includes('relayJobs: pick(() => relayStore.listJobs'));
  assert.ok(server.includes('autonomyRuns: pick(() => autonomyStore.listRuns'));
  assert.ok(server.includes('timeTasks: pick(() => (timeEngine ? timeEngine.list() : []))'));
  assert.ok(server.includes('backgroundRunning:'));
  // 手动 apply 在记录更新前先拦住
  const applyAt = server.indexOf('["POST", "/api/update/apply"');
  const guardAt = server.indexOf('const busy = updateBusySnapshot();', applyAt);
  assert.ok(applyAt > 0 && guardAt > applyAt);
  assert.ok(server.includes('还有任务正在执行，先等它们跑完再更新重启'));
  assert.ok(server.includes('busy.length) return json(res, 409'));
  // 自动更新：apply 前也查一次；isIdle 同时要求对话空闲和 updateBusySnapshot 为空
  assert.ok(server.includes('isIdle: () => runsIdle(typeof runManager?.list === "function" ? runManager.list() : []) && updateBusySnapshot().length === 0'));
  assert.ok(server.includes('return { ok: false, error: `还有任务正在执行：${busy.map(b => b.label).join("、")}` }'));
});
