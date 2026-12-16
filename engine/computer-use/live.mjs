// engine/computer-use/live.mjs —— 授权期间的连续画面流（2026-12-16）
//
// 借鉴 Freefall 的「连续屏幕流」：不再每次 observe 都拉起一次 PowerShell 截图。
// 观察过一次 screen 窗口后，后台跑一个常驻采集助手（live-capture.ps1），只为这个窗口
// 抓当前画面（~0.8s 一帧，写 latest.png / latest.jpg / meta.json）：
//   · observe mode:"screen" 若发现最新帧够新、窗口在前台 → 直接复用（更快、少一次冷启动）
//   · 前端可轮询 /api/computer/live 看实时预览（JPEG）
// 生命周期：只随授权存在（controller.clearState → stop）；窗口最小化/关闭时助手停止更新。
// 采集范围仅限授权窗口矩形；全屏采集与「实时多模态模型」不在这一层。

import { spawn as spawnProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./live-capture.ps1', import.meta.url));

export function createLiveStream({ enabled = true, spawn = spawnProcess, now = Date.now, log = () => {}, tmpRoot = os.tmpdir(), intervalMs = 800, freshnessMs = 4000, previewFreshMs = 5000, maxMinutes = 35 } = {}) {
  let ctx = null; // {handle, pid, dir, stopFile, child, alive}

  const stop = () => {
    const cur = ctx;
    ctx = null;
    if (!cur) return;
    try { fs.writeFileSync(path.join(cur.dir, 'stop'), 'stop'); } catch {}
    try { cur.child?.kill?.(); } catch {}
    try { fs.rmSync(cur.dir, { recursive: true, force: true }); } catch {}
  };

  const ensure = (target) => {
    if (!enabled || !target) return { ok: false, disabled: !enabled };
    // 2026-12-16：全屏连续流（Drive）——target.fullScreen=true，采集整个虚拟桌面。
    const full = target.fullScreen === true;
    const handle = full ? 'screen' : String(target.handle ?? '').trim();
    const pid = full ? 0 : (Number(target.pid) || 0);
    if (!full && !/^\d+$/.test(handle)) return { ok: false, error: '窗口 handle 无效，无法启动连续采集' };
    if (ctx && ctx.fullScreen === full && ctx.handle === handle && ctx.pid === pid && ctx.alive !== false) return { ok: true, reused: true };
    stop();
    let dir;
    try { dir = fs.mkdtempSync(path.join(tmpRoot, 'yuanshu-live-')); } catch (e) { return { ok: false, error: `无法创建实时画面目录：${String(e?.message || e).slice(0, 80)}` }; }
    const stopFile = path.join(dir, 'stop');
    let child;
    try {
      const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', SCRIPT, '-OutDir', dir, '-StopFile', stopFile];
      if (full) args.push('-FullScreen');
      else args.push('-Handle', handle, '-TargetPid', String(pid));
      args.push('-IntervalMs', String(intervalMs), '-MaxMinutes', String(maxMinutes));
      child = spawn('powershell.exe', args, { windowsHide: true, stdio: 'ignore' });
    } catch (e) {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
      return { ok: false, error: `无法启动连续采集：${String(e?.message || e).slice(0, 80)}` };
    }
    const cur = { fullScreen: full, handle, pid, dir, stopFile, child, alive: true };
    ctx = cur;
    child?.on?.('exit', () => { cur.alive = false; /* 保持 ctx 让最新帧可读；过期后 latestFor 自动不用 */ });
    try { log(`[computer-use] 连续画面流启动：${full ? '全屏' : 'handle=' + handle} 间隔 ${intervalMs}ms`); } catch {}
    return { ok: true };
  };

  const readMeta = () => {
    if (!ctx) return null;
    try { return JSON.parse(fs.readFileSync(path.join(ctx.dir, 'meta.json'), 'utf8')); } catch { return null; }
  };

  // observe 用：同一窗口 + 前台 + 足够新的 PNG 帧；否则返回 null（调用方回退到按需截图）。
  const latestFor = (target) => {
    if (!enabled || !ctx || !target) return null;
    const full = target.fullScreen === true;
    if (full !== (ctx.fullScreen === true)) return null;
    if ((full ? 'screen' : String(target.handle ?? '')) !== ctx.handle) return null;
    const meta = readMeta();
    if (!meta || String(meta.handle) !== ctx.handle) return null;
    if (!full && ctx.pid > 0 && Number(meta.pid) !== ctx.pid) return null;
    const at = Number(meta.at) || 0;
    if (!at || now() - at > freshnessMs) return null;
    if (!full && meta.foreground !== true) return null; // 非前台时可能被遮挡，回退到会激活窗口的按需截图
    const width = Number(meta.width), height = Number(meta.height), b = meta.bounds;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) return null;
    if (!b || Number(b.width) !== width || Number(b.height) !== height || !Number.isInteger(Number(b.x)) || !Number.isInteger(Number(b.y))) return null;
    const file = path.join(ctx.dir, 'latest.png');
    if (!fs.existsSync(file)) return null;
    return { file, meta: { ...meta, bounds: { x: Number(b.x), y: Number(b.y), width, height } } };
  };

  // 前端预览用：最新一帧 JPEG（data URL）+ 元信息。
  const snapshot = () => {
    if (!enabled) return { ok: false, error: '实时预览不可用（当前平台不支持）' };
    if (!ctx) return { ok: false, error: '还没有实时画面：先让元枢 observe 一次窗口的屏幕（observe mode:"screen"），预览会自动开始' };
    const meta = readMeta();
    const jpg = path.join(ctx.dir, 'latest.jpg');
    if (!meta || !fs.existsSync(jpg)) return { ok: false, error: '实时画面还没准备好（采集助手启动中，或窗口最小化/不可见）', handle: ctx.handle };
    let image = '';
    try { image = 'data:image/jpeg;base64,' + fs.readFileSync(jpg).toString('base64'); } catch { return { ok: false, error: '读取实时画面失败', handle: ctx.handle }; }
    const ageMs = Math.max(0, now() - (Number(meta.at) || 0));
    return {
      ok: true, handle: ctx.handle, fullScreen: ctx.fullScreen === true,
      title: String(meta.title || (ctx.fullScreen ? '全屏（虚拟桌面）' : '')).slice(0, 120),
      foreground: ctx.fullScreen ? true : meta.foreground === true, width: Number(meta.width) || 0, height: Number(meta.height) || 0,
      bounds: meta.bounds || null, at: Number(meta.at) || 0, ageMs, fresh: ageMs <= previewFreshMs, image,
    };
  };

  return { enabled, ensure, latestFor, snapshot, stop, isRunning: () => !!ctx && ctx.alive !== false };
}
