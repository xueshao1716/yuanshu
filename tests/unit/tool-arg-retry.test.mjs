import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { summarizeSchema, argsErrorText, unknownToolText, toolNameList, validateToolArgs } from '../../engine/tool-schema.mjs';

// 2026-12-13：工具参数非法 → 带着具体原因回灌重试，而不是整轮失败。
// 借鉴 DSH 0.3.0「遇到无效工具参数时会重试请求，并继续当前回合」。
// 元枢底层本来就有 schema 校验，缺的是三件：未知工具、字段形状提示、重试计数。

const READ = {
  type: 'object',
  required: ['path'],
  properties: { path: { type: 'string' }, limit: { type: 'number' }, mode: { type: 'string', enum: ['a', 'b'] } },
};

test('summarizeSchema 给出必填/可选与类型——模型改参数时真正需要的信息', () => {
  const s = summarizeSchema(READ);
  assert.match(s, /必填：path\(string\)/);
  assert.match(s, /可选：limit\(number\)/);
  assert.match(s, /mode\(string\)/);
});

test('summarizeSchema 对空/坏 schema 返回空串，不抛', () => {
  assert.equal(summarizeSchema(null), '');
  assert.equal(summarizeSchema({}), '');
});

test('参数错误文案带上"该工具的参数形状"', () => {
  const r = validateToolArgs(READ, { limit: 10 });   // 缺 path
  assert.equal(r.ok, false);
  const text = argsErrorText('read', r.errors, READ);
  assert.match(text, /path 为必填/);
  assert.match(text, /该工具的参数形状：必填：path\(string\)/);
  assert.match(text, /只重发这一个调用/, '要求只重发这一个调用');
  assert.match(text, /不要改调别的工具/);
});

test('类型不符的报错具体到"应为 number，实际是 string"', () => {
  const r = validateToolArgs(READ, { path: 'x', limit: 'ten' });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => /limit 应为 number，实际是 string/.test(e)), JSON.stringify(r.errors));
});

test('未知工具文案列出可用工具，并且不算失败', () => {
  const text = unknownToolText('reed', ['read', 'write', 'bash']);
  assert.match(text, /没有名为 reed 的工具/);
  assert.match(text, /可用的是：read、write、bash/);
  assert.match(text, /不要自造工具名/);
});

test('工具多于 20 个时截断并注明总数', () => {
  const names = Array.from({ length: 30 }, (_, i) => `t${i}`);
  const text = unknownToolText('nope', names);
  assert.match(text, /共 30 个/);
  assert.equal(text.includes('t25'), false, '只展示前 20 个');
});

test('toolNameList 连没有 parameters 的工具也收（未知判定要准）', () => {
  const defs = [
    { type: 'function', function: { name: 'a', parameters: { type: 'object' } } },
    { type: 'function', function: { name: 'b' } },
    'c',
  ];
  assert.deepEqual(toolNameList(defs), ['a', 'b']);
});

test('接线契约：未知工具与参数重试都走 execute，且带 [tool-retry] 观测', () => {
  const src = fs.readFileSync(new URL('../../engine/yuanshu-loop.mjs', import.meta.url), 'utf8');
  assert.match(src, /unknownToolText\(name, knownNames\)/);
  assert.match(src, /\[tool-retry\] tool=\$\{name\} reason=invalid_args attempt=\$\{tried\}/);
  assert.match(src, /该工具本轮已重试过 1 次仍不合法/, '第二次要明确叫停同一调用');
  // 参数非法只能返回 tool 结果（isError），不能在这里抛错中断整轮
  const seg = src.slice(src.indexOf('if (!checked.ok) {'), src.indexOf('const pd = policyDecide'));
  assert.equal(/throw\s/.test(seg), false, '参数非法不应抛错');
  assert.match(seg, /isError: true/);
});
