import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runSop, createSopState, readBudget, formatInvalidTransition, DEFAULT_BUDGET } from '../../engine/sop/runner.mjs';

// 2026-12-10：通用 SOP 执行器（engine/sop/runner.mjs）。
// 这里只测"纯逻辑状态机"：图决定合法转移，runner 校验提名、落状态、可续跑；
// 业务副作用全在注入的 runNode 里，所以测试里 runNode 就是一个记日志的假函数。

const chainSop = () => ({
  sopId: 'chain', name: '链', startId: 'a', endIds: ['e'],
  nodes: [
    { id: 'a', instruction: '第一步' },
    { id: 'b', instruction: '第二步' },
    { id: 'c', instruction: '第三步' },
    { id: 'e', kind: 'reply', instruction: '结束' },
  ],
  edges: [
    { from: 'a', to: 'b' },
    { from: 'b', to: 'c' },
    { from: 'c', to: 'e' },
  ],
});

// a 有两条出边（b 是默认出口、c 带条件）——用于测"不给 nextId 用默认出口"和非法集合回灌。
const branchSop = () => ({
  sopId: 'branch', startId: 'a', endIds: ['e'],
  nodes: [
    { id: 'a', instruction: '入口' },
    { id: 'b', instruction: '默认路' },
    { id: 'c', instruction: '条件路' },
    { id: 'e', kind: 'reply', instruction: '结束' },
  ],
  edges: [
    { from: 'a', to: 'b', when: '' },
    { from: 'a', to: 'c', when: '需要另一条路' },
    { from: 'b', to: 'e' },
    { from: 'c', to: 'e' },
  ],
});

/** 假 runNode：按 node id 查策略，记录每次收到的 ctx */
function scriptedRunNode(strategy, log = []) {
  return async (node, ctx) => {
    log.push({ id: node.id, allowed: ctx.allowed.map((a) => a.nextId), attempt: ctx.attempt, lastError: ctx.lastError, slots: { ...ctx.slots }, stepIndex: ctx.stepIndex });
    return strategy(node, ctx);
  };
}

test('正常走完：节点顺序就是图的默认路径，终点不再调用 runNode', async () => {
  const order = [];
  const runNode = scriptedRunNode((node) => { order.push(node.id); return { status: 'completed', reply: `${node.id} 完成` }; });
  const result = await runSop(chainSop(), { runNode });
  assert.equal(result.ok, true);
  assert.equal(result.status, 'completed');
  assert.equal(result.endId, 'e');
  assert.deepEqual(order, ['a', 'b', 'c'], '终点 e 是结果不是步骤');
  assert.deepEqual(result.steps.map((s) => s.nodeId), ['a', 'b', 'c']);
  assert.deepEqual(result.steps.map((s) => s.nextId), ['b', 'c', 'e']);
  assert.equal(result.state.done, true);
  assert.equal(result.state.currentNodeId, 'e');
});

test('每步只收到自己的 allowed 集合（不是整张图）', async () => {
  const log = [];
  await runSop(branchSop(), { runNode: scriptedRunNode((node) => ({ status: 'completed', nextId: node.id === 'a' ? 'b' : 'e' }), log) });
  assert.deepEqual(log[0].allowed, ['b', 'c'], '入口的合法集合');
  assert.deepEqual(log[1].allowed, ['e'], '走默认出口后的合法集合');
  for (const entry of log) {
    assert.equal('nodes' in entry, false, 'ctx 里不该有整张图');
    assert.equal('edges' in entry, false, 'ctx 里不该有整张图');
  }
});

test('completed 不给 nextId 时用图的默认出口，不算非法', async () => {
  const result = await runSop(branchSop(), { runNode: async (node) => ({ status: 'completed', reply: node.id }) });
  assert.equal(result.ok, true);
  assert.deepEqual(result.steps.map((s) => s.nextId), ['b', 'e']);
  assert.equal(result.steps[0].attempts, 1);
});

