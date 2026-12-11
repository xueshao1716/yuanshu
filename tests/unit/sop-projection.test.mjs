import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  projectNodeContext, summarizePrior, renderProjection, DEFAULT_PROJECTION_BUDGET,
} from '../../engine/sop/projection.mjs';

// 2026-12-10：上下文投影（engine/sop/projection.mjs）。
// 目标不是"压得越短越好"，而是**只给当前这步需要的东西**：
//   当前节点 instruction + 合法下一步（含中文 condition）+ 已收集 slots 的摘要。
// 超预算时的裁剪顺序是硬约定：先砍最老的参考材料 → 再砍低价值字段 → 最后才动
// 高价值字段/指令。每次砍都写进 notes，排查"它为什么忘了"时直接看 notes。

const node = (id, instruction, expects = []) => ({ id, kind: 'act', name: `节点-${id}`, instruction, expects });

const big = (text, times) => text.repeat(times);

test('只给当前节点：instruction/expects 来自本节点，不含图里其他节点的内容', () => {
  const p = projectNodeContext({
    node: node('exec', '按方案写完整正文。', ['完整正文']),
    allowed: [{ nextId: 'review1', when: '', isDefault: true }],
    slots: {},
  });
  assert.equal(p.instruction, '按方案写完整正文。');
  assert.deepEqual(p.expects, ['完整正文']);
  assert.deepEqual(p.allowed.map((a) => a.nextId), ['review1']);
  assert.equal(p.text.includes('节点-instruction-should-not-appear'), false);
  assert.match(p.text, /按方案写完整正文/);
  assert.match(p.text, /完整正文/);
  assert.equal(typeof p.text, 'string');
  assert.equal(p.chars, p.text.length, 'chars 就是实际塞进提示的长度');
});

test('合法下一步带中文 condition 与默认出口标记，模型不需要猜', () => {
  const p = projectNodeContext({
    node: node('review', '判断是否可交付。'),
    allowed: [
      { nextId: 'done', when: '复核通过', isDefault: true, label: '通过' },
      { nextId: 'revise', when: '复核不通过且存在可执行修订项' },
    ],
    slots: {},
  });
  assert.match(p.text, /done（条件：复核通过）\s*\[默认出口\]/);
  assert.match(p.text, /revise（条件：复核不通过且存在可执行修订项）/);
  assert.deepEqual(p.allowed.map((a) => a.nextId), ['done', 'revise']);
});

test('已收集 slots 进 known 摘要：短值原样保留，参考材料单独汇总', () => {
  const p = projectNodeContext({
    node: node('exec', '按方案成稿。'),
    allowed: [{ nextId: 'review1', when: '' }],
    slots: { 预算: 300, 渠道: '探店', prior: ['方向一：先做三期', '质疑：预算要写死'] },
  });
  assert.equal(p.known['预算'], '300');
  assert.equal(p.known['渠道'], '探店');
  assert.match(p.known.prior, /方向一：先做三期/);
  assert.match(p.known.prior, /质疑：预算要写死/);
  assert.match(p.text, /预算：300/);
  assert.match(p.text, /渠道：探店/);
});

test('超预算先砍最老的参考材料：最老那条消失，最新的还在，notes 记下 index', () => {
  const slots = {
    prior: ['最早的参考材料XYZ', '较新的参考材料ABC'],
    预算: '300 元',
  };
  const args = { node: node('exec', '按参考材料成稿。'), allowed: [{ nextId: 'review1', when: '' }], slots };
  const full = projectNodeContext({ ...args, budgetChars: 100000 });
  assert.equal(full.notes.length, 0, '预算充足时不该有任何裁剪');
  assert.match(full.text, /最早的参考材料XYZ/);
  const squeezed = projectNodeContext({ ...args, budgetChars: full.chars - 5 });
  assert.ok(squeezed.chars <= full.chars - 5, '小预算必须真的压到预算内');
  assert.equal(squeezed.text.includes('最早的参考材料XYZ'), false, '最老的参考材料先被砍');
  assert.match(squeezed.text, /较新的参考材料ABC/, '最新的参考材料要保住');
  const drop = squeezed.notes.find((n) => n.action === 'drop_reference');
  assert.ok(drop, 'notes 里要能查到砍的是参考材料');
  assert.equal(drop.index, 0, '砍的必须是最老的（index 0）');
  assert.ok(drop.chars > 0);
});

