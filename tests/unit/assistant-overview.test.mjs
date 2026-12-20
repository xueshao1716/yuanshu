import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { assistantOverview, summarizeUsage, formatTokenCompact } from '../../frontend/src/lib/assistant-overview.mjs';

// 3.3.0：助手总览（模型/用量/技能/任务/连接/告警）+ 连接从插件市场拆出来。

test('summarizeUsage 聚合各 provider 的输入/输出/缓存/费用/消息数，缺字段按 0', () => {
  const u = summarizeUsage([
    { provider: 'a', input: 1000, output: 200, cacheRead: 50, cost: 0.0123456, messages: 3 },
    { provider: 'b', input: '500', output: undefined, cacheRead: null, cost: 0.1, messages: 2 },
    null,
  ]);
  assert.equal(u.input, 1500); assert.equal(u.output, 200); assert.equal(u.total, 1700);
  assert.equal(u.cacheRead, 50); assert.equal(u.cost, 0.112346); assert.equal(u.messages, 5);
  assert.deepEqual(summarizeUsage(), { input: 0, output: 0, total: 0, cacheRead: 0, cost: 0, messages: 0 });
});

test('formatTokenCompact：万/亿与普通数字', () => {
  assert.equal(formatTokenCompact(0), '0');
  assert.equal(formatTokenCompact(9999), '9999');
  assert.equal(formatTokenCompact(15000), '1.5 万');
  assert.equal(formatTokenCompact(250000000), '2.5 亿');
});

test('assistantOverview 汇总例行失败、最近失败运行、技能/插件/MCP/微信与告警排序', () => {
  const tasks = [
    { id: 'r-bad', state: 'active', label: '晚报', running: false, history: [{ queueId: '1', startedAt: 1797687014281, status: 'error', result: 'fetch failed' }] },
    { id: 'r-ok', state: 'active', label: '早报', running: false, history: [{ queueId: '2', startedAt: 1797728412597, status: 'ok', delivery: { status: 'sent' } }] },
    { id: 'r-run', state: 'active', label: '巡检', running: true, history: [] },
  ];
  const runs = {
    active: [{ id: 'run-a', status: 'running' }],
    recent: [
      { id: 'run-f', status: 'failed', error: '额度不足', sessionId: 's1', startedAt: '2026-12-20T10:00:00Z' },
      { id: 'run-ok', status: 'completed' },
    ],
  };
  const skills = { skills: [{}, {}, {}] };
  const tools = { count: 7 };
  const plugins = { installed: [{ enabled: true }, { enabled: true }, { enabled: false }] };
  const wechat = { loggedIn: true, running: true, health: { state: 'ok', text: '收发中' } };
  const mcp = { servers: [{ connected: true, toolCount: 3 }, { connected: false, toolCount: 0 }, { connected: true, toolCount: 2 }] };
  const o = assistantOverview({ tasks, runs, skills, tools, plugins, wechat, mcp });
  assert.deepEqual(o.routine, { total: 3, attention: 1, running: 1 });
  assert.deepEqual(o.runs, { active: 1, failedRecent: 1 });
  assert.deepEqual(o.skills, { count: 3, tools: 7, pluginsInstalled: 3, pluginsEnabled: 2 });
  assert.deepEqual(o.connections.wechat, { loggedIn: true, running: true, state: 'ok', text: '收发中' });
  assert.deepEqual(o.connections.mcp, { total: 3, connected: 2, tools: 5 });
  assert.equal(o.alerts.length, 2);
  assert.ok(o.alerts.some(a => a.kind === 'routine' && a.title.includes('晚报') && a.title.includes('fetch failed') && a.href === '#/tasks'));
  assert.ok(o.alerts.some(a => a.kind === 'run' && a.title.includes('额度不足') && a.href === '#/health' && a.sessionId === 's1'));
  // 运行失败在 2026-12-20，比例行失败的数值时间晚 → 置顶
  assert.equal(o.alerts[0].kind, 'run');
});

test('assistantOverview 健康时没有告警与需要处理', () => {
  const o = assistantOverview({
    tasks: [{ id: 't', state: 'active', history: [{ queueId: 'q', startedAt: 1000, status: 'ok', delivery: { status: 'sent' } }] }],
    runs: { active: [], recent: [{ id: 'r', status: 'completed' }] },
    plugins: { installed: [{ enabled: true }] }, mcp: { servers: [] }, wechat: { loggedIn: false, running: false },
  });
  assert.equal(o.attentionCount, 0); assert.deepEqual(o.alerts, []);
  assert.equal(o.connections.wechat.text, '未接入');
  assert.equal(o.routine.attention, 0);
});

test('接线契约：助手总览入口与路由；连接/插件市场拆分；连接即热生效不用重启', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const assistant = read('../../frontend/src/pages/Assistant.tsx');
  for (const s of ['助手总览', '小语', '模型与引擎', 'Token 用量', '技能与工具', '例行任务', '需要关注', 'assistantOverview', 'summarizeUsage', '#/models', '#/engine', '#/tasks', '#/engine?tab=connections', '#/engine?tab=store', '#/agents', 'useApp']) assert.ok(assistant.includes(s), `助手页缺 ${s}`);
  const engine = read('../../frontend/src/pages/Engine.tsx');
  for (const s of ["'connections'", '<ConnectionsPanel', '插件市场', "openMcp ? 'connections'", '<CapabilityBoard', '<Plugins embedded']) assert.ok(engine.includes(s), `能力页缺 ${s}`);
  const conn = read('../../frontend/src/components/engine/ConnectionsPanel.tsx');
  for (const s of ['<WechatPanel', '<McpPanel', '不用重启整个服务', '消息平台', '应用连接', '#/system']) assert.ok(conn.includes(s), `连接页缺 ${s}`);
  const sys = read('../../frontend/src/pages/System.tsx');
  assert.ok(!sys.includes('WechatPanel'), '系统页不再重复放微信面板');
  assert.ok(sys.includes('#/engine?tab=connections'), '系统页保留去连接的入口');
  const plugins = read('../../frontend/src/pages/Plugins.tsx');
  assert.ok(plugins.includes('插件市场'));
  const server = read('../../server.mjs');
  for (const s of ['/api/wechat/start', '/api/wechat/login', '/api/mcp/connect', '/api/mcp/reconnect']) assert.ok(server.includes(s), `缺少热连接接口 ${s}`);
  // 路由接线
  assert.ok(read('../../frontend/src/hooks/useHashRoute.tsx').includes("'assistant'"));
  assert.ok(read('../../frontend/src/nav.ts').includes("assistant: '助手'"));
  assert.ok(read('../../frontend/src/nav.ts').includes("'assistant'"));
  assert.ok(read('../../frontend/src/components/shell/MobileMoreMenu.tsx').includes("route: 'assistant'"));
  assert.ok(read('../../frontend/src/AppLayout.tsx').includes('AssistantPage'));
  assert.ok(read('../../engine/route-labels.mjs').includes('assistant: "助手"'));
});