test('非法 nextId：把合法集合 + 上次返回摘要回灌 ctx.lastError，重试一次后成功', async () => {
  const log = [];
  const runNode = scriptedRunNode((node, ctx) => {
    if (node.id !== 'a') return { status: 'completed', nextId: 'e' };
    if (ctx.attempt === 1) return { status: 'completed', reply: '我猜去结束节点', nextId: 'e' };
    return { status: 'completed', reply: '改走默认出口', nextId: 'b' };
  }, log);
  const result = await runSop(branchSop(), { runNode });
  assert.equal(result.ok, true, '盲猜一次不该判死');
  const retry = log.find((x) => x.attempt === 2);
  assert.ok(retry?.lastError, '第二次提名必须带上上次的错误上下文');
  assert.equal(retry.lastError.reason, '不允许从 a 直接到 e');
  assert.deepEqual(retry.lastError.allowedIds, ['b', 'c']);
  assert.equal(retry.lastError.previous.summary, '我猜去结束节点');
  assert.match(retry.lastError.message, /合法出口只有这些：b \/ c（条件：需要另一条路）/);
  assert.match(retry.lastError.message, /你上一次的返回摘要：我猜去结束节点/);
  assert.equal(log.filter((x) => x.id === 'a').length, 2, '只重试一次');
  assert.equal(result.invalidTransitions, 0, '重试救回来的不算翻车');
});

test('formatInvalidTransition 话术把"合法集合 + 上次摘要"都说清楚', () => {
  const message = formatInvalidTransition({
    fromId: 'review1', toId: 'ship', attempt: 2,
    allowed: [{ nextId: 'done', when: '复核通过' }, { nextId: 'revise', when: '不通过' }],
    previous: { summary: '看起来没问题' },
  });
  assert.match(message, /「ship」不是当前节点 review1 的合法出口/);
  assert.match(message, /done（条件：复核通过） \/ revise（条件：不通过）/);
  assert.match(message, /看起来没问题/);
  assert.match(message, /nextId 必须原样取自上面的合法出口/);
});

test('连续非法：第一次免费重试，之后记数，达到上限才失败（maxInvalidTransitions=1 → 2 次）', async () => {
  let calls = 0;
  const result = await runSop(branchSop(), {
    budget: { maxInvalidTransitions: 1 },
    runNode: async () => { calls += 1; return { status: 'completed', reply: '继续瞎猜', nextId: 'ghost' }; },
  });
  assert.equal(result.ok, false);
  assert.equal(result.status, 'failed');
  assert.equal(result.invalidTransitions, 1);
  assert.equal(calls, 2, '一次免费重试 + 一次记数到上限');
  assert.equal(result.steps.length, 0, '非法提名绝不落状态');
  assert.match(result.error, /非法转移达到上限（1 次）/);
});

test('默认预算允许 3 次翻车：默认值下最多重试到第 4 次提名', async () => {
  let calls = 0;
  const result = await runSop(branchSop(), {
    runNode: async () => { calls += 1; return { status: 'completed', nextId: 'ghost' }; },
  });
  assert.equal(calls, 4, '1 次首提 + 免费重试 1 次 + 记数 2 次 + 达 3 次上限');
  assert.equal(result.invalidTransitions, DEFAULT_BUDGET.maxInvalidTransitions);
  assert.equal(result.status, 'failed');
});

test('ask 挂起：不推进、不写 steps，原样返回；恢复后从当前节点继续', async () => {
  const state = createSopState(chainSop());
  const first = await scriptedRunNode((node) => node.id === 'b' ? { status: 'ask', reply: '请补充预算上限' } : { status: 'completed' });
  const r1 = await runSop(chainSop(), { runNode: first, state });
  assert.equal(r1.ok, true);
  assert.equal(r1.status, 'ask');
  assert.equal(r1.reply, '请补充预算上限');
  assert.equal(r1.currentNodeId, 'b');
  assert.equal(r1.steps.length, 1, '挂起节点不算已完成');
  assert.equal(state.done, false);
  // 用户补充信息后第二次调用：从 b 继续，a 不重跑
  const order = [];
  const r2 = await runSop(chainSop(), {
    state,
    runNode: async (node) => { order.push(node.id); return { status: 'completed', reply: 'ok' }; },
  });
  assert.equal(r2.ok, true);
  assert.deepEqual(order, ['b', 'c'], '已完成的 a 不重跑，挂起的 b 重跑（它才是当前节点）');
  assert.deepEqual(state.steps.map((s) => s.nodeId), ['a', 'b', 'c']);
});

test('handoff 同样挂起不推进', async () => {
  const state = createSopState(chainSop());
  const r = await runSop(chainSop(), {
    state,
    runNode: async (node) => node.id === 'a' ? { status: 'handoff', reply: '转人工审批' } : { status: 'completed' },
  });
  assert.equal(r.ok, true);
  assert.equal(r.status, 'handoff');
  assert.equal(r.currentNodeId, 'a');
  assert.equal(r.steps.length, 0);
  assert.equal(r.done, false);
  assert.equal(state.currentNodeId, 'a');
});

