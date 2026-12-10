import test from 'node:test';
import assert from 'node:assert/strict';
import { teamPipelineToSop } from '../../engine/sop/from-team.mjs';
import { validateSop } from '../../engine/sop/model.mjs';
import { walkDefaults, allowedNext, checkTransition, findHandoffNode } from '../../engine/sop/graph.mjs';

// 2026-12-10：把天团那条写死的六步流水线导出成 SOP 数据。
// 目的：先证明"图"能表达现有行为，再谈自然语言生成——顺序反了会在没有对照物时设计 schema。

test('导出的 SOP 通过校验', () => {
  const r = validateSop(teamPipelineToSop());
  assert.equal(r.ok, true, JSON.stringify(r.errors));
});

test('节点覆盖老的四个阶段 + 修订 + 终审 + 交付', () => {
  const sop = teamPipelineToSop();
  const names = sop.nodes.map((n) => n.name);
  for (const need of ['IDEA', 'CHALLENGE', 'EXEC', 'REVIEW', 'EXEC修订', '交付']) {
    assert.ok(names.includes(need), `缺节点 ${need}`);
  }
});

test('graph 走默认出口：IDEA→CHALLENGE→EXEC→REVIEW，在复核处分岔停下', () => {
  const sop = teamPipelineToSop();
  const path = walkDefaults(sop);
  // review1 有两条出边（通过 / 修订），两条都带条件文本、没有空串默认边，
  // 所以 walkDefaults 停在 review1，并追加一条"这里需要模型判断"的说明。
  const ids = path.map((p) => p.id).filter(Boolean);
  assert.deepEqual(ids, ['idea', 'challenge', 'exec', 'review1']);
  assert.ok(path.some((p) => !p.id && String(p.note || '').includes('需要模型判断')));
});

test('复核节点给出两条合法出口，且能区分通过/修订', () => {
  const sop = teamPipelineToSop();
  const outs = allowedNext(sop, 'review1');
  assert.equal(outs.length, 2);
  assert.deepEqual(outs.map((o) => o.nextId).sort(), ['done', 'revise']);
  assert.ok(outs.some((o) => o.when.includes('通过')));
  assert.ok(outs.some((o) => o.when.includes('不通过')));
});

test('非法跳转被闸门拦下并带回合法集合', () => {
  const sop = teamPipelineToSop();
  const bad = checkTransition(sop, 'idea', 'done');
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.allowed, ['challenge']);
});

test('修订路径：revise → review2 → done 都合法', () => {
  const sop = teamPipelineToSop();
  assert.equal(checkTransition(sop, 'review1', 'revise').ok, true);
  assert.equal(checkTransition(sop, 'revise', 'review2').ok, true);
  assert.equal(checkTransition(sop, 'review2', 'done').ok, true);
});

test('末尾收尾在 done；没有多余出边', () => {
  const sop = teamPipelineToSop();
  assert.deepEqual(sop.endIds, ['done']);
  assert.equal(allowedNext(sop, 'done').length, 0);
});

test('导出不依赖外部状态：两次调用结构相同但互不共享引用', () => {
  const a = teamPipelineToSop();
  const b = teamPipelineToSop();
  assert.deepEqual(a, b);
  a.nodes[0].name = '改坏了';
  assert.notEqual(teamPipelineToSop().nodes[0].name, '改坏了');
});

test('流水线里没有人工节点时，findHandoffNode 返回 null（如实反映现状）', () => {
  const sop = teamPipelineToSop();
  assert.equal(findHandoffNode(sop, 'exec'), null, '现在是写死流水线，没人接人工');
});
