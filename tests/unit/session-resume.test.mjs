import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { listInterruptedSessions, resumeSummaryLine } from '../../engine/session-resume.mjs';

// 2026-12-13：被中断会话的只读清单（借鉴 DSH 0.3.0 的会话续跑）。
// 元枢早有续跑能力，缺的是"有人告诉你哪条断了"。

const NOW = Date.parse('2026-12-13T10:00:00Z');
const iso = (minAgo) => new Date(NOW - minAgo * 60_000).toISOString();

const store = (runs) => ({ list: () => runs });

test('interrupted 状态的会话会被列出', () => {
  const r = listInterruptedSessions({ now: NOW, runStore: store([
    { id: 'r1', sessionId: 's1', status: 'interrupted', resumeAvailable: true, updatedAt: iso(5), title: '查图片问题' },
  ]) });
  assert.equal(r.ok, true);
  assert.equal(r.count, 1);
  assert.equal(r.items[0].sessionId, 's1');
  assert.equal(r.items[0].resumeAvailable, true);
});

test('已完成会话不进清单', () => {
  const r = listInterruptedSessions({ now: NOW, runStore: store([
    { id: 'r1', sessionId: 's1', status: 'completed', updatedAt: iso(5) },
  ]) });
  assert.equal(r.count, 0);
});

test('failed/stopped 但可续跑 → 进清单；不可续则不进', () => {
  const r = listInterruptedSessions({ now: NOW, runStore: store([
    { id: 'r1', sessionId: 's1', status: 'failed', resumeAvailable: true, updatedAt: iso(3) },
    { id: 'r2', sessionId: 's2', status: 'failed', resumeAvailable: false, updatedAt: iso(3) },
  ]) });
  assert.deepEqual(r.items.map((i) => i.sessionId), ['s1']);
});

test('跑着但很久没更新（疑似断气）也算被中断', () => {
  const r = listInterruptedSessions({ now: NOW, staleMs: 60_000, runStore: store([
    { id: 'r1', sessionId: 's1', status: 'running', updatedAt: iso(30) },
  ]) });
  assert.equal(r.count, 1, '30 分钟没更新的 running 应被视为中断');
});

test('内部轮次（定时任务/子代理）不进用户清单', () => {
  const r = listInterruptedSessions({ now: NOW, runStore: store([
    { id: 'r1', sessionId: 's1', kind: 'internal', status: 'interrupted', resumeAvailable: true, updatedAt: iso(1) },
  ]) });
  assert.equal(r.count, 0);
});

test('同一会话多次中断只保留最近一次', () => {
  const r = listInterruptedSessions({ now: NOW, runStore: store([
    { id: 'old', sessionId: 's1', status: 'interrupted', updatedAt: iso(120) },
    { id: 'new', sessionId: 's1', status: 'interrupted', updatedAt: iso(2) },
  ]) });
  assert.equal(r.count, 1);
  assert.equal(r.items[0].runId, 'new');
});

test('按最近时间倒序，并遵守 limit', () => {
  const r = listInterruptedSessions({ now: NOW, limit: 2, runStore: store([
    { id: 'a', sessionId: 's1', status: 'interrupted', updatedAt: iso(90) },
    { id: 'b', sessionId: 's2', status: 'interrupted', updatedAt: iso(1) },
    { id: 'c', sessionId: 's3', status: 'interrupted', updatedAt: iso(30) },
  ]) });
  assert.deepEqual(r.items.map((i) => i.sessionId), ['s2', 's3']);
  assert.equal(r.count, 2);
});

test('store 读不出来 → 返回 ok:false 而不是抛错', () => {
  const r = listInterruptedSessions({ now: NOW, runStore: { list: () => { throw new Error('坏了'); } } });
  assert.equal(r.ok, false);
  assert.equal(r.items.length, 0);
});

test('摘要行说清"几条、其中几条可续"', () => {
  const line = resumeSummaryLine({
    ok: true, count: 3,
    items: [{ resumeAvailable: true }, { resumeAvailable: true }, { resumeAvailable: false }],
  });
  assert.match(line, /被中断会话 3 条/);
  assert.match(line, /其中 2 条可续跑/);
  assert.equal(resumeSummaryLine({ ok: true, count: 0, items: [] }), "没有被中断的会话");
});

test('接线契约：有只读路由 + 启动日志', () => {
  const src = fs.readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8');
  assert.match(src, /\["GET", "\/api\/sessions\/interrupted"/);
  assert.match(src, /\[resume\] \$\{resumeSummaryLine\(l\)\}/);
});
