import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { checkTodoStale, todoStaleConfig, todoStaleReminder } from '../../engine/yuanshu-loop.mjs';

// 2026-12-13：待办陈旧提醒（借鉴 DSH 0.3.0）。
// 清单还有未完成项、又连续多轮没更新 → 插一条内部 system 提示，只提醒不中断。

const pending = [
  { content: '把 SOP 执行器接进天团', status: 'pending' },
  { content: '补投影测试', status: 'in_progress' },
  { content: '已经做完的', status: 'completed' },
];

function fakeState(over = {}) {
  return { rounds: 0, lastTodoWriteRound: 0, todoRemindedAtWriteRound: null, ...over };
}
const readOf = (list) => () => list;

test('配置：默认开启、阈值 6；环境变量可关可调', () => {
  assert.deepEqual(todoStaleConfig({}), { enabled: true, rounds: 6 });
  assert.equal(todoStaleConfig({ YUANSHU_TODO_STALE_REMIND: '0' }).enabled, false);
  assert.equal(todoStaleConfig({ YUANSHU_TODO_STALE_ROUNDS: '3' }).rounds, 3);
  assert.equal(todoStaleConfig({ YUANSHU_TODO_STALE_ROUNDS: 'abc' }).rounds, 6, '非法值回落默认');
  assert.equal(todoStaleConfig({ YUANSHU_TODO_STALE_ROUNDS: '0' }).rounds, 6, '0 不合法，回落默认');
});

test('提醒文案：列出未完成条数与前 3 条，且给两条处理路径', () => {
  const text = todoStaleReminder(pending, 6);
  assert.match(text, /还有 2 项未完成/);
  assert.match(text, /把 SOP 执行器接进天团/);
  assert.match(text, /确实还没做完/);
  assert.match(text, /标记完成或删掉/, '应当提示"过期项要清理"');
  assert.equal(/已经做完的/.test(text), false, '已完成项不该被点名');
});

test('没有未完成项 → 不提醒', () => {
  const state = fakeState({ rounds: 20 });
  assert.equal(checkTodoStale(state, { env: {}, read: readOf([{ content: 'x', status: 'completed' }]) }), '');
});

test('清单刚更新过（未满 6 轮）→ 不提醒', () => {
  const state = fakeState({ rounds: 4, lastTodoWriteRound: 2 });
  assert.equal(checkTodoStale(state, { env: {}, read: readOf(pending) }), '');
});

test('连续 6 轮没更新 → 提醒；同一段陈旧只提醒一次', () => {
  const state = fakeState({ rounds: 6, lastTodoWriteRound: 0 });
  const first = checkTodoStale(state, { env: {}, read: readOf(pending) });
  assert.match(first, /进度自查/);
  // 第 7、8、9 轮不该重复刷
  for (const r of [7, 8, 9]) {
    state.rounds = r;
    assert.equal(checkTodoStale(state, { env: {}, read: readOf(pending) }), '', `第 ${r} 轮不应重复提醒`);
  }
});

test('再次更新清单后，再过 6 轮可以再提醒一次', () => {
  const state = fakeState({ rounds: 6, lastTodoWriteRound: 0 });
  assert.match(checkTodoStale(state, { env: {}, read: readOf(pending) }), /进度自查/);
  state.lastTodoWriteRound = 10;   // 假设第 10 轮又更新了清单
  state.rounds = 12;
  assert.equal(checkTodoStale(state, { env: {}, read: readOf(pending) }), '', '才 2 轮，不该提醒');
  state.rounds = 16;
  assert.match(checkTodoStale(state, { env: {}, read: readOf(pending) }), /进度自查/, '满 6 轮应再次提醒');
});

test('开关关掉 → 完全不提醒', () => {
  const state = fakeState({ rounds: 50, lastTodoWriteRound: 0 });
  assert.equal(checkTodoStale(state, { env: { YUANSHU_TODO_STALE_REMIND: '0' }, read: readOf(pending) }), '');
});

test('读清单抛错 → 静默跳过（不能因为读不到清单就打断流程）', () => {
  const state = fakeState({ rounds: 50 });
  const boom = () => { throw new Error('disk gone'); };
  assert.equal(checkTodoStale(state, { env: {}, read: boom }), '');
});

test('自定义阈值生效', () => {
  const state = fakeState({ rounds: 3, lastTodoWriteRound: 0 });
  assert.equal(checkTodoStale(state, { env: { YUANSHU_TODO_STALE_ROUNDS: '3' }, read: readOf(pending) }).includes('进度自查'), true);
});

test('接线契约：提醒挂在工具轮末尾，且只插 system 提示、不产生 stop', () => {
  const src = fs.readFileSync(new URL('../../engine/yuanshu-loop.mjs', import.meta.url), 'utf8');
  assert.match(src, /const staleReminder = checkTodoStale\(loopState\)/);
  assert.match(src, /if \(staleReminder\) history\.push\(\{ role: "system", content: staleReminder \}\)/);
  // 这段附近不能出现 return { ... stop: ... }（只提示不中断）
  const seg = src.slice(src.indexOf('const staleReminder = checkTodoStale'), src.indexOf('return { history, toolPlan };', src.indexOf('const staleReminder = checkTodoStale')));
  assert.equal(/stop\s*:/.test(seg), false, '陈旧提醒不得引入 stop');
});
