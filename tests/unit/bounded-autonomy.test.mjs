import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  createAutonomyStore, createAutonomyHostRunner, classifyStep, normalizeGrant,
  AUTONOMY_HIGH_RISK_ACTIONS, AUTONOMY_DATA_SCOPES, AUTONOMY_NORMAL_ACTIONS,
} from '../../engine/bounded-autonomy.mjs';
import { createBoundedAutonomyRoutes } from '../../engine/bounded-autonomy-api.mjs';

// 3.0 有边界的自主工作：目标与有效授权一起立项；离线先拦住；预算/时限/数据范围/高风险动作
// 做一半触发就停下等伙伴；伙伴逐次批准或放宽后继续；停止立即撤回授权。

function fixture(t, { clock = Date.now() } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-autonomy-'));
  t.after(() => { try { fs.rmSync(root, { recursive: true, force: true }); } catch {} });
  const c = { now: clock };
  const store = createAutonomyStore({ wsRoot: root, now: () => c.now });
  const actor = { kind: 'device', id: 'phone1', name: '伙伴手机' };
  return { root, store, c, actor };
}
function grant(now, over = {}) {
  return {
    maxSteps: 3, maxCostCents: 100, timeLimitMs: 3600_000, deadline: 0, expiresAt: now + 86400_000,
    dataScopes: ['projects', 'memory'], allowedActions: ['work', 'read'], ...over,
  };
}
function stepOf(run, i = 0) { return run.steps[i]; }

test('步骤归类与授权校验：高风险不能写进授权；缺授权/过期/非法范围不能立项', (t) => {
  const f = fixture(t);
  assert.deepEqual(classifyStep('读取项目记忆并整理').dataScopes.sort(), ['memory', 'projects']);
  assert.equal(classifyStep('读取项目记忆并整理').action, 'work');
  assert.equal(classifyStep('发布到公众号').action, 'publish');
  assert.equal(classifyStep('发布到公众号').highRisk, true);
  assert.equal(classifyStep('发邮件给客户').action, 'message');
  assert.equal(classifyStep('删除旧文件').action, 'delete');
  assert.equal(classifyStep('修改人格定义').action, 'persona');
  assert.equal(classifyStep('搜索网页').dataScopes.includes('network'), true);
  assert.throws(() => normalizeGrant(grant(f.c.now, { allowedActions: ['work', 'publish'] }), { now: f.c.now, forCreate: true }), /高风险/);
  assert.throws(() => normalizeGrant(grant(f.c.now, { dataScopes: ['root'] }), { now: f.c.now, forCreate: true }), /dataScopes/);
  const base = { title: '自主整理', objective: '整理项目进展', steps: ['读取项目记忆'] };
  assert.throws(() => f.store.createRun(base), /有效授权/);
  assert.throws(() => f.store.createRun({ ...base, grant: grant(f.c.now, { expiresAt: f.c.now - 1 }) }), /过期/);
  assert.throws(() => f.store.createRun({ ...base, grant: grant(f.c.now, { deadline: f.c.now - 1 }) }), /deadline/);
  assert.throws(() => f.store.createRun({ ...base, grant: grant(f.c.now, { maxSteps: 0 }) }), /maxSteps/);
  assert.throws(() => f.store.createRun({ ...base, grant: grant(f.c.now, { allowedActions: undefined }) }), /allowedActions/);
  const run = f.store.createRun({ ...base, steps: ['读取项目记忆并整理', '发布到公众号'], grant: grant(f.c.now) });
  assert.equal(run.status, 'queued'); assert.equal(run.online, true); assert.equal(run.usage.steps, 0);
  assert.equal(run.steps.length, 2); assert.equal(run.steps[0].action, 'work'); assert.equal(run.steps[1].highRisk, true);
  assert.ok(run.grant.expiresAt > f.c.now);
  assert.ok(run.events.some(e => e.type === 'created'));
});

