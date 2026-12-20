import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSlice, READ_MAX_CHARS } from '../../engine/read-slice.mjs';
import { detectDrift } from '../../engine/watchdog-drift.mjs';

// 2026-12-20 晚报误报复盘：
// ① read 静默截断 10MB 动作审计.jsonl 只给前 50k 字符 → 模型误以为审计停在 10-30；现在必须带截断提示，并支持 tail/offset/limit。
// ② read 猜不存在的材料路径 5 次 → 看门狗当「read 连续失败」报警；缺文件/目录这类探索未命中不算跑偏。

test('短文件默认完整返回；tail 取最后 N 行，offset/limit 按行号切片', () => {
  const text = 'l1\nl2\nl3\nl4\nl5';
  const full = readSlice(text);
  assert.equal(full.text, text); assert.equal(full.truncated, false); assert.equal(full.totalLines, 5);
  assert.equal(readSlice(text, { tail: 2 }).text, 'l4\nl5');
  assert.equal(readSlice(text, { offset: 2, limit: 2 }).text, 'l2\nl3');
  assert.equal(readSlice(text, { offset: 4 }).text, 'l4\nl5');
  assert.equal(readSlice(text, { tail: 99 }).text, text);
  assert.equal(readSlice(text, { tail: 'abc', offset: -1, limit: 0 }).text, text);
});

test('超过上限必须提示已截断，带总字符/行数与继续读取方式；不再静默 slice', () => {
  assert.equal(READ_MAX_CHARS, 50000);
  const big = Array.from({ length: 60 }, (_, i) => `line-${i + 1}-` + 'x'.repeat(20)).join('\n');
  const r = readSlice(big, {}, 200);
  assert.equal(r.truncated, true);
  assert.ok(r.text.startsWith(big.slice(0, 200)));
  assert.match(r.text, /已截断/); assert.match(r.text, /文件共 \d+ 字符、60 行/);
  assert.match(r.text, /tail/); assert.match(r.text, /offset\/limit/);
  assert.equal(r.totalLines, 60); assert.equal(r.totalChars, big.length);
});

test('tail 超上限保留末尾（最新记录），并说明取了末尾', () => {
  const big = Array.from({ length: 20 }, (_, i) => `record-${i + 1}-` + 'y'.repeat(10)).join('\n');
  const r = readSlice(big, { tail: 3 }, 40);
  assert.equal(r.truncated, true);
  assert.ok(r.text.includes('record-20') || r.text.includes('yyyyyyyyyy'), '末尾内容保留');
  assert.match(r.text, /仅显示末尾/);
  assert.ok(r.text.endsWith('查看末尾。]'));
  // 未被截断的小 tail 原样返回
  assert.equal(readSlice('a\nb\nc', { tail: 2 }).text, 'b\nc');
});

test('看门狗：read 缺文件/目录不触发连续失败；真正失败仍触发；同参数重试仍算空转', () => {
  const now = Date.parse('2026-12-20T22:00:00');
  const row = (tool, o = {}) => ({ tool, at: now - 60_000, argsHash: 'h1', ok: true, ...o });
  const miss = (i, text = '文件不存在或不可读: D:/pi-workspace/文档/动手记录/2026-12-19.md（read 支持工作空间/系统目录内相对路径与磁盘绝对路径）') =>
    row('read', { argsHash: `miss${i}`, ok: false, resultPreview: text });
  let r = detectDrift(Array.from({ length: 5 }, (_, i) => miss(i)), { now });
  assert.equal(r.issues.some(i => i.code === 'failing'), false, '5 个不同路径的缺文件 read 不应报警');
  r = detectDrift(Array.from({ length: 5 }, (_, i) => miss(i, '这是一个目录，请指定文件')), { now });
  assert.equal(r.issues.some(i => i.code === 'failing'), false, '把目录当文件也不算跑偏');
  r = detectDrift([
    ...Array.from({ length: 3 }, (_, i) => miss(i)),
    ...Array.from({ length: 3 }, (_, i) => row('bash', { argsHash: `bash${i}`, ok: false, resultPreview: '命令执行失败' })),
  ], { now });
  const failing = r.issues.filter(i => i.code === 'failing');
  assert.deepEqual(failing.map(i => i.tool), ['bash']);
  assert.equal(failing[0].n, 3);
  r = detectDrift(Array.from({ length: 5 }, (_, i) => row('read', { argsHash: 'same', ok: false, resultPreview: '文件不存在或不可读: x' })), { now });
  assert.ok(r.issues.some(i => i.code === 'loop'), '同一路径反复读仍会被空转抓到');
  r = detectDrift([row('read', { argsHash: 'a', ok: false, error: '权限不足' }), row('read', { argsHash: 'b', ok: false, error: '权限不足' }), row('read', { argsHash: 'c', ok: false, error: '权限不足' })], { now });
  assert.ok(r.issues.some(i => i.code === 'failing'), '非缺文件的 read 失败仍然报');
});

test('接线契约：read 支持 tail/offset/limit 且有截断提示；watchdog 过滤缺文件 read', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const tools = read('../../engine/tools/unified-tools.mjs');
  const slice = read('../../engine/read-slice.mjs');
  const drift = read('../../engine/watchdog-drift.mjs');
  assert.ok(tools.includes('readSlice'));
  assert.ok(tools.includes('tail: { type: "integer"'));
  assert.ok(tools.includes('offset: { type: "integer"'));
  assert.ok(tools.includes('limit: { type: "integer"'));
  assert.ok(!tools.includes('c.slice(0, 50000)'), '不再静默截断');
  assert.ok(slice.includes('已截断') && slice.includes('tail') && slice.includes('offset/limit'));
  assert.ok(drift.includes('isBenignReadMiss') && drift.includes('文件不存在或不可读|这是一个目录，请指定文件'));
});
