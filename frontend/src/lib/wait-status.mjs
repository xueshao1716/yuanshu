// 等待态提示（2026-12-25，借鉴 Aieyra With 的等待阶段可观测性）：
// 只根据真实流事件算静默秒数（ChatArea 的 lastEventAtRef 只在收到事件时更新，不会被心跳重置），
// 按阶段给出可读状态：模型深度思考 / 工具执行 / 等待模型输出 / 等待续写；10s 起轻提示，45s 起加强，600s 仍是旧的黄色告警。
export const WAIT_HINT_MS = 10_000;
export const WAIT_DEEP_MS = 45_000;
export const WAIT_WARN_MS = 600_000;

export function waitStatus({ streaming = false, idleSeconds = 0, think = '', thinkDone = false, tools = [], hasText = false } = {}) {
  if (!streaming) return { show: false, level: 'idle', phase: '', label: '' };
  const ms = Math.max(0, Number(idleSeconds) || 0) * 1000;
  if (ms < WAIT_HINT_MS) return { show: false, level: 'idle', phase: '', label: '' };
  let phase = '等待模型输出';
  if (think && !thinkDone) phase = '模型深度思考中';
  const running = (Array.isArray(tools) ? tools : []).find(t => t && t.running);
  if (running) phase = running.name ? `工具执行中（${String(running.name).slice(0, 24)}）` : '工具执行中';
  if (hasText && phase === '等待模型输出') phase = '等待模型继续输出';
  const level = ms >= WAIT_WARN_MS ? 'warn' : ms >= WAIT_DEEP_MS ? 'deep' : 'hint';
  return { show: true, level, phase, label: `${phase} · 已 ${Math.floor(ms / 1000)} 秒没有新内容` };
}
