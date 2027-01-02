import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import vm from 'node:vm';
import { requiresCodeRoot } from '../../engine/repo-root.mjs';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { json, readBody } from '../../engine/http-utils.mjs';
import { verifyTicket, ticketScopeForPath } from '../../engine/media-ticket.mjs';
import { observeHttpRequest, respondHttpError } from '../../engine/http-lifecycle.mjs';
import { createWithCache } from '../../engine/resp-cache.mjs';
import { createHistoryApi } from '../../engine/history-api.mjs';

// Execute the production request callback without booting models, jobs or the real workspace.
const source = fs.readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8');
const start = source.indexOf('const server = http.createServer(');
const end = source.indexOf('\n});', start);
assert.ok(start >= 0 && end > start, 'production HTTP callback must be found');
const callback = source.slice(start + 'const server = http.createServer('.length, end + 2);
const auth = source.slice(source.indexOf('function checkAuth(req)'), source.indexOf('\n}', source.indexOf('function checkAuth(req)')) + 2);

export async function serveProductionCallback(t, routes, overrides = {}) {
  const context = vm.createContext({
    requiresCodeRoot,
    URL, observeHttpRequest, respondHttpError, console: { log() {}, warn() {} }, CONFIG: { token: 'route-test-token' },
    // AUTH-003：checkAuth 会查票据（ticketScopeForPath/verifyTicket 是 engine/media-ticket.mjs 的实测实现）
    verifyTicket, ticketScopeForPath,
    // 2026-11-13 预认证加固后，鉴权块要先问限流门；夹具给"一律放行"的替身，
    // 否则 clientIpOf 未定义会直接 500，根本走不到 401/200 的断言。
    clientIpOf: () => '127.0.0.1',
    rateLimitGate: {
      preAuth: () => ({ ok: true }), authSuccess() {},
      chargeAuthFailure: () => ({ locked: false }), check: () => ({ ok: true }),
    },
    sendRateLimited(res) { json(res, 429, { error: 'limited' }); },
    __applyStaticCache() {}, corsPolicy: { headers: () => ({}) },
    WORKSHOP_PAGES: {}, reactStatic: null, API_ROUTES: routes, json, readBody,
    withCache: createWithCache(), boardApi: { bootstrap: res => json(res, 200, { ok: true }) },
    historyApi: { list: res => json(res, 200, { backups: [] }), rollback() {} },
    handleEmotion: res => json(res, 200, { mood: 'calm' }),
    emotion: { getTide: () => [], getFeelings: () => [] },
    // 2026-10-25：checkAuth 会认"已配对设备令牌"（verifyDeviceTokenCached）。
    // 之前 vm 里没有这个全局 → ReferenceError 被兜成 500，本该是 401 的用例一直红着。
    // 测试里一律不认设备令牌，等价于"没配对过"，其余断言照旧。
    verifyDeviceTokenCached: () => null, ...overrides,
  });
  vm.runInContext(auth, context);
  const server = http.createServer(vm.runInContext(`(${callback})`, context));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('only the Mili worker can compile WASM and its connections are same-origin', async t => {
  const base = await serveProductionCallback(t, [], { reactStatic: { handle: (_, res) => res.end('fixture') } });
  for (const resource of ['/', '/assets/mili-0.3.7/reader.js', '/assets/reader.js', '/assets/mili-0.3.7/reader.js.map']) {
    const response = await fetch(base + resource);
    assert.equal(response.status, 200, resource);
    const policy = response.headers.get('content-security-policy');
    assert.ok(policy);
    if (resource === '/assets/mili-0.3.7/reader.js') {
      assert.match(policy, /script-src 'self' 'wasm-unsafe-eval'; connect-src 'self';/);
    } else assert.doesNotMatch(policy, /unsafe-eval/);
    await response.text();
  }
});

test('authenticated code operations fail closed when no source is configured; ledger is still readable', async t => {
  let writes = 0;
  const routes = [
    ['POST', '/api/selfchange/apply', res => { writes++; json(res, 200, {}); }],
    ['GET', '/api/self-change/admissions', res => json(res, 200, { items: [] })],
  ];
  const base = await serveProductionCallback(t, routes, { repoProblem: () => '未配置独立开发仓' });
  const headers = { Authorization: 'Bearer route-test-token' };
  const denied = await fetch(base + '/api/selfchange/apply', { headers, method: 'POST' });
  assert.equal(denied.status, 409);
  assert.equal((await denied.json()).code, 'code_root_unavailable');
  assert.equal(writes, 0);
  const ledger = await fetch(base + '/api/self-change/admissions', { headers });
  assert.equal(ledger.status, 200);
  assert.deepEqual(await ledger.json(), { items: [] });
});

test('production HTTP requests never grow or replace the registered route table', async t => {
  const routes = [['GET', '/probe', res => json(res, 200, { ok: true })]];
  const original = routes.slice();
  const base = await serveProductionCallback(t, routes);
  for (let i = 0; i < 25; i++) {
    const response = await fetch(`${base}/probe`, { headers: { Authorization: 'Bearer route-test-token' } });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  }
  assert.equal(routes.length, original.length, 'request handling must not append duplicate routes');
  assert.deepEqual(routes, original);
});

test('central authentication and method matching still guard routes', async t => {
  let calls = 0;
  const routes = [['GET', '/probe', res => { calls++; json(res, 200, { ok: true }); }]];
  const base = await serveProductionCallback(t, routes);
  for (const headers of [{}, { Authorization: 'Bearer wrong' }]) {
    const response = await fetch(`${base}/probe`, { headers });
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: '未授权，请提供访问令牌' });
  }
  assert.equal(calls, 0);
  const wrongMethod = await fetch(`${base}/probe`, { method: 'POST', headers: { Authorization: 'Bearer route-test-token' } });
  assert.equal(wrongMethod.status, 404);
  await wrongMethod.text();
  assert.equal(calls, 0);
  const legacyToken = await fetch(`${base}/probe?token=route-test-token`);
  assert.equal(legacyToken.status, 200);
  await legacyToken.text();
  assert.equal(calls, 1);
});

