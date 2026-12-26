import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { initDshKeys } from '../../engine/dsh-keys.mjs';
import { createRunEffects } from '../../engine/run-effects.mjs';
import { createTaskStageExecution } from '../../engine/task-stage-execution.mjs';
import { BASE_TOOL_SCHEMAS, createUnifiedToolExecutorGuarded } from '../../engine/tools/unified-tools.mjs';
import { initUnifiedChat, unifiedChat } from '../../engine/unified-chat.mjs';

const a = '输出/a.json';
const b = '输出/b.json';
const message = '生成并交付输出/a.json和输出/b.json';
const plan = { stages: [
  { id: 'first', goal: '交付 A', dependsOn: [], outputs: [{ path: a, check: 'json' }] },
  { id: 'second', goal: '交付 B', dependsOn: ['first'], outputs: [{ path: b, check: 'json' }] },
] };
const call = (id, name, args) => ({ id, type: 'function', function: { name, arguments: JSON.stringify(args) } });
const write = (id, file, content) => call(id, 'write', { path: file, content });
const accept = id => call('accept-' + id, 'task_stage_accept', { id });
const tools = calls => ({ tool_calls: calls.map((item, index) => ({ ...item, index })), content: null });
const answer = content => ({ content });

async function fixture(t, responses) {
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-stage-chain-'));
  t.after(() => fs.rmSync(wsRoot, { recursive: true, force: true }));
  const requests = [];
  const server = http.createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const reply = responses[requests.push(JSON.parse(body)) - 1];
    if (!reply) { res.writeHead(400).end(); return; }
    const finish_reason = reply.tool_calls ? 'tool_calls' : 'stop';
    const value = { id: 'local-model', model: 'fixture', choices: [{ index: 0, message: reply, finish_reason }] };
    if (requests.at(-1).stream) {
      const frame = { ...value, choices: [{ index: 0, delta: reply, finish_reason }] };
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      res.end('data: ' + JSON.stringify(frame) + '\n\ndata: [DONE]\n\n');
    } else {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(value));
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const model = { provider: 'stage-test', id: 'fixture', baseUrl: 'http://127.0.0.1:' + server.address().port + '/v1',
    api: 'openai-completions', maxTokens: 8192 };
  const readJsonFile = file => file === 'auth' ? { [model.provider]: { key: 'fake' } } : { [model.provider]: { models: [model] } };
  const execute = createUnifiedToolExecutorGuarded({ cwd: () => wsRoot, onLog: () => {} });
  const dispatched = [];
  initDshKeys({ authPath: 'auth', modelsPath: 'models', readJsonFile });
  initUnifiedChat({ authPath: 'auth', modelsPath: 'models', readJsonFile, getModelList: () => [model], cwd: wsRoot,
    UNIFIED_TOOLS: BASE_TOOL_SCHEMAS.filter(tool => ['write', 'edit', 'read'].includes(tool.function.name)),
    executeUnifiedTool: async (name, args, ctx) => { dispatched.push({ name, args }); return execute(name, args, ctx); } });
  const runId = 'tool-chain';
  const effects = createRunEffects({ rootDir: wsRoot });
  effects.initialize(runId);
  let state;
  const createStage = () => createTaskStageExecution({ runId, wsRoot, effects, message, restored: state, save: next => { state = structuredClone(next); } });
  const start = (opts = {}) => unifiedChat(model, [{ role: 'user', content: message }], {
    executionContext: { runId, attempt: 1 }, effects, sandboxMode: 'workspace-write', sandboxWsRoot: wsRoot,
    taskStage: createStage(), ...opts,
  });
  return { wsRoot, runId, effects, createStage, start, dispatched, requests, get state() { return state; } };
}