test('参考材料砍完才砍低价值字段：高价值 draft 不先动', () => {
  const draft = big('核心正文', 40);
  const slots = {
    prior: ['参考一'.repeat(30), '参考二'.repeat(30)],
    临时备注: big('低价值', 200),
    draft,
  };
  const args = { node: node('revise', '按修订清单改正文。'), allowed: [{ nextId: 'review2', when: '' }], slots };
  const full = projectNodeContext({ ...args, budgetChars: 100000 });
  assert.equal(full.notes.length, 0);
  const squeezed = projectNodeContext({ ...args, budgetChars: Math.floor(full.chars / 2) });
  assert.ok(squeezed.chars <= Math.floor(full.chars / 2));
  assert.equal(squeezed.text.includes('参考一'), false, '参考材料先被砍光');
  assert.equal(squeezed.known['临时备注'], undefined, '低价值字段随后被砍');
  assert.equal(squeezed.known.draft, draft, 'draft 是高价值字段，预算够时原样保留');
  const actions = squeezed.notes.map((n) => n.action);
  assert.ok(actions.includes('drop_slot'));
  assert.ok(actions.lastIndexOf('drop_reference') < actions.indexOf('drop_slot'), '裁剪顺序：参考材料 → 低价值字段');
});

test('预算极小时 notes 逐条记录砍了什么（字段/长度/原因），便于排查忘事', () => {
  const p = projectNodeContext({
    node: node('exec', '写正文。'),
    allowed: [{ nextId: 'review1', when: '' }],
    slots: { prior: ['参考'.repeat(200)], 临时备注: '低价值'.repeat(100) },
    budgetChars: 220,
  });
  assert.ok(p.chars <= 220, `投影必须 ≤ 220，实际 ${p.chars}`);
  assert.ok(p.notes.length > 0);
  for (const note of p.notes) {
    assert.ok(['drop_reference', 'drop_slot', 'truncate_field', 'truncate_instruction', 'clamp', 'summarize'].includes(note.action));
    assert.equal(typeof note.reason, 'string');
    assert.ok(note.reason.length > 0, '每条裁剪都要能解释为什么');
    assert.ok(Number.isFinite(note.chars));
  }
});

test('投影长度永远 ≤ budget（含超长 instruction / 超长 allowed 条件）', () => {
  for (const budget of [120, 300, 1200, 4000, DEFAULT_PROJECTION_BUDGET]) {
    const p = projectNodeContext({
      node: node('exec', big('很长的指令', 200), Array.from({ length: 12 }, (_, i) => `产出${i}`)),
      allowed: [
        { nextId: 'review1', when: big('很长的条件', 30), isDefault: true },
        { nextId: 'handoff', when: big('另一个很长的条件', 30) },
      ],
      slots: { prior: [big('参考材料', 500)], draft: big('草稿', 500), 备注: 'x'.repeat(300) },
      budgetChars: budget,
    });
    assert.ok(p.chars <= budget, `budget=${budget} 时投影 ${p.chars} 超了`);
    assert.equal(p.chars, p.text.length);
  }
});

test('summarizePrior 保留首尾，中间标注省略字数，且不超过 maxChars', () => {
  const prior = ['开头标记HEAD', '中间'.repeat(2000), '结尾标记TAIL'];
  const out = summarizePrior(prior, { maxChars: 200 });
  assert.ok(out.length <= 200, `实际 ${out.length}`);
  assert.match(out, /开头标记HEAD/, '头部要留');
  assert.match(out, /结尾标记TAIL/, '尾部要留');
  assert.match(out, /省略 \d+ 字/);
  const omitted = Number(/省略 (\d+) 字/.exec(out)[1]);
  assert.ok(omitted > 1000, '省略字数要把中间大段算进去');
});

test('summarizePrior 空输入/短输入原样返回', () => {
  assert.equal(summarizePrior([]), '');
  assert.equal(summarizePrior(['a', 'b'], { maxChars: 100 }), 'a\n\nb');
  assert.equal(summarizePrior('单段参考', { maxChars: 100 }), '单段参考');
});

test('确定性：同样输入两次结果完全一致（纯函数，无时钟/无随机）', () => {
  const args = {
    node: node('exec', '写正文。'), allowed: [{ nextId: 'review1', when: '' }],
    slots: { prior: ['甲'.repeat(50), '乙'.repeat(50)], draft: '草稿'.repeat(50) }, budgetChars: 200,
  };
  const a = projectNodeContext(args);
  const b = projectNodeContext(args);
  assert.deepEqual(a, b);
  assert.equal(renderProjection(a), a.text);
});

test('projection 模块零 IO：不 import node:fs / 不发网络 / 不读时钟', () => {
  const source = readFileSync(fileURLToPath(new URL('../../engine/sop/projection.mjs', import.meta.url)), 'utf8');
  const imports = [...source.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
  assert.deepEqual(imports, [], '投影层不依赖任何模块');
  assert.doesNotMatch(source, /\bfetch\s*\(/);
  assert.doesNotMatch(source, /node:(fs|net|http|https|child_process)/);
  assert.doesNotMatch(source, /Date\.now\(|new Date\(/);
});
