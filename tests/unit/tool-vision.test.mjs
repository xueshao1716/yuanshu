import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { expandToolImages, modelSupportsVision, makeImageReader } from '../../engine/tool-vision.mjs';
import { runYuanshuToolRound } from '../../engine/yuanshu-loop.mjs';

// 2026-12-15：让统一引擎的模型也能看到 computer_use 截的图。
// 工具消息本身保持文本；发请求前临时展开成 user + image_url（只给视觉模型、只带最近 2 张）。

test('模型视觉能力判定：input 含 image / capabilities.image / vision', () => {
  assert.equal(modelSupportsVision({ model: { input: ['text', 'image'] } }), true);
  assert.equal(modelSupportsVision({ model: { input: ['text'] } }), false);
  assert.equal(modelSupportsVision({ mdef: { capabilities: { image: true } } }), true);
  assert.equal(modelSupportsVision({ model: { vision: true } }), true);
  assert.equal(modelSupportsVision({}), false);
});

test('无图片：原样返回，且内部字段被剥掉', () => {
  const history = [
    { role: 'user', content: 'hi' },
    { role: 'assistant', content: null, tool_calls: [{ id: 'c1' }] },
    { role: 'tool', tool_call_id: 'c1', content: 'ok', _imagePath: undefined },
  ];
  const out = expandToolImages(history, { supportsImage: true, readImage: () => 'data:x' });
  assert.equal(out.length, 3);
  assert.equal('_imagePath' in out[2], false);
});

test('视觉模型：带图的工具消息后附一条 user 图片消息', () => {
  const history = [
    { role: 'assistant', content: null, tool_calls: [{ id: 'c1' }] },
    { role: 'tool', tool_call_id: 'c1', content: '{"w":100}', _imagePath: 'D:/tmp/a.png' },
  ];
  const out = expandToolImages(history, { supportsImage: true, readImage: (p) => `data:image/png;base64,AAA#${p}` });
  assert.equal(out.length, 3);
  assert.equal(out[1]._imagePath, undefined);
  const img = out[2];
  assert.equal(img.role, 'user');
  assert.equal(Array.isArray(img.content), true);
  assert.equal(img.content[1].type, 'image_url');
  assert.match(img.content[1].image_url.url, /^data:image\/png;base64,/);
  assert.match(img.content[0].text, /坐标以截图左上角为原点/);
});

test('非视觉模型：不附图片消息（退回纯文本）', () => {
  const history = [{ role: 'tool', tool_call_id: 'c1', content: 'x', _imagePath: 'D:/tmp/a.png' }];
  const out = expandToolImages(history, { supportsImage: false, readImage: () => 'data:image/png;base64,AAA' });
  assert.equal(out.length, 1);
  assert.equal('_imagePath' in out[0], false);
});

test('只带最近 maxImages 张；更早的换成省略说明', () => {
  const history = [1, 2, 3].map((i) => ({ role: 'tool', tool_call_id: `c${i}`, content: `${i}`, _imagePath: `D:/tmp/${i}.png` }));
  const out = expandToolImages(history, { supportsImage: true, readImage: () => 'data:image/png;base64,AAA', maxImages: 2 });
  // 3 条工具消息 + 1 条省略说明 + 2 条图片消息
  assert.equal(out.length, 6);
  assert.match(out[1].content[0].text, /较早的电脑截图已省略/);
  assert.equal(out[3].content[1].type, 'image_url');
  assert.equal(out[5].content[1].type, 'image_url');
});

test('截图读不到 / 过大：给一句说明，不抛错', () => {
  const history = [{ role: 'tool', tool_call_id: 'c1', content: 'x', _imagePath: 'D:/tmp/missing.png' }];
  const out = expandToolImages(history, { supportsImage: true, readImage: () => null });
  assert.equal(out.length, 2);
  assert.match(out[1].content[0].text, /读取失败或过大/);
});

test('makeImageReader：真实 PNG 读成 data URL；不存在返回 null', (t) => {
  const p = `${process.env.TEMP || '.'}\\ys-tool-vision-test.png`;
  fs.writeFileSync(p, Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  t.after(() => { try { fs.unlinkSync(p); } catch {} });
  const read = makeImageReader({ fs });
  assert.match(read(p), /^data:image\/png;base64,/);
  assert.equal(read(p + '.missing'), null);
});

test('工具轮保留普通、纠偏、硬停及同批后续工具的截图路径', async () => {
  const toolCalls = Array.from({ length: 7 }, (_, i) => ({
    id: String(i), type: 'function', function: { name: 'computer_use', arguments: JSON.stringify({ step: i }) },
  }));
  const { history, stop } = await runYuanshuToolRound({
    toolCalls,
    policyDecide: () => ({ decision: 'allow' }),
    execute: async (_, { step }) => ({ text: String(step), imagePath: `screen-${step}.png`, isError: step < 6 }),
  });
  assert.match(stop?.error || '', /连续失败 6 次/);
  assert.deepEqual(history.filter(m => m.role === 'tool').map(m => m._imagePath),
    toolCalls.map(c => `screen-${c.id}.png`));
});

test('接线契约：unified-chat 发请求前展开截图、移除 _imagePath', () => {
  const chat = fs.readFileSync(new URL('../../engine/unified-chat.mjs', import.meta.url), 'utf8');
  assert.match(chat, /expandToolImages\(history, \{/);
  assert.match(chat, /modelSupportsVision\(\{ model, mdef \}\)/);
  assert.match(chat, /_imagePath, \.\.\.message/);
});