test('客户端缺构建器时保留检查点并由宿主收尾，不传递模型成功文本', async t => {
  const f = await fixture(t, [answer('全部完成')]);
  const checkpoints = [];
  const taskStage = createTaskStageExecution({ runId: f.runId, wsRoot: f.wsRoot, effects: f.effects,
    message: '重新打包四大客户端，安卓上次闪退', host: {}, save() {} });
  const result = await f.start({ taskStage, onCheckpoint: p => checkpoints.push(p) });
  assert.equal(result.paused, true);
  assert.match(result.message, /未配置受信构建/);
  assert.ok(checkpoints.at(-1).messages.some(m => m.role === 'user'));
  assert.equal(f.requests.length, 0);
});

test('后台工具链拦截提前收尾，仅重试坏 JSON 所在阶段', async t => {
  const f = await fixture(t, [
    answer('提前宣告完成'),
    tools([call('plan', 'task_stage_plan', plan)]),
    tools([write('a', a, '{}'), accept('first')]),
    tools([write('broken-b', b, '{'), accept('second')]),
    tools([write('fixed-b', b, '{"fixed":true}'), call('recheck', 'task_stage_accept', { id: 'second' })]),
    answer('两份 JSON 已通过检查。'),
  ]);
  const deltas = [];
  const result = await f.start({ onDelta: text => deltas.push(text) });
  assert.equal(result.text, '两份 JSON 已通过检查。', JSON.stringify({ error: result.error, dispatched: f.dispatched,
    tools: f.requests.at(-1)?.messages.filter(m => m.role === 'tool') }));
  assert.deepEqual(deltas, []);
  assert.equal(f.requests.length, 6);
  assert.deepEqual(f.state.stages.map(({ status, attempts }) => [status, attempts]), [['passed', 1], ['passed', 2]]);
  assert.deepEqual(f.dispatched.map(row => path.basename(row.args.path)), ['a.json', 'b.json', 'b.json']);
  assert.equal(fs.readFileSync(path.join(f.wsRoot, b), 'utf8'), '{"fixed":true}');
  assert.equal(f.createStage().check().complete, true);
});

for (const stoppedAt of ['write', 'task_stage_accept']) {
  test('从 tool_plan 恢复仅复用已经落盘的写入或验收：' + stoppedAt, async t => {
    const f = await fixture(t, [
      tools([call('plan', 'task_stage_plan', plan)]),
      tools([write('a', a, '{}'), accept('first')]),
      tools([write('b', b, '{}'), accept('second')]),
      answer('两份交付已验收。'),
    ]);
    const abort = new AbortController();
    let pending;
    let committedKey;
    const complete = f.effects.complete;
    if (stoppedAt === 'task_stage_accept') {
      f.effects.complete = (runId, key, result) => {
        if (!committedKey && key.startsWith('task_stage_accept:')) { committedKey = key; return; }
        return complete(runId, key, result);
      };
    }
    await f.start({
      signal: abort.signal,
      onCheckpoint: cp => { if (cp.phase === 'tool_plan') pending = structuredClone(cp); },
      onToolEnd: (_id, name) => { if (name === stoppedAt) abort.abort(); },
    });
    assert.equal(f.requests.length, 2);
    assert.deepEqual(f.dispatched.map(item => path.basename(item.args.path)), ['a.json']);
    if (committedKey) {
      assert.equal(f.state.control.key, committedKey);
      assert.equal(f.effects.get(f.runId, committedKey).state, 'started');
    }
    const recovered = [];
    const result = await f.start({
      resumeSnapshot: pending,
      resumeCheckpointKind: 'tool_plan',
      resumeToolPlan: pending.toolPlan,
      onToolEnd: (_id, name, _args, out) => { if (out.reused) recovered.push(name); },
    });
    assert.equal(result.text, '两份交付已验收。');
    assert.deepEqual(recovered, committedKey ? ['write', 'task_stage_accept'] : ['write']);
    assert.deepEqual(f.dispatched.map(item => path.basename(item.args.path)), ['a.json', 'b.json']);
    assert.deepEqual(f.state.stages.map(({ status, attempts }) => [status, attempts]), [['passed', 1], ['passed', 1]]);
    if (committedKey) assert.equal(f.effects.get(f.runId, committedKey).state, 'completed');
  });
}
