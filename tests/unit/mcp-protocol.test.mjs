import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PROTOCOL_STATELESS, LEGACY_VERSIONS, negotiationPlan, initializeParams, discoverParams,
  shouldFallback, answerServerRequest, isToolsListChanged, normalizeTool, normalizeToolList,
} from '../../engine/mcp-protocol.mjs';

// 2026-12-13：MCP 2026-07-28 无状态修订的协商策略（照 pi 1.10 docs/mcp.md）。
// 关键难点：老 server（Python mcp < 1.9.4）收到不认识的方法会**不回应**，
// 所以顺序必须是"先老握手，被明确拒绝才试新协议"，不能一上来就问新版本。

test('默认 auto：先老握手（新→旧），最后才试无状态修订', () => {
  const plan = negotiationPlan({});
  assert.deepEqual(plan.map((s) => s.kind), ['initialize', 'initialize', 'discover']);
  assert.equal(plan[0].version, LEGACY_VERSIONS[0]);
  assert.equal(plan[1].version, LEGACY_VERSIONS[1]);
  assert.equal(plan[2].version, PROTOCOL_STATELESS);
});

test('显式 protocol=2026-07-28：直接走无状态，不做 initialize', () => {
  const plan = negotiationPlan({ protocol: PROTOCOL_STATELESS });
  assert.equal(plan.length, 1);
  assert.equal(plan[0].kind, 'discover');
});

test('显式指定老版本：先该版本，失败再退发现', () => {
  const plan = negotiationPlan({ protocol: '2025-03-26' });
  assert.equal(plan[0].kind, 'initialize');
  assert.equal(plan[0].version, '2025-03-26');
  assert.equal(plan[1].kind, 'discover');
});

test('initialize 参数带 tools/roots 能力与客户端身份', () => {
  const p = initializeParams('2025-06-18');
  assert.equal(p.protocolVersion, '2025-06-18');
  assert.equal(p.capabilities.tools !== undefined, true);
  assert.equal(p.capabilities.roots.listChanged, false);
  assert.equal(p.clientInfo.name, 'yuanshu');
});

test('discover 参数带 protocolVersion', () => {
  const p = discoverParams();
  assert.equal(p.protocolVersion, PROTOCOL_STATELESS);
});

test('该退让的错误才退让（method not found / 版本不收 / 超时）', () => {
  for (const msg of ['Method not found', '-32601 方法不存在', 'unsupported protocol version', '请求超时', 'timeout']) {
    assert.equal(shouldFallback(new Error(msg)), true, msg);
  }
  for (const msg of ['ENOENT spawn failed', '进程退出 code=1', '401 未授权', '']) {
    assert.equal(shouldFallback(new Error(msg)), false, msg);
  }
});

test('server 问 roots/list：回工作区根，URI 合法', () => {
  const r = answerServerRequest({ method: 'roots/list', roots: ['D:\\pi-workspace'] });
  assert.equal(r.handled, true);
  assert.equal(r.result.roots.length, 1);
  assert.match(r.result.roots[0].uri, /^file:\/\/\/D:\/pi-workspace$/);
  assert.equal(r.result.roots[0].name, 'pi-workspace');
});

test('没有根时给一个兜底根，而不是空数组（空数组会让某些 server 直接放弃）', () => {
  const r = answerServerRequest({ method: 'roots/list', roots: [] });
  assert.equal(r.result.roots.length, 1);
});

test('ping 回空对象；elicitation/sampling 明确回 -32601 而不是静默', () => {
  assert.deepEqual(answerServerRequest({ method: 'ping' }).result, {});
  const unsupported = answerServerRequest({ method: 'sampling/createMessage' });
  assert.equal(unsupported.handled, false);
  assert.equal(unsupported.error.code, -32601);
  assert.match(unsupported.error.message, /不支持/);
});

test('工具列表变化通知识别', () => {
  assert.equal(isToolsListChanged({ method: 'notifications/tools/list_changed' }), true);
  assert.equal(isToolsListChanged({ method: 'notifications/message' }), false);
  assert.equal(isToolsListChanged({}), false);
});

test('工具条目归一：缺 schema 补空对象、readOnly 取 annotations', () => {
  const t = normalizeTool({ name: 'x', annotations: { readOnlyHint: true } }, 'srv');
  assert.equal(t.name, 'x');
  assert.deepEqual(t.inputSchema, { type: 'object', properties: {} });
  assert.equal(t.readOnly, true);
  assert.equal(t.serverName, 'srv');
  const list = normalizeToolList({ tools: [{ name: 'a' }, { noName: true }, null] }, 'srv');
  assert.equal(list.length, 1, '无名条目要丢掉');
});

test('接线契约：两条连接都用协商计划 + 应答 server 请求 + 跟随工具列表变化', () => {
  const src = fs.readFileSync(new URL('../../engine/mcp-client.mjs', import.meta.url), 'utf8');
  assert.equal((src.match(/negotiationPlan\(\{ protocol: protocolOpt \}\)/g) || []).length, 2, 'stdio 与 http 都要用');
  assert.match(src, /answerServerRequest\(\{ method: msg\.method, roots: rootsForAnswer\(\) \}\)/);
  assert.match(src, /isToolsListChanged\(msg\)/);
  assert.match(src, /normalizeToolList\(result, name\)/);
  assert.equal(/protocolVersion: '2024-11-05'/.test(src), false, '老的 2024-11-05 握手不该再出现');
});
