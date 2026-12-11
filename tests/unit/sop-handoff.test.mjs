import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { runSop, createSopState, resumeHandoff, DEFAULT_BUDGET } from '../../engine/sop/runner.mjs';
import { enqueueHandoff, listHandoffs, sweepExpiredHandoffs, resolveHandoff, createSopHandoffApi } from '../../engine/sop/handoff-sweep.mjs';

// 2026-12-10：转人工与超时（runner 的 resume 载荷 / resumeHandoff + handoff-sweep 过期扫描）。
// 关键约定：
//   · handoff 挂起时 runner 返回可存档的 resume 载荷 + expiresAt（默认 24h，可被 budget.handoffTtlMs 覆盖）；
//   · 未过期 → 从原节点继续（人工回复经 ctx.reply 带给节点）；
//   · 过期 → 沿当前节点的默认出口继续；没有默认出口就 failed 并说清原因；
//   · 扫描只碰 pending、过期才改状态，所以可重入、幂等。

const SOP = () => ({
  sopId: 'handoff-sop', name: '带人工的流程', startId: 'a', endIds: ['done'],
  nodes: [
    { id: 'a', instruction: '先执行' },
    { id: 'b', instruction: '需要人看一下', kind: 'handoff', actions: ['handoff'] },
    { id: 'done', kind: 'reply', instruction: '结束' },
  ],
  edges: [
    { from: 'a', to: 'b' },
    { from: 'b', to: 'done', when: '人工确认后继续' },
  ],
});

// 人工节点有两条条件出口、没有默认出口：过期后无法自动继续。
const NO_DEFAULT_SOP = () => ({
  sopId: 'handoff-nodefault', name: '人工后没有默认出口', startId: 'a', endIds: ['done', 'c'],
  nodes: [
    { id: 'a', instruction: '先执行' },
    { id: 'b', instruction: '需要人看一下', kind: 'handoff', actions: ['handoff'] },
    { id: 'c', kind: 'reply', instruction: '另一个结局' },
    { id: 'done', kind: 'reply', instruction: '结束' },
  ],
  // b 的出口全是条件边（都不是默认出口），所以过期后无法自动继续
  edges: [
    { from: 'a', to: 'b' },
    { from: 'b', to: 'done', when: '人工确认后继续' },
    { from: 'b', to: 'c', when: '人工要求另外走一条' },
  ],
});

