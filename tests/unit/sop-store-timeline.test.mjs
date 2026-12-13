import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { listSops, getSop, validateOnly, saveSop, deleteSop, sopPath } from '../../engine/sop/store.mjs';
import { teamPipelineToSop } from '../../engine/sop/from-team.mjs';
import { buildTimeline, timelineSummary } from '../../engine/timeline.mjs';

// 2026-12-13：流程存储 + 时间线（第 5 步的后端）。

function tmpWs(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-sop-store-'));
  t.after(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} });
  return dir;
}

test('保存 → 列表 → 读取 全链路', async (t) => {
  const ws = tmpWs(t);
  const sop = teamPipelineToSop({ sopId: 'demo-flow' });
  const saved = saveSop({ wsRoot: ws, sop });
  assert.equal(saved.ok, true);
  assert.ok(fs.existsSync(path.join(ws, '记忆', '流程', 'demo-flow.json')));

  const list = listSops({ wsRoot: ws });
  assert.equal(list.items.length, 1);
  assert.equal(list.items[0].valid, true);
  assert.equal(list.items[0].nodes, 7);

  const got = getSop({ wsRoot: ws, sopId: 'demo-flow' });
  assert.equal(got.ok, true);
  assert.match(got.preview.path, /idea → challenge → exec → review1/);
});

test('校验不过的流程拒绝保存（不落半成品）', async (t) => {
  const ws = tmpWs(t);
  const bad = { sopId: 'bad-flow', nodes: [], startId: '', endIds: [] };
  const r = saveSop({ wsRoot: ws, sop: bad });
  assert.equal(r.ok, false);
  assert.ok(r.errors.length > 0);
  assert.equal(fs.existsSync(path.join(ws, '记忆', '流程', 'bad-flow.json')), false);
});

test('sopId 不合法一律拒绝（防目录穿越）', async (t) => {
  const ws = tmpWs(t);
  assert.equal(sopPath(ws, '../etc/passwd'), '');
  assert.equal(saveSop({ wsRoot: ws, sop: { ...teamPipelineToSop(), sopId: '../evil' } }).ok, false);
  assert.equal(getSop({ wsRoot: ws, sopId: 'a/b' }).ok, false);
});

test('坏文件不影响列表（返回 error 字段而不是整页失败）', async (t) => {
  const ws = tmpWs(t);
  const dir = path.join(ws, '记忆', '流程');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'broken.json'), '{ not json');
  saveSop({ wsRoot: ws, sop: teamPipelineToSop({ sopId: 'good-flow' }) });
  const list = listSops({ wsRoot: ws });
  assert.equal(list.ok, true);
  assert.equal(list.items.length, 2);
  assert.ok(list.items.some((i) => i.error), '坏文件应带 error');
  assert.ok(list.items.some((i) => i.sopId === 'good-flow' && !i.error));
});

test('validateOnly 不落盘', (t) => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-sop-v-'));
  try {
    const r = validateOnly({ sop: teamPipelineToSop() });
    assert.equal(r.valid, true);
    assert.equal(fs.existsSync(path.join(ws, '记忆')), false);
  } finally { fs.rmSync(ws, { recursive: true, force: true }); }
});

test('删除：存在则删，不存在也算成功', async (t) => {
  const ws = tmpWs(t);
  saveSop({ wsRoot: ws, sop: teamPipelineToSop({ sopId: 'gone' }) });
  assert.equal(deleteSop({ wsRoot: ws, sopId: 'gone' }).ok, true);
  assert.equal(fs.existsSync(path.join(ws, '记忆', '流程', 'gone.json')), false);
  assert.equal(deleteSop({ wsRoot: ws, sopId: 'gone' }).ok, true);
});

// ── 时间线 ──
const NOW = Date.parse('2026-12-13T10:00:00Z');
const iso = (min) => new Date(NOW - min * 60000).toISOString();

test('时间线三分区：在跑 / 卡住 / 最近结束', () => {
  const t = buildTimeline({
    now: NOW,
    runStore: { list: () => [
      { id: 'r1', title: '正在跑', status: 'running', updatedAt: iso(2) },
      { id: 'r2', title: '断了', status: 'interrupted', resumeAvailable: true, updatedAt: iso(10) },
      { id: 'r3', title: '完成', status: 'completed', updatedAt: iso(30) },
    ] },
  });
  assert.deepEqual(t.counts, { running: 1, blocked: 1, recent: 1 });
  assert.match(timelineSummary(t), /在跑 1 · 卡住 1/);
});

test('太老的可续运行不再算"卡住"（丢进最近结束）', () => {
  const t = buildTimeline({
    now: NOW, blockedMaxAgeDays: 7,
    runStore: { list: () => [
      { id: 'old', status: 'failed', resumeAvailable: true, updatedAt: iso(60 * 24 * 20) },
    ] },
  });
  assert.equal(t.counts.blocked, 0, '20 天前的失败不该占"卡住"');
  assert.equal(t.counts.recent, 1);
});

test('看板写作用域冲突进"卡住"，普通进行中进"在跑"', () => {
  const t = buildTimeline({
    now: NOW,
    runStore: { list: () => [] },
    listBoards: () => ([
      { teamId: 't1', pending: 2, inProgress: 1, conflicts: 0, updatedAt: iso(5) },
      { teamId: 't2', pending: 0, inProgress: 2, conflicts: 1, updatedAt: iso(5) },
      { teamId: 't3', pending: 0, inProgress: 0, conflicts: 0, updatedAt: iso(5) },
    ]),
  });
  assert.equal(t.counts.running, 1);
  assert.equal(t.counts.blocked, 1);
  assert.match(t.blocked[0].blockedReason, /写作用域重叠/);
});

test('人工挂起进"卡住"', () => {
  const t = buildTimeline({
    now: NOW,
    runStore: { list: () => [] },
    listHandoffs: () => ([{ id: 'h1', reason: '等审批', at: iso(120) }]),
  });
  assert.equal(t.counts.blocked, 1);
  assert.match(t.blocked[0].title, /等人处理/);
});

test('数据源抛错不影响整体', () => {
  const t = buildTimeline({
    now: NOW,
    runStore: { list: () => { throw new Error('坏了'); } },
    listBoards: () => { throw new Error('坏了'); },
    listHandoffs: () => { throw new Error('坏了'); },
  });
  assert.equal(t.ok, true);
  assert.deepEqual(t.counts, { running: 0, blocked: 0, recent: 0 });
});

test('接线契约：server 有 sop/timeline 路由与看板摘要函数', () => {
  const src = fs.readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8');
  for (const r of ['"/api/sop/list"', '"/api/sop/get"', '"/api/sop/validate"', '"/api/sop/save"', '"/api/sop/delete"', '"/api/timeline"']) {
    assert.ok(src.includes(r), `缺路由 ${r}`);
  }
  const board = fs.readFileSync(new URL('../../engine/team-board.mjs', import.meta.url), 'utf8');
  assert.match(board, /export function listBoardsForTimeline/);
});
