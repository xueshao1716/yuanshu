import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSop, validateSop } from '../../engine/sop/model.mjs';
import { allowedNext, defaultNext, checkTransition, findHandoffNode, isTerminal, walkDefaults, renderPath, nodeById } from '../../engine/sop/graph.mjs';

// 2026-12-10：图的纯函数层。执行器靠这里的 allowedNext() 给模型划边界，
// 靠 checkTransition() 当硬闸门——StaffDeck 实测过 355 事件里 21 次失败有 17 次是模型盲猜非法下一步。

const sop = () => normalizeSop({
  sopId: 'g', startId: 'a', endIds: ['e'],
  nodes: [
    { id: 'a', instruction: 'A', actions: ['continue'] },
    { id: 'b', instruction: 'B' },
    { id: 'c', instruction: 'C' },
    { id: 'h', kind: 'handoff', instruction: '转人工', assignee: 'boss' },
    { id: 'e', kind: 'reply', instruction: '结束' },
  ],
  edges: [
    { from: 'a', to: 'b', when: '', priority: 0 },
    { from: 'a', to: 'c', when: '需要另一条路', priority: 1 },
    { from: 'a', to: 'h', when: '用户要人工', priority: 2 },
    { from: 'b', to: 'e', when: '', priority: 0 },
    { from: 'c', to: 'e', when: '', priority: 0 },
    { from: 'h', to: 'e', when: '', priority: 0 },
  ],
});

test('allowedNext 按 priority 升序列出全部出口', () => {
  const list = allowedNext(sop(), 'a');
  assert.deepEqual(list.map((x) => x.nextId), ['b', 'c', 'h']);
  assert.equal(list[0].isDefault, true);
  assert.equal(list[1].isDefault, false);
});

test('多条出边且有唯一默认出口时，defaultNext 给出默认；无默认则 null', () => {
  const s = sop();
  assert.equal(defaultNext(s, 'a'), 'b');
  const noDefault = normalizeSop({
    startId: 'x', endIds: ['y'],
    nodes: [{ id: 'x', instruction: 'x' }, { id: 'y', kind: 'reply', instruction: 'y' }, { id: 'z', instruction: 'z' }],
    edges: [{ from: 'x', to: 'y', when: '条件一' }, { from: 'x', to: 'z', when: '条件二' }, { from: 'z', to: 'y', when: '' }],
  });
  assert.equal(defaultNext(noDefault, 'x'), null);
});

test('checkTransition 只放行合法转移，非法时带回合法集合', () => {
  const s = sop();
  assert.equal(checkTransition(s, 'a', 'b').ok, true);
  const bad = checkTransition(s, 'a', 'e');
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.allowed, ['b', 'c', 'h'], '必须先告诉模型"合法的是哪些"');
  assert.equal(checkTransition(s, 'ghost', 'b').ok, false);
  assert.equal(checkTransition(s, 'a', '').ok, false);
});

test('isTerminal 只认 endIds', () => {
  const s = sop();
  assert.equal(isTerminal(s, 'e'), true);
  assert.equal(isTerminal(s, 'a'), false);
});

test('findHandoffNode 能沿边找到最近的人工节点', () => {
  const s = sop();
  assert.equal(findHandoffNode(s, 'a'), 'h', 'a 直接有 handoff 出口');
  assert.equal(findHandoffNode(s, 'h'), 'h', '自己就是 handoff');
  // b 只能到 e，没有 handoff
  assert.equal(findHandoffNode(s, 'b'), null);
});

test('多个同距离 handoff 候选时返回 null——不猜', () => {
  const s = normalizeSop({
    startId: 'a', endIds: ['e'],
    nodes: [
      { id: 'a', instruction: 'a' },
      { id: 'h1', kind: 'handoff', instruction: 'h1' },
      { id: 'h2', kind: 'handoff', instruction: 'h2' },
      { id: 'e', kind: 'reply', instruction: 'e' },
    ],
    edges: [
      { from: 'a', to: 'h1', when: '一' },
      { from: 'a', to: 'h2', when: '二' },
      { from: 'h1', to: 'e', when: '' },
      { from: 'h2', to: 'e', when: '' },
    ],
  });
  assert.equal(findHandoffNode(s, 'a'), null);
});

test('walkDefaults 沿默认出口走到底；遇到需要判断的分岔就停', () => {
  const s = sop();
  const path = walkDefaults(s);
  // a 有默认出口 b，b 只有一条到 e
  assert.deepEqual(path.map((p) => p.id), ['a', 'b', 'e']);
  assert.equal(path.at(-1).terminal, true);
});

test('renderPath 给出人类可读的一行', () => {
  const s = sop();
  const line = renderPath(s);
  assert.match(line, /a → b → e◎/);
});

test('校验通过的真实图不会出现"卡死"错误', () => {
  const r = validateSop(sop());
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.ok(nodeById(r.sop, 'h').kind === 'handoff');
});
