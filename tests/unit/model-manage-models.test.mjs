import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { createModelOnboarding } from '../../engine/model/onboarding.mjs';

// 2026-12-15：服务商模型管理——读取目录、保留/移除模型、随时验证。
// 这里只测 onboarding 的两项新能力 catalog/select；验证复用既有 /api/models/verify。

async function setup(t) {
  const calls = [];
  const server = http.createServer((req, res) => {
    calls.push(req.url);
    res.end(JSON.stringify({ data: [{ id: 'alpha' }, { id: 'new' }] }));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => new Promise(r => server.close(r)));
  const base = `http://127.0.0.1:${server.address().port}/v1`;
  const files = {
    auth: { demo: { key: 'old-key', baseUrl: base } },
    models: { demo: { models: [
      { id: 'alpha', api: 'openai-completions', baseUrl: base, note: 'keep', verification: { ok: true, status: 'verified', checkedAt: '2026-12-15T00:00:00.000Z' } },
      { id: 'manual-old', discoverySource: 'manual', baseUrl: base },
    ] } },
  };
  const writes = [];
  const make = () => createModelOnboarding({
    read: p => structuredClone(files[p]),
    write: (p, v) => { writes.push(p); files[p] = structuredClone(v); },
    authPath: 'auth', modelsPath: 'models', presets: {}, refresh: async () => {},
    json: (res, status, body) => Object.assign(res, { status, body }),
  });
  return { files, writes, calls, base, make };
}

test('catalog：读服务商当前目录，返回已配置列表，不落盘', async t => {
  const f = await setup(t), h = f.make(), res = {};
  await h.catalog(res, { provider: 'demo' });
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.deepEqual(res.body.configured, ['alpha', 'manual-old']);
  assert.deepEqual(res.body.models.map(m => m.id).sort(), ['alpha', 'new']);
  assert.equal(f.writes.length, 0, '读取目录不应写盘');
  assert.equal(f.calls.length, 1, '应真的请求了服务商目录');
});

test('select：保留勾选、移除未勾选，并从目录补回新勾选的模型', async t => {
  const f = await setup(t), h = f.make(), res = {};
  await h.select(res, { provider: 'demo', modelIds: ['new', 'alpha'] });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.models, ['new', 'alpha'], '顺序按 UI 传入顺序');
  assert.deepEqual(f.files.models.demo.models.map(m => m.id), ['new', 'alpha']);
  assert.equal(f.files.models.demo.models.find(m => m.id === 'alpha').verification.ok, true, '保留的模型要保留验证记录与元数据');
  assert.equal(f.files.models.demo.models.find(m => m.id === 'new').api, 'openai-completions', '补回的模型带协议');
  assert.equal(f.files.models.demo.managedCatalog, true);
  assert.ok(f.writes.includes('models'));
});

test('select：只删不增时不请求目录（纯本地裁剪）', async t => {
  const f = await setup(t), h = f.make(), res = {};
  await h.select(res, { provider: 'demo', modelIds: ['alpha'] });
  assert.equal(res.status, 200);
  assert.deepEqual(f.files.models.demo.models.map(m => m.id), ['alpha']);
  assert.equal(f.calls.length, 0, '没勾新模型时不该打上游');
});

test('select：目录里没有的模型 → 报错且不写盘', async t => {
  const f = await setup(t), h = f.make(), res = {};
  const before = structuredClone(f.files);
  await h.select(res, { provider: 'demo', modelIds: ['alpha', 'ghost-model'] });
  assert.ok(res.status >= 400);
  assert.match(res.body.error, /没有这些模型/);
  assert.deepEqual(f.files, before);
  assert.equal(f.writes.length, 0);
});

test('select：一个都不留 / 空列表 → 拒绝（想整家移除走 remove）', async t => {
  const f = await setup(t), h = f.make(), res = {};
  await h.select(res, { provider: 'demo', modelIds: [] });
  assert.equal(res.status, 400);
  assert.match(res.body.error, /至少保留一个模型/);
  assert.equal(f.writes.length, 0);
});

test('select：未知服务商 → 报错', async t => {
  const f = await setup(t), h = f.make(), res = {};
  await h.select(res, { provider: 'nope', modelIds: ['x'] });
  assert.ok(res.status >= 400);
  assert.equal(f.writes.length, 0);
});

test('接线契约：管理接口给 modelItems；路由/前端有 catalog/select 入口', () => {
  const keys = fs.readFileSync(new URL('../../engine/dsh-keys.mjs', import.meta.url), 'utf8');
  assert.match(keys, /modelItems:/);
  assert.match(keys, /export async function handleModelsCatalog/);
  assert.match(keys, /export async function handleModelsSelect/);
  const server = fs.readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8');
  for (const route of ['"/api/models/catalog"', '"/api/models/select"']) assert.ok(server.includes(route), `缺路由 ${route}`);
  const api = fs.readFileSync(new URL('../../frontend/src/api.ts', import.meta.url), 'utf8');
  assert.ok(api.includes('catalog:') && api.includes('select:'));
  const channels = fs.readFileSync(new URL('../../frontend/src/components/models-ui/ModelChannels.tsx', import.meta.url), 'utf8');
  assert.ok(channels.includes('ProviderModelsPanel') && channels.includes('管理模型'));
  const panel = fs.readFileSync(new URL('../../frontend/src/components/models/ProviderModelsPanel.tsx', import.meta.url), 'utf8');
  for (const word of ['读取服务商目录', '验证已选', '保存选择', 'KeysApi.verify', 'KeysApi.select', 'KeysApi.catalog']) assert.ok(panel.includes(word), word);
  // 2026-12-15 追加：顺序调整 + 验证全部文本 + CLI
  for (const word of ['验证全部文本', 'ArrowUp', 'ArrowDown', 'setOrder']) assert.ok(panel.includes(word), word);
  assert.ok(fs.existsSync(new URL('../../scripts/verify-models.mjs', import.meta.url)), '缺少 verify-models 脚本');
  const pkg = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.ok(pkg.scripts['verify:models'], 'package.json 缺 verify:models 脚本');
});
