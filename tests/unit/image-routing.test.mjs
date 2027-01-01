import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initMediaApi, generateMediaAsync, assistantContentWithMedia, mediaReadyNotice } from '../../engine/media/api.mjs';
import { imageCandidates, runImageCandidates } from '../../engine/media/routing.mjs';
import { sdkSafeAssistantBlocks } from '../../engine/yuanshu-session.mjs';
import { createMediaToolExecutor, MEDIA_TOOL_SCHEMAS } from '../../engine/media/channels.mjs';
import { initWorkspaceApi } from '../../engine/workspace-api.mjs';

// 出图现在必须落盘：给测试一个临时工作区，别把图写进真实工作空间。
const WS = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-image-routing-'));
initWorkspaceApi({ wsRoot: WS });
after(() => fs.rmSync(WS, { recursive: true, force: true }));
// 1x1 PNG：出图落盘会校验图片字节，夹具必须是真图。
const PNG_1X1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const models = [
  { provider: 'agnes', id: 'agnes-image-2.5-flash', capabilities: { image: true } },
  { provider: 'relay', id: 'gpt-image-1', capabilities: { image: true } },
];
async function fixture(t, status = 200, catalog = models, bodies = []) {
  const calls = [];
  const server = http.createServer(async (req, res) => {
    let raw = ''; for await (const b of req) raw += b;
    const body = JSON.parse(raw); calls.push(body.model); bodies.push(body);
    const code = body.model.startsWith('agnes') ? status : 200;
    res.writeHead(code, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(code === 200 ? { data: [{ b64_json: PNG_1X1 }] } : { error: 'fixture failure' }));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => { server.closeAllConnections(); server.close(); });
  initMediaApi({ getModelList: () => catalog, readJsonFile: () => ({}),
    resolveAuth: () => ({ key: 'fixture', baseUrl: `http://127.0.0.1:${server.address().port}/v1` }) });
  return calls;
}
test('Banana 原始选择、横屏画幅和像素到达本地模拟接口，不暴露原话', async t => {
  const bodies = [];
  const catalog = [...models, {provider:'relay',id:'banana-pro-2k'}];
  const calls = await fixture(t, 200, catalog, bodies);
  const exec = createMediaToolExecutor({getModelList:()=>catalog,generateMediaAsync});
  const result = await exec('generate_image',{prompt:'cat'},{imageRequestText:'用 Banana Pro 2K 画猫，16:9'});
  assert.deepEqual(calls,['banana-pro-2k']);
  assert.equal(bodies[0].size,'2048x1152');
  assert.ok(!bodies[0].prompt.includes('画猫'));
  assert.equal(result.media.model,'relay/banana-pro-2k');
});
test('Dragon 2K 型号不变，2:3 请求和核验都使用兼容画布',async t=>{
  const bodies = [];
  const catalog = [{provider:'dragon',id:'nano-banana-2.1-2k'}];
  await fixture(t,200,catalog,bodies);
  const exec = createMediaToolExecutor({getModelList:()=>catalog,generateMediaAsync});
  const result = await exec('generate_image',{prompt:'cat'},{imageRequestText:'用 Nano Banana 2.1 2K 画猫，2:3'});
  assert.deepEqual(bodies.map(b=>[b.model,b.size]),[['nano-banana-2.1-2k','1024x1536']]);
  assert.equal(result.media.verification.requestedSize,'1024x1536');
  assert.equal(result.media.verification.actualSize,'1x1');
  assert.equal(result.media.verification.exactSize,false);
});
test('explicit image model reaches the selected provider, never default Agnes', async t => {
  const calls = await fixture(t);
  const r = await generateMediaAsync({ type: 'image', provider: 'relay', modelId: 'gpt-image-1' }, 'a leaf');
  assert.deepEqual(calls, ['gpt-image-1']);
  assert.equal(r.model, 'relay/gpt-image-1');
  assert.match(String(r.url), /^\/api\/ws\/file\?path=/, '出的图必须先落盘，块里只发本地地址');
  assert.ok(!String(r.url).includes('data:'), '不能把 base64 直接塞进聊天');
});
test('OpenAI request selects configured GPT Image on a third-party provider', async t => {
  const calls = await fixture(t);
  await generateMediaAsync({ type: 'image' }, '用 OpenAI 画一张树叶');
  assert.deepEqual(calls, ['gpt-image-1']);
});
test('original user model instruction survives portrait prompt extraction', async t => {
  const calls = await fixture(t);
  await generateMediaAsync({ type: 'image' }, 'a portrait', { requestText: '用 OpenAI 画个你' });
  assert.deepEqual(calls, ['gpt-image-1']);
});
test('ambiguous timeout never buys a second image', async () => {
  let calls = 0;
  const r = await runImageCandidates(models, async () => { calls++; throw new Error('timeout'); });
  assert.equal(calls, 1); assert.match(r.error, /timeout/);
});

test('ambiguous upstream 5xx never purchases an image from another provider', async () => {
  for (const status of [500, 502, 503, 504]) {
    let calls = 0;
    const result = await runImageCandidates(models, async () => {
      calls++;
      throw Object.assign(new Error(`HTTP ${status}`), { status });
    });
    assert.equal(calls, 1, `HTTP ${status} does not prove submission was rejected`);
    assert.equal(result.attempts.length, 1);
    assert.match(result.error, /HTTP/);
  }
});
test('connection establishment failure tries the bounded backup provider', async () => {
  let calls = 0;
  const r = await runImageCandidates(models, async () => {
    calls++;
    if (calls === 1) throw new Error('fetch failed', { cause: Object.assign(new Error('DNS failed'), { code: 'ENOTFOUND' }) });
    return 'data:image/png;base64,aGVsbG8=';
  });
  assert.equal(calls, 2);
  assert.equal(r.model, 'relay/gpt-image-1');
  assert.equal(r.attempts[0].outcome, 'failed');
  assert.equal(r.attempts[1].outcome, 'succeeded');
});
test('ambiguous fetch failure or reset never buys a second image', async () => {
  for (const code of [undefined, 'ECONNRESET', 'UND_ERR_SOCKET']) {
    let calls = 0;
    await runImageCandidates(models, async () => {
      calls++;
      throw new Error('fetch failed', { cause: { code } });
    });
    assert.equal(calls, 1);
  }
});
test('media history retains the actual model and fallback facts', () => {
  const attempts = [{ model: 'relay/gpt-image-1', outcome: 'succeeded' }];
  const blocks = assistantContentWithMedia('', [{ type: 'image', url: '/fixture.png', model: 'relay/gpt-image-1', attempts }]);
  assert.equal(blocks[0].model, 'relay/gpt-image-1');
  assert.deepEqual(blocks[0].attempts, attempts);
  const stored = sdkSafeAssistantBlocks(blocks).map(b => b.text || '').join('\n');
  assert.match(stored, /relay\/gpt-image-1/);
});

test('host completion tells the conversational model which image provider actually ran', () => {
  const notice = mediaReadyNotice([{ type: 'image', url: '/fixture.png', model: 'relay/gpt-image-1', attempts: [
    { model: 'agnes/agnes-image-2.5-flash', status: 429, outcome: 'failed' },
    { model: 'relay/gpt-image-1', outcome: 'succeeded' },
  ] }]);
  assert.match(notice, /relay\/gpt-image-1/);
  assert.match(notice, /429/);
});

test('automatic selection is bounded and skips disabled or edit-only backups', () => {
  const candidates = imageCandidates([...models.slice(0, 1),
    { provider: 'off', id: 'image-pro', enabled: false, capabilities: { image: true } },
    { provider: 'edit', id: 'step-image-edit-2', capabilities: { image: true } },
    models[1], { ...models[1], provider: 'other' }]);
  assert.deepEqual(candidates, [...models, { ...models[1], provider: 'other' }]);
  assert.ok(candidates.length <= 3);
  assert.ok(!candidates.some(m => m.provider === 'off' || m.provider === 'edit'));
});

test('automatic routing ranks GPT Image 2.6 above 2.5 without jumping ahead of Agnes', () => {
  const pool = [
    { provider: 'agnes', id: 'agnes-image-2.5-flash', capabilities: { image: true } },
    { provider: 'relay', id: 'gpt-image-2.5-flare', capabilities: { image: true } },
    { provider: 'aieyra', id: 'gpt-image-2.6-flare', capabilities: { image: true } },
    { provider: 'aiken', id: 'gpt-image-2.5-sunburst', capabilities: { image: true } },
    { provider: 'other', id: 'gpt-image-2.5-backup', capabilities: { image: true } },
  ];
  const candidates = imageCandidates(pool);
  assert.deepEqual(candidates.map(m => `${m.provider}/${m.id}`), [
    'agnes/agnes-image-2.5-flash',
    'aieyra/gpt-image-2.6-flare',
    'relay/gpt-image-2.5-flare',
  ]);
});

test('failed fallback is visible to the agent, including both attempts', async () => {
  const exec = createMediaToolExecutor({ generateMediaAsync: async () => ({
    error: 'upstream failed', model: 'relay/gpt-image-1', attempts: [
      { model: 'agnes/agnes-image-2.5-flash', outcome: 'failed', status: 429 },
      { model: 'relay/gpt-image-1', outcome: 'failed', status: 502 },
    ],
  }) });
  const result = await exec('generate_image', { prompt: 'leaf' });
  assert.match(result.text, /agnes\/agnes-image-2.5-flash.*429/);
  assert.match(result.text, /relay\/gpt-image-1.*502/);
});
test('automatic selection changes provider on 429 and reports actual attempts', async t => {
  const calls = await fixture(t, 429);
  const r = await generateMediaAsync({ type: 'image' }, 'a leaf');
  assert.deepEqual(calls, ['agnes-image-2.5-flash', 'gpt-image-1']);
  assert.equal(r.model, 'relay/gpt-image-1');
  assert.equal(r.attempts[0].status, 429);
  assert.equal(r.attempts[1].outcome, 'succeeded');
});
test('explicit model failure never silently changes model', async t => {
  const calls = await fixture(t, 429);
  const r = await generateMediaAsync({ type: 'image', provider: 'agnes', modelId: models[0].id }, 'a leaf');
  assert.deepEqual(calls, [models[0].id]);
  assert.ok(r.error);
});
test('invalid explicit selection fails before any billable request', async t => {
  const calls = await fixture(t);
  const r = await generateMediaAsync({ type: 'image', provider: 'missing' }, 'a leaf');
  assert.deepEqual(calls, []);
  assert.match(r.error, /未配置|不存在/);
});
test('content/request rejection does not trigger another provider', async t => {
  const calls = await fixture(t, 400);
  const r = await generateMediaAsync({ type: 'image' }, 'a leaf');
  assert.deepEqual(calls, [models[0].id]);
  assert.ok(r.error);
});
test('tool schema and executor preserve model selection and route facts', async () => {
  const schema = MEDIA_TOOL_SCHEMAS.find(s => s.function.name === 'generate_image').function.parameters.properties;
  assert.ok(schema.provider && schema.modelId);
  let captured;
  const exec = createMediaToolExecutor({ generateMediaAsync: async intent => {
    captured = intent;
    return { type: 'image', url: '/fixture.png', model: 'relay/gpt-image-1', attempts: [{ model: 'relay/gpt-image-1', outcome: 'succeeded' }] };
  } });
  const r = await exec('generate_image', { prompt: 'leaf', provider: 'relay', modelId: 'gpt-image-1' });
  assert.equal(captured.provider, 'relay');
  assert.equal(captured.modelId, 'gpt-image-1');
  assert.equal(r.media.model, 'relay/gpt-image-1');
  assert.equal(r.media.attempts.length, 1);
});