const T0 = Date.parse('2026-12-11T00:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;

async function tempRoot(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'yuanshu-handoff-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return root;
}

function fakeJson() {
  return (_res, status, body) => ({ status, ...body });
}

/** 跑一步就挂起在 b：先让 a 完成，再让 b 转人工 */
async function suspendAtB({ now = T0, budget, runNode } = {}) {
  const state = createSopState(SOP());
  const result = await runSop(SOP(), {
    state, now, budget,
    runNode: runNode || (async (node) => node.id === 'b'
      ? { status: 'handoff', reply: '请人工确认预算' }
      : { status: 'completed', reply: 'a 完成', slots: { 预算: 300 } }),
  });
  return { state, result };
}

test('handoff 挂起返回可存档的 resume 载荷 + 默认 24h expiresAt', async () => {
  const { result } = await suspendAtB();
  assert.equal(result.status, 'handoff');
  assert.ok(result.resume, '必须有 resume 载荷');
  assert.deepEqual(
    Object.keys(result.resume).sort(),
    ['currentNodeId', 'defaultNextId', 'expiresAt', 'slots', 'sopId', 'steps'].sort(),
  );
  assert.equal(result.resume.sopId, 'handoff-sop');
  assert.equal(result.resume.currentNodeId, 'b');
  assert.equal(result.resume.defaultNextId, 'done', '不存在默认出口时这里会是 null');
  assert.equal(result.resume.expiresAt, new Date(T0 + DAY).toISOString());
  assert.equal(result.expiresAt, result.resume.expiresAt);
  assert.deepEqual(result.resume.steps.map((s) => s.nodeId), ['a'], '已完成步骤要随载荷带走');
  assert.equal(result.resume.slots['预算'], 300);
  assert.equal(result.done, false);
});

test('budget.handoffTtlMs 可覆盖默认超时', async () => {
  const { result } = await suspendAtB({ budget: { handoffTtlMs: 1000 } });
  assert.equal(result.resume.expiresAt, new Date(T0 + 1000).toISOString());
  assert.equal(DEFAULT_BUDGET.handoffTtlMs, DAY, '默认仍是 24h');
});

test('未过期 resumeHandoff：从原节点继续，人工回复进 ctx.reply', async () => {
  const { result } = await suspendAtB();
  const resumed = resumeHandoff(result.resume, { reply: '预算批了 500', now: T0 + 1000 });
  assert.equal(resumed.status, 'resumed');
  assert.equal(resumed.expired, false);
  assert.equal(resumed.state.currentNodeId, 'b', '未过期必须回到原节点，而不是跳过');
  assert.equal(resumed.state.handoffReply, '预算批了 500');
  assert.equal(resumed.state.steps.length, 1, '已完成的 a 不重跑');

  const seen = [];
  const out = await runSop(SOP(), {
    state: resumed.state,
    runNode: async (node, ctx) => { seen.push({ id: node.id, reply: ctx.reply }); return { status: 'completed', reply: '处理完毕' }; },
  });
  assert.equal(out.ok, true);
  assert.equal(out.endId, 'done');
  assert.deepEqual(seen, [{ id: 'b', reply: '预算批了 500' }], '只补跑挂起的节点，且拿到人工回复');
});

test('已过期 resumeHandoff：不恢复原节点，沿默认出口 fallback', async () => {
  const { result } = await suspendAtB();
  const expired = resumeHandoff(result.resume, { reply: '来晚了', now: T0 + DAY });
  assert.equal(expired.status, 'fallback');
  assert.equal(expired.expired, true);
  assert.equal(expired.from, 'b');
  assert.equal(expired.fallbackTo, 'done');
  assert.equal(expired.state.currentNodeId, 'done', '按默认出口直接推进');
  assert.equal(expired.state.steps.length, 1);

  const out = await runSop(SOP(), { state: expired.state, runNode: async () => { throw new Error('不该再调模型'); } });
  assert.equal(out.ok, true, '终点是结果，不再调 runNode');
  assert.equal(out.endId, 'done');
});

test('过期但没有默认出口 → failed 并给出明确原因', async () => {
  const state = createSopState(NO_DEFAULT_SOP());
  const result = await runSop(NO_DEFAULT_SOP(), {
    state, now: T0,
    runNode: async (node) => node.id === 'b' ? { status: 'handoff', reply: '请人看' } : { status: 'completed' },
  });
  assert.equal(result.status, 'handoff');
  assert.equal(result.resume.defaultNextId, null, '图里没有默认出口');
  const expired = resumeHandoff(result.resume, { reply: '', now: T0 + DAY });
  assert.equal(expired.ok, false);
  assert.equal(expired.status, 'failed');
  assert.match(expired.error, /转人工已超时/);
  assert.match(expired.error, /b/, '原因要指出卡在哪个节点');
  assert.match(expired.error, /没有默认出口/);
});

test('过期边界：now >= expiresAt 才算过期（刚好到期也是过期）', async () => {
  const { result } = await suspendAtB();
  assert.equal(resumeHandoff(result.resume, { now: T0 + DAY - 1 }).status, 'resumed');
  assert.equal(resumeHandoff(result.resume, { now: T0 + DAY }).status, 'fallback');
});

test('expiredAction=failed：即使有默认出口也不自动走，防止过期 fallback 把流程带歪', async () => {
  const { result } = await suspendAtB();
  const out = resumeHandoff(result.resume, { now: T0 + DAY, expiredAction: 'failed' });
  assert.equal(out.ok, false);
  assert.equal(out.status, 'failed');
  assert.match(out.error, /expiredAction=failed/);
  assert.match(out.error, /b/, '原因里要指出停在哪个节点');
});

test('expiresAt 缺失/无效时按未过期处理（不因坏数据误杀流程）', () => {
  const resume = { sopId: 'x', currentNodeId: 'b', slots: {}, steps: [], defaultNextId: null, expiresAt: null };
  const out = resumeHandoff(resume, { now: T0 });
  assert.equal(out.status, 'resumed');
});

test('sweepExpiredHandoffs：只把过期的 pending 标 expired 并按 fallback 恢复，未过期不动', async (t) => {
  const root = await tempRoot(t);
  const expiredResume = (await suspendAtB({ now: T0 })).result.resume;
  const fresh = await suspendAtB({ now: T0 });
  const freshResume = { ...fresh.result.resume, expiresAt: new Date(T0 + 2 * DAY).toISOString() };
  const a = await enqueueHandoff({ wsRoot: root, resume: expiredResume, runId: 'run-old', sessionId: 's', now: T0 });
  const b = await enqueueHandoff({ wsRoot: root, resume: freshResume, runId: 'run-new', sessionId: 's', now: T0 });
  assert.equal(a.ok, true); assert.equal(b.ok, true);

  const swept = await sweepExpiredHandoffs({ wsRoot: root, now: T0 + DAY });
  assert.equal(swept.ok, true);
  assert.equal(swept.processed.length, 1);
  const item = swept.processed[0];
  assert.equal(item.id, a.id);
  assert.equal(item.outcome.action, 'fallback');
  assert.equal(item.outcome.to, 'done');

  const all = await listHandoffs({ wsRoot: root, status: 'all', now: T0 + DAY });
  const old = all.items.find((x) => x.id === a.id);
  const neo = all.items.find((x) => x.id === b.id);
  assert.equal(old.status, 'expired');
  assert.equal(old.expired, true);
  assert.equal(neo.status, 'pending', '没过期的那条不能被改');
  assert.equal(neo.expired, false);
  const pending = await listHandoffs({ wsRoot: root, status: 'pending', now: T0 + DAY });
  assert.deepEqual(pending.items.map((x) => x.id), [b.id]);
  const expiredList = await listHandoffs({ wsRoot: root, status: 'expired', now: T0 + DAY });
  assert.deepEqual(expiredList.items.map((x) => x.id), [a.id]);
});

test('sweepExpiredHandoffs 幂等：同一 now 连跑两次，第二次不处理也不再改文件', async (t) => {
  const root = await tempRoot(t);
  const { result } = await suspendAtB({ now: T0 });
  const { id } = await enqueueHandoff({ wsRoot: root, resume: result.resume, runId: 'run-1', sessionId: 's', now: T0 });
  const first = await sweepExpiredHandoffs({ wsRoot: root, now: T0 + DAY });
  assert.equal(first.processed.length, 1);
  const file = path.join(root, '工程', '待审', 'sop-handoff', `${id}.json`);
  const snapshot = await fs.readFile(file, 'utf8');
  const second = await sweepExpiredHandoffs({ wsRoot: root, now: T0 + DAY });
  assert.equal(second.processed.length, 0, '已处理过的不能再处理一次');
  assert.equal(await fs.readFile(file, 'utf8'), snapshot, '文件必须一字不差（幂等）');
  const third = await sweepExpiredHandoffs({ wsRoot: root, now: T0 + 10 * DAY });
  assert.equal(third.processed.length, 0);
});

test('过期且无默认出口的项：sweep 标 expired + outcome=failed 并保留原因', async (t) => {
  const root = await tempRoot(t);
  const state = createSopState(NO_DEFAULT_SOP());
  const result = await runSop(NO_DEFAULT_SOP(), {
    state, now: T0,
    runNode: async (node) => node.id === 'b' ? { status: 'handoff', reply: '请人看' } : { status: 'completed' },
  });
  const { id } = await enqueueHandoff({ wsRoot: root, resume: result.resume, runId: 'run-x', sessionId: 's', now: T0 });
  const swept = await sweepExpiredHandoffs({ wsRoot: root, now: T0 + DAY });
  assert.equal(swept.processed.length, 1);
  assert.equal(swept.processed[0].outcome.action, 'failed');
  assert.match(swept.processed[0].outcome.error, /没有默认出口/);
  const item = (await listHandoffs({ wsRoot: root, status: 'expired', now: T0 + DAY })).items.find((x) => x.id === id);
  assert.equal(item.status, 'expired');
  assert.equal(item.outcome.action, 'failed');
});

test('队列落在 工程/待审/sop-handoff/ 下，不污染验收列表（待审根目录没有新增 .json）', async (t) => {
  const root = await tempRoot(t);
  const { result } = await suspendAtB({ now: T0 });
  await enqueueHandoff({ wsRoot: root, resume: result.resume, runId: 'run-queue', sessionId: 's', now: T0 });
  const pendingRoot = path.join(root, '工程', '待审');
  const files = (await fs.readdir(pendingRoot)).filter((f) => f.endsWith('.json'));
  assert.deepEqual(files, [], '验收队列根目录不能混进人工挂起记录');
  const inner = (await fs.readdir(path.join(pendingRoot, 'sop-handoff'))).filter((f) => f.endsWith('.json'));
  assert.equal(inner.length, 1);
});

test('resolveHandoff 回填：未过期按原节点恢复，过期按 fallback，且不会重复处理', async (t) => {
  const root = await tempRoot(t);
  const { result } = await suspendAtB({ now: T0 });
  const first = await enqueueHandoff({ wsRoot: root, resume: result.resume, runId: 'run-reply', sessionId: 's', now: T0 });
  const resumed = await resolveHandoff({ wsRoot: root, id: first.id, reply: '人工同意', now: T0 + 1000 });
  assert.equal(resumed.ok, true);
  assert.equal(resumed.record.status, 'resolved');
  assert.equal(resumed.record.reply, '人工同意');
  assert.equal(resumed.state.currentNodeId, 'b');
  assert.equal(resumed.state.handoffReply, '人工同意');

  const again = await resolveHandoff({ wsRoot: root, id: first.id, reply: '再点一次', now: T0 + 2000 });
  assert.equal(again.ok, true);
  assert.equal(again.alreadyHandled, true, '重复回填不能改状态（幂等）');
  assert.equal(again.record.status, 'resolved');

  const stale = await suspendAtB({ now: T0 });
  const second = await enqueueHandoff({ wsRoot: root, resume: { ...stale.result.resume, expiresAt: new Date(T0 + DAY).toISOString() }, runId: 'run-stale', sessionId: 's', now: T0 });
  const late = await resolveHandoff({ wsRoot: root, id: second.id, reply: '来晚了', now: T0 + DAY + 1 });
  assert.equal(late.ok, true);
  assert.equal(late.outcome.action, 'fallback');
  assert.equal(late.record.status, 'expired');
  assert.equal(late.state.currentNodeId, 'done');
});

test('createSopHandoffApi 只读列表：按 status 过滤，返回 { ok, items }，坏 status 回落 pending', async (t) => {
  const root = await tempRoot(t);
  const { result } = await suspendAtB({ now: T0 });
  await enqueueHandoff({ wsRoot: root, resume: result.resume, runId: 'run-api', sessionId: 's', now: T0 });
  const api = createSopHandoffApi({ wsRoot: root, json: fakeJson() });
  const pending = await api.list(null, 'pending');
  assert.equal(pending.status, 200);
  assert.equal(pending.ok, true);
  assert.equal(pending.items.length, 1);
  assert.equal(pending.items[0].status, 'pending');
  assert.equal(pending.items[0].currentNodeId, 'b');
  assert.equal(typeof pending.items[0].expiresAt, 'string');
  assert.equal('slots' in pending.items[0], false, '列表不返回完整 slots（可能很大）');
  const expired = await api.list(null, 'expired');
  assert.deepEqual(expired.items, []);
  const bogus = await api.list(null, 'nonsense');
  assert.equal(bogus.status, 200);
  assert.equal(bogus.items.length, 1, '坏参数回落 pending，不报错');
});
