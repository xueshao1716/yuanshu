import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { waitStatus, WAIT_HINT_MS, WAIT_DEEP_MS, WAIT_WARN_MS } from '../../frontend/src/lib/wait-status.mjs';

// 2026-12-25：等待态可观测（借鉴 Aieyra With）：10s 轻提示、45s 加强、600s 旧告警；按真实阶段显示。
test('阈值：非流式/不足 10s 不显示；10s hint；45s deep；600s warn', () => {
  assert.equal(waitStatus({ streaming: false, idleSeconds: 30 }).show, false);
  assert.equal(waitStatus({ streaming: true, idleSeconds: 9 }).show, false);
  assert.equal(waitStatus({ streaming: true, idleSeconds: 10 }).level, 'hint');
  assert.equal(waitStatus({ streaming: true, idleSeconds: 45 }).level, 'deep');
  assert.equal(waitStatus({ streaming: true, idleSeconds: 600 }).level, 'warn');
  assert.equal(WAIT_HINT_MS, 10000); assert.equal(WAIT_DEEP_MS, 45000); assert.equal(WAIT_WARN_MS, 600000);
});

test('阶段识别：深度思考 / 工具执行 / 等待输出 / 等待续写', () => {
  let s = waitStatus({ streaming: true, idleSeconds: 20, think: '在推理', thinkDone: false });
  assert.equal(s.phase, '模型深度思考中'); assert.match(s.label, /已 20 秒没有新内容/);
  s = waitStatus({ streaming: true, idleSeconds: 60, think: '在推理', thinkDone: false });
  assert.equal(s.level, 'deep'); assert.match(s.label, /模型深度思考中/);
  s = waitStatus({ streaming: true, idleSeconds: 12, tools: [{ name: 'bash', running: true }, { name: 'read', running: false }] });
  assert.match(s.phase, /工具执行中（bash）/);
  s = waitStatus({ streaming: true, idleSeconds: 12, tools: [{ name: 'read', running: false }], hasText: true });
  assert.equal(s.phase, '等待模型继续输出');
  s = waitStatus({ streaming: true, idleSeconds: 12, hasText: false });
  assert.equal(s.phase, '等待模型输出');
});

test('接线契约：ChatArea 用 waitStatus 显示轻量等待提示；心跳不参与 idleSeconds 的计算（仅 lastEventAtRef 事件更新）', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const chat = read('../../frontend/src/components/chat/ChatArea.tsx');
  assert.ok(chat.includes("from '../../lib/wait-status.mjs'"));
  assert.ok(chat.includes('waitStatus({'));
  assert.ok(chat.includes("wait.show && wait.level !== 'warn'"));
  assert.ok(chat.includes('任务仍在运行'));
  assert.ok(chat.includes('lastEventAtRef.current = Date.now()'));
  assert.ok(!/setInterval[\s\S]{0,300}lastEventAtRef\.current\s*=\s*Date\.now\(\)/.test(chat), '空闲计时器不应重置 lastEventAtRef');
  const helper = read('../../frontend/src/lib/wait-status.mjs');
  assert.ok(helper.includes('模型深度思考中') && helper.includes('工具执行中') && helper.includes('等待模型继续输出'));
});