test('extracted workbench routes preserve HTTP contracts, cache and rollback safety', async t => {
  const moduleUrl = new URL('../../engine/workbench-routes.mjs', import.meta.url);
  assert.ok(fs.existsSync(moduleUrl), 'workbench route factory must exist');
  const { createWorkbenchRoutes } = await import(moduleUrl.href);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-route-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, '工程'));
  const target = path.join(root, '工程', 'example.txt');
  fs.writeFileSync(target, 'current');
  fs.writeFileSync(target + '.bak', 'previous');
  const historyApi = createHistoryApi({ wsRoot: root, json, readBody });
  const deps = {
    json, readBody, withCache: createWithCache(), historyApi,
    boardApi: { bootstrap: res => json(res, 200, { sessions: [], note: 'fixture' }) },
    handleEmotion: res => json(res, 200, { mood: 'calm' }),
    emotion: { getTide: n => [n], getFeelings: n => [n] },
  };
  // Evaluate the actual startup registration, not a separately reimplemented router.
  const registrationStart = source.indexOf('API_ROUTES.push(...createWorkbenchRoutes(');
  assert.ok(registrationStart > source.indexOf('const boardApi ='));
  assert.ok(registrationStart < start, 'registration must happen before the server callback');
  const routes = [];
  let knowledgeCalls = 0;
  const knowledgeApi = { handle(req, res, url) { knowledgeCalls++; return json(res, 200, { method: req.method, path: url.pathname }); } };
  let cultivationCalls = 0;
  const cultivationApi = { handle(req, res, url) { cultivationCalls++; return json(res, 200, { method: req.method, path: url.pathname }); } };
  // 2026-11-13 预认证加固后，注册段末尾多了限流门（createRateLimiter/WS_ROOT），
  // 这段是"复刻启动注册"的切片，必须把这两个名字一起给它，否则切片求值就炸。
  const rateLimitStub = () => ({
    preAuth: () => ({ ok: true }), authSuccess() {},
    chargeAuthFailure: () => ({ locked: false }), check: () => ({ ok: true }),
  });
  vm.runInNewContext(source.slice(registrationStart, start), {
    ...deps, API_ROUTES: routes, createWorkbenchRoutes, knowledgeApi, cultivationApi,
    WS_ROOT: os.tmpdir(), createRateLimiter: rateLimitStub,
  });
  assert.equal(routes.length, 9);
  assert.equal(routes.filter(route => typeof route[1] === 'string').length, 4);
  assert.ok(Object.isFrozen(routes), 'startup freezes the complete route registry');
  const base = await serveProductionCallback(t, routes);
  const headers = { Authorization: 'Bearer route-test-token', 'Content-Type': 'application/json' };
  for (const method of ['GET', 'POST']) {
    const denied = await fetch(base + '/api/knowledge/status', { method });
    assert.equal(denied.status, 401); await denied.text();
    const response = await fetch(base + '/api/knowledge/status', { method, headers });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { method, path: '/api/knowledge/status' });
  }
  assert.equal(knowledgeCalls, 2);
  for (const method of ['GET', 'POST', 'PUT']) {
    const denied = await fetch(base + '/api/cultivation/overview', { method });
    assert.equal(denied.status, 401); await denied.text();
    const response = await fetch(base + '/api/cultivation/overview', { method, headers });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { method, path: '/api/cultivation/overview' });
  }
  assert.equal(cultivationCalls, 3);
  for (const route of ['/api/board/bootstrap', '/api/emotion/summary', '/api/history']) {
    const denied = await fetch(base + route);
    assert.equal(denied.status, 401);
    await denied.text();
    const first = await fetch(base + route, { headers });
    assert.equal(first.status, 200);
    assert.match(first.headers.get('content-type'), /application\/json/);
    const body = await first.json();
    if (route.endsWith('bootstrap')) assert.deepEqual(body, { sessions: [], note: 'fixture' });
    if (route.endsWith('summary')) {
      assert.deepEqual(body.emotion, { mood: 'calm' });
      assert.deepEqual(body.tide, [300]);
      assert.deepEqual(body.feelings, [50]);
      assert.ok(Number.isFinite(Date.parse(body.at)));
    }
    if (route === '/api/history') { assert.equal(body.ok, true); assert.equal(body.backups.length, 1); }
    else {
      assert.equal(first.headers.get('x-cache'), 'MISS');
      const second = await fetch(base + route, { headers });
      assert.equal(second.headers.get('x-cache'), 'HIT');
      assert.deepEqual(await second.json(), body);
    }
  }
  const rollbackUrl = base + '/api/history/rollback';
  const denied = await fetch(rollbackUrl, { method: 'POST', body: JSON.stringify({ backup: '工程/example.txt.bak' }) });
  assert.equal(denied.status, 401);
  await denied.text();
  assert.equal(fs.readFileSync(target, 'utf8'), 'current');
  for (const [body, expected] of [['{', 400], [JSON.stringify({ backup: '../outside.bak' }), 400], [JSON.stringify({ backup: '工程/missing.txt.bak' }), 404], [JSON.stringify({ padding: 'x'.repeat(8 * 1024 * 1024) }), 413]]) {
    const response = await fetch(rollbackUrl, { method: 'POST', headers, body });
    assert.equal(response.status, expected);
    assert.equal(typeof (await response.json()).error, 'string');
  }
  // Keep the original 8 MB allowance (not readBody's 2 MB default).
  const restored = await fetch(rollbackUrl, { method: 'POST', headers, body: JSON.stringify({ backup: '工程/example.txt.bak', padding: 'x'.repeat(2 * 1024 * 1024) }) });
  assert.equal(restored.status, 200);
  assert.equal((await restored.json()).ok, true);
  assert.equal(fs.readFileSync(target, 'utf8'), 'previous');
  assert.ok(fs.readdirSync(path.dirname(target)).some(name => name.startsWith('example.txt.bak-rollback-')));
  assert.equal(routes.length, 9);
});