test('failed：结束并返回失败，不继续推进', async () => {
  const result = await runSop(chainSop(), {
    runNode: async (node) => node.id === 'b' ? { status: 'failed', reply: '子任务超时' } : { status: 'completed' },
  });
  assert.equal(result.ok, false);
  assert.equal(result.status, 'failed');
  assert.equal(result.currentNodeId, 'b');
  assert.equal(result.reply, '子任务超时');
  assert.match(result.error, /子任务超时/);
  assert.equal(result.steps.length, 1);
});

test('未知 status 视为失败，不静默推进', async () => {
  const result = await runSop(chainSop(), { runNode: async () => ({ status: 'reply', reply: 'x' }) });
  assert.equal(result.ok, false);
  assert.equal(result.status, 'failed');
  assert.match(result.error, /未知状态/);
});

test('maxNodes 预算耗尽：停在预算边界，返回 budget', async () => {
  const order = [];
  const result = await runSop(chainSop(), {
    budget: { maxNodes: 2 },
    runNode: scriptedRunNode((node) => { order.push(node.id); return { status: 'completed' }; }),
  });
  assert.equal(result.ok, false);
  assert.equal(result.status, 'budget');
  assert.equal(result.nodesRun, 2);
  assert.equal(result.currentNodeId, 'c', '停在还没跑的那个节点');
  assert.deepEqual(order, ['a', 'b']);
  assert.equal(result.steps.length, 2);
  assert.match(result.error, /节点预算耗尽（maxNodes=2）/);
});

test('续跑：传入的 state 被就地写回，二次调用不重跑已完成步骤', async () => {
  const state = createSopState(chainSop());
  const r1 = await runSop(chainSop(), {
    state,
    runNode: async (node) => node.id === 'c' ? { status: 'ask', reply: '等确认' } : { status: 'completed' },
  });
  assert.equal(r1.currentNodeId, 'c');
  assert.deepEqual(state.steps.map((s) => s.nodeId), ['a', 'b']);
  const seen = [];
  const r2 = await runSop(chainSop(), { state, runNode: async (node) => { seen.push(node.id); return { status: 'completed' }; } });
  assert.deepEqual(seen, ['c']);
  assert.equal(r2.ok, true);
  assert.equal(r2.endId, 'e');
});

test('runNode 返回的 slots 会合并进 state.slots，下一步能读到', async () => {
  const log = [];
  const state = createSopState(chainSop());
  await runSop(chainSop(), {
    state,
    runNode: scriptedRunNode((node) => node.id === 'a'
      ? { status: 'completed', reply: 'a', slots: { 预算: 300 } }
      : { status: 'completed', reply: 'x' }, log),
  });
  assert.equal(log[1].slots.预算, 300);
  assert.equal(state.slots.预算, 300);
});

test('sopId 不一致的续跑状态直接拒绝（防止拿错 checkpoint 续另一个流程）', async () => {
  await assert.rejects(
    runSop(chainSop(), { state: { sopId: 'other', currentNodeId: 'a' }, runNode: async () => ({ status: 'completed' }) }),
    /sopId/,
  );
});

test('readBudget 兜底：坏值回落默认，永不低于 1', () => {
  assert.deepEqual(readBudget({}), DEFAULT_BUDGET);
  assert.deepEqual(readBudget({ maxNodes: 0, maxInvalidTransitions: -2 }), DEFAULT_BUDGET);
  assert.deepEqual(
    readBudget({ maxNodes: '5', maxInvalidTransitions: 2.9 }),
    { maxNodes: 5, maxInvalidTransitions: 2, handoffTtlMs: DEFAULT_BUDGET.handoffTtlMs },
  );
});

test('runner 是纯逻辑：只 import model/graph，不碰 fs/fetch/子进程，也不读时钟', () => {
  const source = readFileSync(fileURLToPath(new URL('../../engine/sop/runner.mjs', import.meta.url)), 'utf8');
  const imports = [...source.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
  assert.deepEqual(imports.sort(), ['./graph.mjs', './model.mjs'], 'runner 只能依赖图与模型两个纯模块');
  assert.doesNotMatch(source, /\bfetch\s*\(/, 'runner 不调网络');
  assert.doesNotMatch(source, /node:(fs|net|http|https|child_process)/, 'runner 不做 IO');
  // 2026-12-10 转人工超时：runner 仍然不读时钟，过期时间只由调用方传入的 options.now 决定；
  // 唯一的 Date 用法是把调用方给的毫秒格式化成 expiresAt（纯函数性质不变）。
  assert.doesNotMatch(source, /Date\.now\(/, 'runner 不读时钟，保证同样输入同样结果');
  assert.match(source, /new Date\(nowMs \+ handoffTtlMs\)/, 'expiresAt 只由调用方传入的 now 推导');
});