test('离线先拦住：离线不执行不扣预算；恢复在线后重验授权，过期就继续拦住，伙伴延长后才继续', (t) => {
  const f = fixture(t);
  const run = f.store.createRun({ title: '离线闸门', objective: '只回复 OK', steps: ['只回复 OK'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'] }) }, { actor: f.actor });
  const id = run.id, sid = stepOf(run).id;
  // 直接离线调用：不执行、不扣步数
  let r = f.store.beginStep(id, sid, { online: false });
  assert.equal(r.ok, false);
  assert.equal(r.run.status, 'blocked_offline');
  assert.equal(r.run.waiting.kind, 'offline');
  assert.equal(r.run.usage.steps, 0);
  assert.equal(r.run.steps[0].status, 'pending');
  // 恢复在线：清离线等待、状态回到 queued；重验授权后正常开始
  let v = f.store.controlRun(id, 'online', { actor: f.actor });
  assert.equal(v.online, true); assert.equal(v.waiting, null); assert.equal(v.status, 'queued');
  r = f.store.beginStep(id, sid, { online: true });
  assert.equal(r.ok, true); assert.equal(r.run.usage.steps, 1); assert.equal(r.run.status, 'running');
  v = f.store.finishStep(id, sid, { ok: true, resultPreview: 'OK' });
  assert.equal(v.status, 'completed'); assert.ok(v.grant.closedAt);
  // 离线期间授权过期：恢复在线后重新校验 → 继续拦住（不会盲目执行）
  const run2 = f.store.createRun({ title: '离线过期', objective: '只回复 OK', steps: ['只回复 OK'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'] }) });
  f.store.controlRun(run2.id, 'offline', { actor: f.actor });
  f.c.now += 86400_000 + 10; // 超过 expiresAt
  v = f.store.controlRun(run2.id, 'online', { actor: f.actor });
  assert.equal(v.status, 'queued'); // 在线控制只解除离线标记，下一步才重验
  r = f.store.beginStep(run2.id, stepOf(run2).id, { online: true });
  assert.equal(r.ok, false); assert.equal(r.run.status, 'waiting_partner'); assert.equal(r.run.waiting.kind, 'expired'); assert.equal(r.run.usage.steps, 0);
  // 伙伴必须延长到期时间才能继续
  v = f.store.partnerDecision(run2.id, { decision: 'extend', grantPatch: { expiresAt: f.c.now + 86400_000 } }, { actor: f.actor });
  assert.equal(v.status, 'queued'); assert.equal(v.waiting, null); assert.equal(v.grant.extendedCount, 1);
  r = f.store.beginStep(run2.id, stepOf(run2).id, { online: true });
  assert.equal(r.ok, true);
  // control offline 立即把 non-terminal 标成 blocked_offline
  const v2 = f.store.controlRun(run2.id, 'offline', { actor: f.actor });
  assert.equal(v2.online, false); assert.equal(v2.status, 'blocked_offline'); assert.equal(v2.waiting.kind, 'offline');
});

test('预算/时限/截止：触发就停等伙伴；放宽不够仍拦住；足够放宽后继续；完成后关闭授权', (t) => {
  const f = fixture(t);
  const g = grant(f.c.now, { dataScopes: [], allowedActions: ['work'], maxSteps: 1, maxCostCents: 100 });
  const run = f.store.createRun({ title: '步数预算', objective: '两步', steps: ['只回复 STEP1', '只回复 STEP2'], grant: g });
  const id = run.id;
  assert.equal(f.store.beginStep(id, stepOf(run, 0).id).ok, true);
  let v = f.store.finishStep(id, stepOf(run, 0).id, { ok: true, resultPreview: 'STEP1_OK' });
  assert.equal(v.status, 'queued');
  let r = f.store.beginStep(id, stepOf(run, 1).id);
  assert.equal(r.ok, false); assert.equal(r.run.status, 'waiting_partner'); assert.equal(r.run.waiting.kind, 'budget'); assert.equal(r.run.waiting.budget, 'steps');
  assert.equal(r.run.usage.steps, 1);
  assert.throws(() => f.store.partnerDecision(id, { decision: 'extend', grantPatch: { maxSteps: 1 } }, { actor: f.actor }), /仍然被拦住/);
  v = f.store.partnerDecision(id, { decision: 'extend', grantPatch: { maxSteps: 2 } }, { actor: f.actor });
  assert.equal(v.status, 'queued'); assert.equal(v.waiting, null); assert.equal(v.grant.maxSteps, 2);
  assert.equal(f.store.beginStep(id, stepOf(run, 1).id).ok, true);
  v = f.store.finishStep(id, stepOf(run, 1).id, { ok: true, resultPreview: 'STEP2_OK' });
  assert.equal(v.status, 'completed'); assert.ok(v.grant.closedAt);

  // 费用预算：下一步预计花费会超 → 等伙伴；放宽不够仍被拦
  const runCost = f.store.createRun({ title: '费用预算', objective: '付费步骤', steps: [{ instruction: '计算并回复 COST_OK', estimateCostCents: 60 }], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'], maxSteps: 3, maxCostCents: 50 }) });
  r = f.store.beginStep(runCost.id, stepOf(runCost).id);
  assert.equal(r.ok, false); assert.equal(r.run.waiting.kind, 'budget'); assert.equal(r.run.waiting.budget, 'cost'); assert.equal(r.run.waiting.needed, 60);
  assert.throws(() => f.store.partnerDecision(runCost.id, { decision: 'extend', grantPatch: { maxCostCents: 55 } }, { actor: f.actor }), /仍然被拦住/);
  assert.equal(f.store.getRun(runCost.id).waiting.kind, 'budget', '不足的放宽不能清掉等待');
  f.store.partnerDecision(runCost.id, { decision: 'extend', grantPatch: { maxCostCents: 100 } }, { actor: f.actor });
  r = f.store.beginStep(runCost.id, stepOf(runCost).id);
  assert.equal(r.ok, true); assert.equal(r.run.usage.costCents, 60);
  f.store.finishStep(runCost.id, stepOf(runCost).id, { ok: true, resultPreview: 'COST_OK' });

  // 时间预算：第一步开始后计时；消耗完 → 下一步等伙伴延长
  const runTime = f.store.createRun({ title: '时间预算', objective: '两步', steps: ['只回复 T1', '只回复 T2'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'], timeLimitMs: 10_000 }) });
  f.store.beginStep(runTime.id, stepOf(runTime, 0).id);
  f.store.finishStep(runTime.id, stepOf(runTime, 0).id, { ok: true, resultPreview: 'T1' });
  f.c.now += 12_000;
  r = f.store.beginStep(runTime.id, stepOf(runTime, 1).id);
  assert.equal(r.ok, false); assert.equal(r.run.waiting.kind, 'time_limit');
  f.store.partnerDecision(runTime.id, { decision: 'extend', grantPatch: { timeLimitMs: 60_000 } }, { actor: f.actor });
  assert.equal(f.store.beginStep(runTime.id, stepOf(runTime, 1).id).ok, true);
  f.store.finishStep(runTime.id, stepOf(runTime, 1).id, { ok: true, resultPreview: 'T2' });

  // deadline / expiresAt：分别触发并延长
  const runD = f.store.createRun({ title: '截止时限', objective: '一步', steps: ['只回复 D'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'], deadline: f.c.now + 5000 }) });
  f.c.now += 6000;
  r = f.store.beginStep(runD.id, stepOf(runD).id);
  assert.equal(r.ok, false); assert.equal(r.run.waiting.kind, 'deadline');
  f.store.partnerDecision(runD.id, { decision: 'extend', grantPatch: { deadline: f.c.now + 60_000 } }, { actor: f.actor });
  assert.equal(f.store.beginStep(runD.id, stepOf(runD).id).ok, true);
});

test('数据范围/动作范围：越界就停等伙伴授权；补上范围前不会执行', (t) => {
  const f = fixture(t);
  // 自动推断：读取会话记录并搜索网页 → 需要 sessions + network，授权里只有 projects
  const run = f.store.createRun({ title: '数据范围', objective: '读取会话并搜索网页', steps: ['读取会话记录并搜索网页'], grant: grant(f.c.now, { dataScopes: ['projects'], allowedActions: ['work'] }) });
  let r = f.store.beginStep(run.id, stepOf(run).id);
  assert.equal(r.ok, false); assert.equal(r.run.waiting.kind, 'data_scope');
  assert.deepEqual(r.run.waiting.requiredScopes.sort(), ['network', 'sessions']);
  assert.equal(r.run.usage.steps, 0);
  assert.throws(() => f.store.partnerDecision(run.id, { decision: 'extend', grantPatch: { dataScopes: ['projects'] } }, { actor: f.actor }), /仍然被拦住/);
  let v = f.store.partnerDecision(run.id, { decision: 'extend', grantPatch: { dataScopes: ['projects', 'sessions', 'network'] } }, { actor: f.actor });
  assert.deepEqual(v.grant.dataScopes.sort(), ['network', 'projects', 'sessions']);
  r = f.store.beginStep(run.id, stepOf(run).id);
  assert.equal(r.ok, true);
  f.store.finishStep(run.id, stepOf(run).id, { ok: true, resultPreview: 'done' });

  // 动作范围：步骤写文件，授权只允许 work/read → 等伙伴补 write
  const run2 = f.store.createRun({ title: '动作范围', objective: '写文件', steps: [{ instruction: '把结论写入文件', action: 'write', dataScopes: [] }], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work', 'read'] }) });
  r = f.store.beginStep(run2.id, stepOf(run2).id);
  assert.equal(r.ok, false); assert.equal(r.run.waiting.kind, 'action_scope'); assert.equal(r.run.waiting.requiredAction, 'write');
  v = f.store.partnerDecision(run2.id, { decision: 'extend', grantPatch: { allowedActions: ['work', 'read', 'write'] } }, { actor: f.actor });
  assert.equal(v.grant.allowedActions.includes('write'), true);
  assert.equal(f.store.beginStep(run2.id, stepOf(run2).id).ok, true);
});

test('高风险动作：永远停下等伙伴逐次批准；每次批准只用一次；拒绝/停止立即撤回授权', (t) => {
  const f = fixture(t);
  const run = f.store.createRun({ title: '高风险', objective: '发布', steps: ['只回复 PREP', '发布到公众号', '再发布一次通知'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work', 'read', 'write'] }) });
  assert.equal(run.steps[1].action, 'publish'); assert.equal(run.steps[1].highRisk, true);
  let r = f.store.beginStep(run.id, stepOf(run, 0).id);
  assert.equal(r.ok, true); f.store.finishStep(run.id, stepOf(run, 0).id, { ok: true, resultPreview: 'PREP' });
  r = f.store.beginStep(run.id, stepOf(run, 1).id);
  assert.equal(r.ok, false); assert.equal(r.run.waiting.kind, 'high_risk'); assert.equal(r.run.waiting.action, 'publish');
  assert.equal(r.run.usage.steps, 1, '被拦住的高风险步骤不扣步数');
  assert.throws(() => f.store.partnerDecision(run.id, { decision: 'extend', grantPatch: { maxSteps: 5 } }, { actor: f.actor }), /高风险/);
  let v = f.store.partnerDecision(run.id, { decision: 'approve', note: '这次可以发' }, { actor: f.actor });
  assert.equal(v.status, 'queued'); assert.equal(v.approvals.length, 1); assert.equal(v.approvals[0].usedAt, 0);
  r = f.store.beginStep(run.id, stepOf(run, 1).id);
  assert.equal(r.ok, true); assert.ok(r.run.approvals[0].usedAt > 0, '批准只能用一次');
  v = f.store.finishStep(run.id, stepOf(run, 1).id, { ok: true, resultPreview: '已发布' });
  // 第二个高风险步骤没有批准 → 再次停下
  r = f.store.beginStep(run.id, stepOf(run, 2).id);
  assert.equal(r.ok, false); assert.equal(r.run.waiting.kind, 'high_risk'); assert.equal(r.run.waiting.stepId, stepOf(run, 2).id);
  // 拒绝立即取消并撤回
  v = f.store.partnerDecision(run.id, { decision: 'reject', note: '先别发' }, { actor: f.actor });
  assert.equal(v.status, 'cancelled'); assert.ok(v.grant.revokedAt); assert.equal(v.waiting, null);
  assert.equal(f.store.beginStep(run.id, stepOf(run, 2).id).ok, false);
  // 停止也会立即撤回授权
  const run2 = f.store.createRun({ title: '停止', objective: '一步', steps: ['只回复 OK'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'] }) });
  const stopped = f.store.controlRun(run2.id, 'stop', { actor: f.actor });
  assert.equal(stopped.status, 'cancelled'); assert.ok(stopped.grant.revokedAt);
  assert.equal(f.store.beginStep(run2.id, stepOf(run2).id).ok, false);
});

for (const kind of ['expiresAt', 'deadline', 'timeLimitMs', 'stop', 'offline']) {
  test('运行中边界：' + kind + ' 等待回执，迟到的成功不能继续派发', async t => {
    const { store, c } = fixture(t), manager = fakeManager();
    const patch = kind === 'timeLimitMs' ? { timeLimitMs: 12000 }
      : ['deadline', 'expiresAt'].includes(kind) ? { [kind]: c.now + 12000 } : {};
    const { id } = store.createRun({ title: '边界', objective: '整理', steps: ['第一步', '第二步'], grant: grant(c.now, patch) });
    const runner = createAutonomyHostRunner({ store, manager, createSession: async () => 'sid', now: () => c.now });
    let stops = 0;
    manager.stop = rid => { stops++; manager.get(rid).status = 'stopping'; };
    await runner.tick();
    c.now += 11999;
    await runner.tick();
    assert.equal(stops, 0);
    if (kind === 'stop' || kind === 'offline') store.controlRun(id, kind);
    c.now++;
    await runner.tick();
    await runner.tick();
    assert.equal(stops, 1);
    assert.equal(store.getRun(id).status, 'stopping');
    assert.equal(store.getRun(id).finishedAt, 0);
    assert.equal(store.getRun(id).steps[0].status, 'running');
    assert.equal(store.getRun(id).steps[0].stopRequested, true);
    manager.get('run1').status = 'completed';
    await runner.tick();
    await runner.tick();
    assert.equal(store.getRun(id).steps[0].status, 'cancelled');
    assert.equal(store.getRun(id).status, 'cancelled');
    assert.ok(store.getRun(id).grant.closedAt);
    assert.equal(manager.createCount, 1);
  });
}

test('会话创建期间过期，不派发', async t => {
  const { store, c } = fixture(t), manager = fakeManager();
  store.createRun({ title: '等待', objective: '整理', grant: grant(c.now, { expiresAt: c.now + 2000 }) });
  await createAutonomyHostRunner({ store, manager, createSession: async () => { c.now += 2000; return 'sid'; } }).tick();
  assert.equal(manager.createCount, 0);
});

test('普通文本和显式零预估都不能跳过零预算', async t => {
  const { store, c } = fixture(t);
  for (const s of ['整理', { instruction: '整理', estimateCostCents: 0 }]) {
    const { id } = store.createRun({ title: '零预算', objective: '整理', steps: [s], grant: grant(c.now, { maxCostCents: 0 }) });
    assert.equal(store.beginStep(id).waiting?.budget, 'cost');
    assert.equal(store.getRun(id).usage.steps, 0);
  }
});

test('运行中按多轮回报累计费用，与预留取高，达到上限立即停止', async t => {
  const { store, c } = fixture(t), manager = fakeManager();
  let emit;
  manager.subscribe = (_, listener) => { emit = listener; return () => { emit = null; }; };
  const { id } = store.createRun({ title: '费用', objective: '整理', steps: [{ instruction: '整理', estimateCostCents: 10 }], grant: grant(c.now, { maxSteps: 1, maxCostCents: 20 }) });
  const runner = createAutonomyHostRunner({ store, manager, createSession: async () => 'sid' });
  await runner.tick();
  await runner.tick();
  emit({ type: 'usage', data: { cost: 0.04 } });
  assert.equal(store.getRun(id).usage.costCents, 10);
  emit({ type: 'usage', data: { cost: 0.08 } });
  assert.equal(store.getRun(id).usage.costCents, 12);
  emit({ type: 'usage', data: { cost: 0.08 } });
  assert.equal(manager.get('run1').status, 'stopped');
  await runner.tick();
  assert.equal(store.getRun(id).usage.costCents, 20);
  assert.equal(store.getRun(id).status, 'cancelled');
  assert.equal(emit, null);
});

test('一条会话创建未返回时，另一条任务仍可响应伙伴撤回', async t => {
  const { store, c } = fixture(t), manager = fakeManager();
  const input = { title: '等待', objective: '整理', grant: grant(c.now) };
  let release, first = true;
  const runner = createAutonomyHostRunner({ store, manager, createSession: async () => {
    if (first) { first = false; return 'ready'; }
    return new Promise(resolve => { release = resolve; });
  } });
  const { id } = store.createRun(input);
  await runner.tick();
  store.createRun(input);
  const pending = runner.tick();
  store.controlRun(id, 'stop');
  const second = runner.tick();
  const state = manager.get('run1').status;
  release('late');
  await Promise.all([pending, second]);
  assert.equal(state, 'stopped');
});

test('在预算内完成，以执行器时间为准，不受轮询延迟影响', async t => {
  const { store, c } = fixture(t), manager = fakeManager();
  const { id } = store.createRun({ title: '按时', objective: '整理', grant: grant(c.now, { timeLimitMs: 5000 }) });
  const runner = createAutonomyHostRunner({ store, manager, createSession: async () => 'ready' });
  await runner.tick();
  Object.assign(manager.get('run1'), { status: 'completed', completedAt: new Date(c.now + 4300).toISOString() });
  c.now += 5100;
  await runner.tick();
  assert.equal(store.getRun(id).status, 'completed');
});

test('创建会话期间撤回，后续启动失败不能覆盖撤回', async t => {
  const { store, c } = fixture(t), manager = fakeManager();
  const { id } = store.createRun({ title: '撤回', objective: '整理', grant: grant(c.now) });
  const runner = createAutonomyHostRunner({ store, manager, createSession: async () => {
    store.controlRun(id, 'stop');
    throw Error('session failed');
  } });
  await runner.tick();
  assert.equal(store.getRun(id).status, 'cancelled');
  assert.match(store.getRun(id).error, /撤回/);
});

function fakeManager() {
  const runs = new Map(); let createCount = 0;
  return {
    runs, get createCount() { return createCount; },
    create(body) { createCount++; const run = { id: `run${createCount}`, ...body, status: 'running', resultPreview: '' }; runs.set(run.id, run); return run; },
    get(id) { return runs.get(id) || null; },
    stop(id) { const r = runs.get(id); if (r && !['completed', 'failed', 'stopped', 'interrupted'].includes(r.status)) r.status = 'stopped'; return r; },
  };
}

test('host worker：逐步执行、离线不启动、预算停下等伙伴、批准高风险、停止停掉当前 run；重连不重复启动', async (t) => {
  const f = fixture(t);
  const manager = fakeManager(); let sessions = 0;
  const runner = createAutonomyHostRunner({ store: f.store, manager, createSession: async () => `sess-${++sessions}`, getModel: () => ({ provider: 'p', id: 'm' }) });
  // A. 两步正常执行：每次 tick 只推进到下一个新 run；重复 tick 不会重复建 run
  const run = f.store.createRun({ title: '两步执行', objective: '完成两步', steps: ['只回复 ONE', '只回复 TWO'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'], maxSteps: 2 }) });
  await runner.tick();
  let cur = f.store.getRun(run.id);
  assert.equal(cur.status, 'running'); assert.equal(cur.steps[0].status, 'running'); assert.equal(cur.steps[0].runId, 'run1'); assert.equal(cur.sessionId, 'sess-1'); assert.equal(manager.createCount, 1);
  assert.match(manager.runs.get('run1').message, /有边界的自主工作/);
  await runner.tick();
  assert.equal(manager.createCount, 1, 'step 运行中重复 tick 不新建');
  manager.runs.get('run1').status = 'completed'; manager.runs.get('run1').resultPreview = 'ONE_OK';
  await runner.tick();
  cur = f.store.getRun(run.id);
  assert.equal(cur.steps[0].status, 'done'); assert.equal(cur.steps[0].resultPreview, 'ONE_OK'); assert.equal(cur.steps[1].status, 'pending'); assert.equal(cur.status, 'queued');
  await runner.tick();
  cur = f.store.getRun(run.id);
  assert.equal(cur.steps[1].status, 'running'); assert.equal(cur.steps[1].runId, 'run2'); assert.equal(manager.createCount, 2);
  manager.runs.get('run2').status = 'completed'; manager.runs.get('run2').resultPreview = 'TWO_OK';
  await runner.tick();
  cur = f.store.getRun(run.id);
  assert.equal(cur.status, 'completed'); assert.equal(cur.steps[1].status, 'done'); assert.equal(manager.createCount, 2);
  await runner.tick(); assert.equal(manager.createCount, 2);

  // B. 离线先拦住：离线状态 worker 不创建 run
  const runOff = f.store.createRun({ title: '离线', objective: '只回复 OFF', steps: ['只回复 OFF'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'] }) });
  f.store.controlRun(runOff.id, 'offline', { actor: f.actor });
  const before = manager.createCount;
  await runner.tick();
  cur = f.store.getRun(runOff.id);
  assert.equal(cur.status, 'blocked_offline'); assert.equal(manager.createCount, before);
  f.store.controlRun(runOff.id, 'online', { actor: f.actor });
  await runner.tick();
  cur = f.store.getRun(runOff.id);
  assert.equal(cur.steps[0].status, 'running'); assert.equal(manager.createCount, before + 1);
  manager.runs.get(cur.steps[0].runId).status = 'completed'; manager.runs.get(cur.steps[0].runId).resultPreview = 'OFF_OK';
  await runner.tick(); assert.equal(f.store.getRun(runOff.id).status, 'completed');

  // C. 步数预算：做完第一步后，下一步被闸拦住 → worker 不创建新 run；伙伴放宽后才创建
  const runB = f.store.createRun({ title: '预算停下', objective: '两步预算', steps: ['只回复 B1', '只回复 B2'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'], maxSteps: 1 }) });
  await runner.tick(); let c = f.store.getRun(runB.id); const r1 = c.steps[0].runId;
  manager.runs.get(r1).status = 'completed'; manager.runs.get(r1).resultPreview = 'B1';
  await runner.tick(); await runner.tick(); // 完成第一步 + 下一步过闸被拦
  c = f.store.getRun(runB.id);
  assert.equal(c.steps[0].status, 'done'); assert.equal(c.status, 'waiting_partner'); assert.equal(c.waiting.kind, 'budget');
  const beforeB = manager.createCount;
  await runner.tick(); // 等伙伴时不绕过
  assert.equal(manager.createCount, beforeB);
  f.store.partnerDecision(runB.id, { decision: 'extend', grantPatch: { maxSteps: 2 } }, { actor: f.actor });
  await runner.tick();
  c = f.store.getRun(runB.id);
  assert.equal(c.status, 'running'); assert.equal(c.steps[1].status, 'running'); assert.equal(manager.createCount, beforeB + 1);
  manager.runs.get(c.steps[1].runId).status = 'completed'; manager.runs.get(c.steps[1].runId).resultPreview = 'B2';
  await runner.tick(); assert.equal(f.store.getRun(runB.id).status, 'completed');

  // D. 高风险：worker 停下不执行；批准后才创建 run
  const runH = f.store.createRun({ title: '高风险', objective: '发布', steps: ['发布到公众号'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'] }) });
  const beforeH = manager.createCount;
  await runner.tick();
  let h = f.store.getRun(runH.id);
  assert.equal(h.status, 'waiting_partner'); assert.equal(h.waiting.kind, 'high_risk'); assert.equal(manager.createCount, beforeH);
  f.store.partnerDecision(runH.id, { decision: 'approve' }, { actor: f.actor });
  await runner.tick();
  h = f.store.getRun(runH.id);
  assert.equal(h.steps[0].status, 'running'); assert.equal(manager.createCount, beforeH + 1);

  // E. 停止：撤回授权 + worker 把正在跑的 run 停掉
  const runS = f.store.createRun({ title: '停止', objective: '长任务', steps: ['只回复 S'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'] }) });
  await runner.tick();
  let s = f.store.getRun(runS.id); const srun = s.steps[0].runId;
  f.store.controlRun(runS.id, 'stop', { actor: f.actor });
  await runner.tick();
  s = f.store.getRun(runS.id);
  assert.equal(s.status, 'cancelled'); assert.ok(s.grant.revokedAt); assert.equal(manager.runs.get(srun).status, 'stopped');
  assert.equal(s.steps[0].status, 'cancelled');
});

test('API 路由：立项/列表/详情/离线与恢复/伙伴放宽/停止；缺授权 400', async (t) => {
  const f = fixture(t);
  const routes = createBoundedAutonomyRoutes({
    store: f.store, json: (res, status, body) => { res.status = status; res.body = body; }, readBody: async req => req.body || {},
    actorOf: req => req.actor || f.actor, kick: () => {},
  });
  async function call(method, pathname, body = {}) {
    for (const [m, pattern, handler] of routes) {
      if (m !== method) continue;
      const match = typeof pattern === 'string' ? (pattern === pathname ? [] : null) : pattern.exec(pathname);
      if (!match) continue;
      const res = {};
      await handler(res, { body }, { searchParams: new URLSearchParams() }, match);
      return { status: res.status, body: res.body };
    }
    throw new Error(`no route ${method} ${pathname}`);
  }
  let r = await call('GET', '/api/autonomy/runs');
  assert.equal(r.status, 200); assert.ok(Array.isArray(r.body.items)); assert.ok(r.body.limits.highRiskActions.includes('publish'));
  r = await call('POST', '/api/autonomy/runs', { title: 'x', objective: 'y', steps: ['只回复 OK'] });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/autonomy/runs', { title: 'API 项目', objective: '只回复 OK', steps: ['只回复 OK'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'], maxSteps: 1 }) });
  assert.equal(r.status, 200); const id = r.body.run.id; assert.equal(r.body.run.status, 'queued');
  r = await call('GET', `/api/autonomy/runs/${id}`); assert.equal(r.body.run.id, id);
  r = await call('POST', `/api/autonomy/runs/${id}/control`, { action: 'offline' }); assert.equal(r.body.run.status, 'blocked_offline');
  r = await call('POST', `/api/autonomy/runs/${id}/partner`, { decision: 'approve' }); assert.equal(r.status, 409, '离线等待不能靠伙伴批准绕过');
  r = await call('POST', `/api/autonomy/runs/${id}/control`, { action: 'online' }); assert.equal(r.body.run.status, 'queued');
  r = await call('POST', `/api/autonomy/runs/${id}/control`, { action: 'stop' }); assert.equal(r.body.run.status, 'cancelled'); assert.ok(r.body.run.grant.revokedAt);
  // 预算等待 → 伙伴 extend 走通
  const run2 = f.store.createRun({ title: 'API 预算', objective: '两步', steps: ['A', 'B'], grant: grant(f.c.now, { dataScopes: [], allowedActions: ['work'], maxSteps: 1 }) });
  f.store.beginStep(run2.id, stepOf(run2, 0).id); f.store.finishStep(run2.id, stepOf(run2, 0).id, { ok: true, resultPreview: 'A' });
  r = await call('GET', '/api/autonomy/runs'); assert.equal(r.status, 200);
  f.store.beginStep(run2.id, stepOf(run2, 1).id);
  r = await call('POST', `/api/autonomy/runs/${run2.id}/partner`, { decision: 'extend', grantPatch: { maxSteps: 2 } });
  assert.equal(r.status, 200); assert.equal(r.body.run.status, 'queued'); assert.equal(r.body.run.grant.maxSteps, 2);
});

test('接线契约：server/worker/前端自主工作页与导航/提示文案存在', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const server = read('../../server.mjs');
  for (const s of ['createAutonomyStore', 'createAutonomyHostRunner', 'createBoundedAutonomyRoutes', 'createBoundedAutonomyRoutes({ store: autonomyStore']) assert.ok(server.includes(s), s);
  const eng = read('../../engine/bounded-autonomy.mjs');
  for (const s of ['AUTONOMY_HIGH_RISK_ACTIONS', 'AUTONOMY_DATA_SCOPES', 'blocked_offline', 'waiting_partner', 'maxCostCents', 'high_risk', 'time_limit', 'dataScopes', 'auth_unavailable']) assert.ok(eng.includes(s), s);
  const ui = read('../../frontend/src/pages/Autonomy.tsx');
  for (const s of ['目标与有效授权一起立项', '离线先拦住', '等伙伴', '预算', '时限', '数据范围', '高风险动作', '批准本次高风险动作', '放宽所需边界']) assert.ok(ui.includes(s), s);
  const nav = read('../../frontend/src/nav.ts');
  assert.ok(nav.includes("autonomy: '自主工作'") && nav.includes("'autonomy'"));
  const api = read('../../frontend/src/api.ts');
  assert.ok(api.includes('export const AutonomyApi') && api.includes('/api/autonomy/runs'));
  const labels = read('../../engine/route-labels.mjs');
  assert.ok(labels.includes('autonomy: "自主工作"'));
});
