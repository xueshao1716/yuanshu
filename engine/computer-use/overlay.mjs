// cua-overlay.mjs —— Phase 4 视觉反馈：目标窗口高亮边框 + 虚拟指针（2026-12-25）
// 每次 observe / 动作成功后，异步拉起一个 WPF 透明点击穿透覆盖层（cua-overlay.ps1），
// 显示约 0.9 秒后自动淡出关闭。覆盖层只读屏幕坐标，不接收点击、不抢焦点。
// 失败/超时/非 Windows 一律静默忽略——视觉反馈绝不能阻塞或影响电脑操作本身。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn as spawnProcess } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const OVERLAY_SCRIPT = path.join(__dirname, 'cua-overlay.ps1');
const POWERSHELL = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

export function createOverlay({ enabled = process.platform === 'win32', scriptPath = OVERLAY_SCRIPT, spawnImpl = spawnProcess, platform = process.platform } = {}) {
  return function showOverlay(payload = {}) {
    if (!enabled || platform !== 'win32') return false;
    const b = payload.bounds;
    if (!b || !Number.isFinite(Number(b.x)) || !Number.isFinite(Number(b.y)) || !(Number(b.width) > 0) || !(Number(b.height) > 0)) return false;
    const duration = Math.min(3000, Math.max(300, Number(payload.durationMs) || 900));
    const points = (Array.isArray(payload.points) ? payload.points : [])
      .filter(p => Array.isArray(p) && p.length === 2 && p.every(n => Number.isFinite(Number(n))))
      .slice(0, 2).map(p => [Math.round(Number(p[0])), Math.round(Number(p[1]))]);
    const body = JSON.stringify({
      bounds: { x: Math.round(Number(b.x)), y: Math.round(Number(b.y)), width: Math.round(Number(b.width)), height: Math.round(Number(b.height)) },
      points, action: String(payload.action || ''), mode: String(payload.mode || ''), title: String(payload.title || '').slice(0, 60), durationMs: duration,
    });
    try {
      const child = spawnImpl(POWERSHELL, ['-NoProfile', '-Sta', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', scriptPath, '-DurationMs', String(duration)], {
        windowsHide: true, stdio: ['pipe', 'ignore', 'ignore'], detached: true,
      });
      child?.on?.('error', () => {});
      child?.stdin?.on?.('error', () => {});
      try { child.stdin.end(body); } catch {}
      try { child.unref(); } catch {}
      return true;
    } catch { return false; }
  };
}

export default createOverlay;
