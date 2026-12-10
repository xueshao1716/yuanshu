import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSop, validateSop, findCycle, describeSop, isDefaultEdge } from '../../engine/sop/model.mjs';

// 2026-12-10：流程定义的数据模型与校验。
// 设计参考 OpenBMB/StaffDeck（Apache-2.0）的"字段极少"哲学后独立实现（Python → Node）。

const good = () => ({
  sopId: 'demo', name: '示例', version: '1.0.0',
  startId: 'a', endIds: ['c'],
  nodes: [
    { id: 'a', kind: 'collect', name: 'A', instruction: '做 A', actions: ['continue'] },
    { id: 'b', kind: 'act', name: 'B', instruction: '做 B', actions: ['continue'] },
    { id: 'c', kind: 'reply', name: 'C', instruction: '收尾', actions: ['reply'] },
  ],
  edges: [
    { from: 'a', to: 'b', when: '', label: '默认' },
    { from: 'b', to: 'c', when: '完成', label: '完成' },
  ],
});

test('合法流程校验通过，且给出人话摘要', () => {
  const r = validateSop(good());
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  const d = describeSop(r.sop);
  assert.equal(d.nodes, 3);
  assert.equal(d.edges, 2);
  assert.deepEqual(d.ends, ['c']);
});

test('节点 id 重复 / 起点不存在 / 终点不存在 都会被拦', () => {
  const s = good();
  s.nodes.push({ id: 'a', instruction: '重复' });
  let r = validateSop(s);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('节点 id 重复')));

  const s2 = good(); s2.startId = 'ghost';
  r = validateSop(s2);
  assert.ok(r.errors.some((e) => e.includes('startId 指向不存在的节点')));

  const s3 = good(); s3.endIds = ['nope'];
  r = validateSop(s3);
  assert.ok(r.errors.some((e) => e.includes('endIds 指向不存在的节点')));
});

test('边指向不存在的节点会被拦', () => {
  const s = good();
  s.edges.push({ from: 'b', to: 'ghost', when: 'x' });
  const r = validateSop(s);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('边的终点不存在')));
});

test('非终点没有出边 → 流程会卡死，必须报错', () => {
  const s = good();
  s.edges = s.edges.filter((e) => e.from !== 'a');
  const r = validateSop(s);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('没有出边')));
});

test('终点不可达 → 报错（这是最常见的生成错误）', () => {
  const s = good();
  // b 只有到 c 的边被删掉后，从 a 只能到 b，终点 c 不可达
  s.edges = [{ from: 'a', to: 'b', when: '' }];
  const r = validateSop(s);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('不可达')), JSON.stringify(r.errors));
});

test('多条出边但没有默认出口 → 只警告不拦（执行时完全依赖模型选边）', () => {
  const s = good();
  // 把 a 的默认边改成带条件，制造"两条都要模型判断"的局面
  s.edges = s.edges.map((e) => (e.from === 'a' ? { ...e, when: '走常规' } : e));
  s.edges.push({ from: 'a', to: 'c', when: '跳过', priority: 1 });
  const r = validateSop(s);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.ok(r.warnings.some((w) => w.includes('没有默认出口')), JSON.stringify(r.warnings));
});

test('有默认出口时不再警告', () => {
  const s = good();
  s.edges.push({ from: 'a', to: 'c', when: 'default', priority: 1 });
  const r = validateSop(s);
  assert.equal(r.warnings.some((w) => w.includes('没有默认出口')), false);
});

test('环能被找到（回退合法，但要提示）', () => {
  const s = good();
  s.edges.push({ from: 'b', to: 'a', when: '退回', priority: 5 });
  const cyc = findCycle(normalizeSop(s));
  assert.ok(Array.isArray(cyc));
  assert.ok(cyc.length >= 2);
  const r = validateSop(s);
  assert.ok(r.warnings.some((w) => w.includes('存在环')));
});

test('默认出口判定认中文与空串', () => {
  for (const w of ['', 'default', 'else', '默认', '其他', '其它', ' DEFAULT ']) {
    assert.equal(isDefaultEdge({ when: w }), true, w);
  }
  for (const w of ['需要外部商品数据', '复核通过', 'user wants human']) {
    assert.equal(isDefaultEdge({ when: w }), false, w);
  }
});

test('规范化会补 id、过滤非法 kind 与 action、去空白', () => {
  const sop = normalizeSop({
    nodes: [{ name: '无 id 节点', kind: '不存在的类型', actions: ['continue', '瞎写'] }],
    edges: [{ from: ' n1 ', to: 'n1', when: '  ' }],
  });
  assert.equal(sop.nodes[0].id, 'n1');
  assert.equal(sop.nodes[0].kind, 'collect');
  assert.deepEqual(sop.nodes[0].actions, ['continue']);
  assert.equal(sop.startId, 'n1');
  assert.equal(sop.edges[0].when, '');
});

test('子流程节点缺少 subSopId 会被拦', () => {
  const s = good();
  s.nodes.push({ id: 'sub1', kind: 'sub', instruction: '调用子流程' });
  s.edges.push({ from: 'b', to: 'sub1', when: 'x' });
  const r = validateSop(s);
  assert.ok(r.errors.some((e) => e.includes('缺少 subSopId')));
});
