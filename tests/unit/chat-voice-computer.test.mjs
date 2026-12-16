import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createChatVoiceTools, computerTools, computerInstructions, taskInstructions } from '../../engine/chat-voice-tools.mjs';

// 2026-12-16：语音驾驶——实时语音通话里的模型可调用 computer_drive / computer_stop；
// 真正的驾驶循环与安全门在 server 侧（要求桌面授权+全屏+trust），这里测工具层约束与接线。

function fixture(t, computer, extra = {}) {
  const events = [], replies = [];
  const handler = createChatVoiceTools({
    conversationId: 'origin', callPrefix: 'ticket',
    runtime: { list: async () => [], submit: async () => ({ id: 'g', tasks: [] }) },
    canAccess: () => true, emit: (e) => events.push(e), reply: (id, result) => replies.push({ id, result }),
    computer, ...extra,
  });
  t.after(() => handler.close());
  return { handler, replies, events };
}
const call = (name, args, call_id = 'c1') => ({ call_id, name, arguments: JSON.stringify(args) });

test('computer_drive 把 goal/conversationId/maxSteps 交给驾驶处理器，结果原样回给语音模型', async (t) => {
  const drives = [];
  const f = fixture(t, { drive: async (input) => { drives.push(input); return { ok: true, done: true, summary: '已打开记事本', stepsTaken: 2 }; } });
  await f.handler.call(call('computer_drive', { goal: '打开记事本', maxSteps: 5 }));
  assert.deepEqual(drives, [{ conversationId: 'origin', goal: '打开记事本', maxSteps: 5 }]);
  assert.deepEqual(f.replies, [{ id: 'c1', result: { ok: true, done: true, summary: '已打开记事本', stepsTaken: 2 } }]);
  // 默认 maxSteps 不传
  await f.handler.call(call('computer_drive', { goal: '保存文件' }, 'c2'));
  assert.deepEqual(drives[1], { conversationId: 'origin', goal: '保存文件', maxSteps: undefined });
});

test('computer_drive 参数被严格限制：不得带权限/会话覆盖字段，goal 必填，maxSteps 范围受限', async (t) => {
  let calls = 0;
  const f = fixture(t, { drive: async () => { calls++; return { ok: true }; } });
  const bad = [
    { goal: 'x', conversationId: 'foreign' },
    { goal: 'x', trust: true },
    { goal: '' },
    { goal: 'x', maxSteps: 0 },
    { goal: 'x', maxSteps: 31 },
    { goal: 'x', maxSteps: 1.5 },
    { maxSteps: 3 },
  ];
  for (let i = 0; i < bad.length; i++) await f.handler.call(call('computer_drive', bad[i], 'b' + i));
  assert.equal(calls, 0, '非法参数不得触发驾驶');
  assert.ok(f.replies.length === bad.length);
  assert.ok(f.replies.every((r) => r.result && r.result.error));
});

test('computer_drive 失败/抛错时返回结构化错误；computer_stop 只带 conversationId', async (t) => {
  const stops = [];
  const f = fixture(t, { drive: async () => { throw new Error('boom'); }, stop: async (input) => { stops.push(input); return { ok: true, message: 'stopped' }; } });
  await f.handler.call(call('computer_drive', { goal: 'x' }, 'e1'));
  assert.deepEqual(f.replies.at(-1).result, { ok: false, error: 'computer_drive_failed' });
  await f.handler.call(call('computer_stop', {}, 'e2'));
  assert.deepEqual(stops, [{ conversationId: 'origin' }]);
  assert.deepEqual(f.replies.at(-1), { id: 'e2', result: { ok: true, message: 'stopped' } });
  // stop 不接受额外参数
  await f.handler.call(call('computer_stop', { conversationId: 'foreign' }, 'e3'));
  assert.ok(f.replies.at(-1).result.error);
  assert.equal(stops.length, 1);
});

test('没有注入 computer 依赖时，语音模型不能用这两个工具（向后兼容）', async (t) => {
  const f = fixture(t, null);
  await f.handler.call(call('computer_drive', { goal: '打开记事本' }, 'n1'));
  assert.ok(f.replies.at(-1).result.error);
  await f.handler.call(call('computer_stop', {}, 'n2'));
  assert.ok(f.replies.at(-1).result.error);
});

test('工具与 instructions 声明齐全；bridge 只在有 computer 时追加；server 侧门禁齐全', () => {
  assert.equal(computerTools.length, 2);
  assert.deepEqual(computerTools.map((x) => x.function.name).sort(), ['computer_drive', 'computer_stop']);
  assert.equal(computerTools[0].function.parameters.required[0], 'goal');
  assert.equal(computerTools[0].function.parameters.additionalProperties, false);
  assert.match(computerInstructions, /computer_drive/);
  assert.match(computerInstructions, /computer_stop/);
  assert.match(taskInstructions, /propose_tasks/);

  const bridge = fs.readFileSync(new URL('../../engine/chat-voice-bridge.mjs', import.meta.url), 'utf8');
  for (const w of ['computerTools', 'computerInstructions', 'createChatVoiceTools({ runtime, conversationId: claim.conversationId, computer', 'computer ? [...taskTools, ...computerTools] : taskTools']) assert.ok(bridge.includes(w), w);
  const server = fs.readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8');
  for (const w of ['computer: {', 'desktop_not_authorized', 'trust_required', 'fullscreen_required', "window: 'screen'", 'runDesktopDrive({']) assert.ok(server.includes(w), w);
  const panel = fs.readFileSync(new URL('../../frontend/src/components/panels/ComputerUsePanel.tsx', import.meta.url), 'utf8');
  assert.ok(panel.includes('语音驾驶') && panel.includes('computer_drive') && panel.includes('computer_stop'));
});
