import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { groupTasks, taskAttention, taskGroup, latestTaskRun, routineInboxItems } from '../../engine/task-center.mjs';
import * as ui from '../../frontend/src/lib/task-center.mjs';

// 3.1.0 任务中心分组（Hermes 1.0 启发的呈现）：
// 需要处理（失败/未送达置顶）/ 已计划 / 已暂停 / 已结束；新成功覆盖旧失败；运行中不误报。

const run = (status, at, extra = {}) => ({ queueId: extra.queueId || at, startedAt: at, status, result: extra.result ?? '', ...extra });
const task = (id, state = 'active', history = [], extra = {}) => ({ id, state, label: id, prompt: `prompt ${id}`, history, ...extra });

test('latestTaskRun 按开始时间取最新（不依赖数组顺序），缺历史返回 null', () => {
  const t = task('t1', 'active', [run('ok', '2026-12-19T01:00:00Z'), run('error', '2026-12-20T01:00:00Z')]);
  assert.equal(latestTaskRun(t).status, 'error');
  // 真实 time-engine 历史里的 startedAt 是毫秒数字（不是 ISO 字符串）：也必须按时间取最新，不能退化成 queueId 排序
  const numeric = task('t2', 'active', [
    { queueId: 'zzz', startedAt: 1797728412597, status: 'ok', result: 'newest' },
    { queueId: 'aaa', startedAt: 1797210000372, status: 'error', result: 'oldest' },
  ]);
  assert.equal(latestTaskRun(numeric).result, 'newest');
  assert.equal(taskAttention(numeric), null, '老失败之后已有新成功，不再进入需要处理');
  assert.equal(ui.latestTaskRun(numeric).result, 'newest');
  assert.equal(ui.taskAttention(numeric), null);
  // 历史数组乱序 + 数字时间
  const shuffled = task('t3', 'active', [
    { queueId: 'a', startedAt: 1000, status: 'ok', result: 'old' },
    { queueId: 'z', startedAt: 3000, status: 'error', result: 'latest failure' },
    { queueId: 'm', startedAt: 2000, status: 'ok', result: 'middle' },
  ]);
  assert.equal(latestTaskRun(shuffled).result, 'latest failure');
  assert.equal(taskAttention(shuffled).message, 'latest failure');
  assert.equal(latestTaskRun(task('empty')), null);
  assert.equal(latestTaskRun(null), null);
});

test('失败/错过/中断、通知失败/未确认 → 需要处理（置顶）；新成功覆盖旧失败；运行中不误报', () => {
  const err = task('err', 'active', [run('error', '2026-12-20T01:00:00Z', { result: '网络超时' })]);
  assert.equal(taskGroup(err), 'attention');
  const a = taskAttention(err);
  assert.equal(a.kind, 'run'); assert.equal(a.status, 'error'); assert.equal(a.message, '网络超时');

  const missed = task('missed', 'active', [run('missed', '2026-12-20T01:00:00Z')]);
  assert.equal(taskGroup(missed), 'attention'); assert.match(taskAttention(missed).message, /未执行/);
  const interrupted = task('int', 'active', [run('interrupted', '2026-12-20T01:00:00Z')]);
  assert.equal(taskGroup(interrupted), 'attention'); assert.match(taskAttention(interrupted).message, /中断/);

  const deliveredFailed = task('df', 'active', [run('ok', '2026-12-20T01:00:00Z', { delivery: { status: 'failed' } })]);
  assert.equal(taskGroup(deliveredFailed), 'attention');
  assert.equal(taskAttention(deliveredFailed).kind, 'delivery');
  const unconfirmed = task('du', 'active', [run('ok', '2026-12-20T01:00:00Z', { delivery: { status: 'unconfirmed' } })]);
  assert.equal(taskGroup(unconfirmed), 'attention');

  const recovered = task('recovered', 'active', [run('error', '2026-12-19T01:00:00Z'), run('ok', '2026-12-20T01:00:00Z', { delivery: { status: 'sent' } })]);
  assert.equal(taskGroup(recovered), 'planned');
  assert.equal(taskAttention(recovered), null);

  const running = task('running', 'active', [run('error', '2026-12-20T01:00:00Z')], { running: true });
  assert.equal(taskGroup(running), 'planned', '执行中不报「需要处理」');
  assert.equal(taskAttention(running), null);

  // 只有旧失败没有新结果？旧失败仍是最近一次运行 → 仍需要处理
  const onlyOld = task('old', 'active', [run('error', '2026-12-01T01:00:00Z')]);
  assert.equal(taskGroup(onlyOld), 'attention');
});

test('状态分组：active→已计划，paused→已暂停，done/archived→已结束；只有需要处理的排最前', () => {
  const tasks = [
    task('p', 'active'),
    task('paused', 'paused'),
    task('done', 'done'),
    task('archived', 'archived'),
    task('bad', 'active', [run('error', '2026-12-20T01:00:00Z')]),
    task('okpause', 'paused', [run('ok', '2026-12-20T01:00:00Z', { delivery: { status: 'sent' } })]),
  ];
  const groups = groupTasks(tasks);
  assert.deepEqual(groups.map(g => g.key), ['attention', 'planned', 'paused', 'ended']);
  assert.deepEqual(groups.map(g => g.items.map(t => t.id)), [['bad'], ['p'], ['paused', 'okpause'], ['done', 'archived']]);
  assert.deepEqual(groups.map(g => g.label), ['需要处理', '已计划', '已暂停', '已结束']);
  // 前端同一套判定（防止两处漂移）
  assert.deepEqual(ui.groupTasks(tasks).map(g => g.items.map(t => t.id)), groups.map(g => g.items.map(t => t.id)));
  for (const t of tasks) {
    assert.equal(ui.taskGroup(t), taskGroup(t));
    assert.deepEqual(ui.taskAttention(t)?.kind || null, taskAttention(t)?.kind || null);
  }
});

test('「待你处理」收件箱只收到例行任务需要处理的条目（失败/未送达），新的在前，带链接', () => {
  const tasks = [
    task('A', 'active', [run('error', '2026-12-20T01:00:00Z', { result: '超时' })]),
    task('B', 'active', [run('error', '2026-12-20T02:00:00Z', { result: '第二次失败' })]),
    task('C', 'active', [run('ok', '2026-12-20T03:00:00Z')]),
    task('D', 'paused', [run('ok', '2026-12-20T03:00:00Z', { delivery: { status: 'failed' } })]),
    task('E', 'archived'),
  ];
  const items = routineInboxItems(tasks);
  assert.deepEqual(items.map(x => x.id), ['D', 'B', 'A']);
  assert.ok(items[1].title.includes('第二次失败'));
  assert.equal(items[0].title.includes('通知发送失败'), true);
  assert.equal(routineInboxItems(tasks, { limit: 1 }).length, 1);
});

test('接线契约：任务中心按分组渲染、失败置顶+立即重试、历史行可继续聊；收件箱注册 routine 组', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const page = read('../../frontend/src/pages/Tasks.tsx');
  for (const s of ['groupTasks', 'taskAttention', '任务分组：', '需要处理', '立即重试', '继续聊', 'openRunChat', 'RunsApi.get', 'onRetry', 'RunHistory', 'attentionCount']) assert.ok(page.includes(s), s);
  const server = read('../../server.mjs');
  assert.ok(server.includes('routineInboxItems') && server.includes('例行任务需要处理') && server.includes('"#/tasks"'));
  assert.ok(server.includes('/api/inbox/pending'));
});
