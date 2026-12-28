// engine/session-files.mjs —— 会话文件层（2026-08-20 从 server.mjs 拆出）
// 职责：会话文件扫描/解析/列表缓存/消息提取。纯文件操作 + 缓存，不依赖 HTTP/模型。
// 外部依赖通过 initSessionFiles 注入（与 engine/model-router.mjs 的 init 模式一致）：
//   sessionsDir  = SESSIONS_DIR（当前工作区会话目录）
//   workspaceCwd = CONFIG.cwd（用于列表 group 判定：workspace vs terminal）
import fs from "node:fs";
import path from "node:path";
import { Worker } from "node:worker_threads";
import { extractText, extractImages, extractFiles } from "./utils.mjs";
import { classifySessionGroup } from "./groups.mjs";

let _sessionsDir = "";
let _workspaceCwd = "";

// 将 JSONL 中可能出现的 ISO、数字秒/毫秒和本地时间统一转换为可比较的毫秒。
// 无效时间返回 null；调用方可再用文件 mtime 作为最终兜底。
export function timestampMs(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value < 1e12 ? value * 1000 : value;
  }
  const text = String(value ?? "").trim();
  if (!text) return null;
  if (/^\d+(?:\.\d+)?$/.test(text)) {
    const n = Number(text);
    if (Number.isFinite(n)) return n < 1e12 ? n * 1000 : n;
  }
  const parsed = Date.parse(text);
  return Number.isFinite(parsed) ? parsed : null;
}

// 会话排序规则：最后更新时间优先，其次文件 mtime、创建时间，最后用 id 保证确定性。
// 返回值遵循 Array#sort：负数表示 a 应排在 b 前面（默认最新在前）。
export function compareSessionTimes(a = {}, b = {}) {
  const au = timestampMs(a.updatedAt);
  const bu = timestampMs(b.updatedAt);
  if (au !== null || bu !== null) {
    if (au === null) return 1;
    if (bu === null) return -1;
    if (au !== bu) return bu - au;
  }
  const am = timestampMs(a.fileMtimeMs ?? a.mtime);
  const bm = timestampMs(b.fileMtimeMs ?? b.mtime);
  if (am !== null || bm !== null) {
    if (am === null) return 1;
    if (bm === null) return -1;
    if (am !== bm) return bm - am;
  }
  const ac = timestampMs(a.createdAt);
  const bc = timestampMs(b.createdAt);
  if (ac !== null || bc !== null) {
    if (ac === null) return 1;
    if (bc === null) return -1;
    if (ac !== bc) return bc - ac;
  }
  return String(a.id || a.file || "").localeCompare(String(b.id || b.file || ""));
}

export function initSessionFiles({ sessionsDir = "", workspaceCwd = "" } = {}) {
  invalidateSessionCache();
  _sessionsDir = sessionsDir;
  _workspaceCwd = workspaceCwd;
}

// ── 会话文件扫描（pi 会话格式 jsonl，跨所有 cwd 目录）──────────────
// 2026-08-20 恢复全目录扫描 + 前端按 group 分组：工作区会话一组，兼容终端会话（小语）单独一组
// 2026-10-24：**递归**收集会话文件（含按 cwd 命名的子目录）。
// 事故背景：会话实际落在 sessions/--D--pi-workspace--/ 这类子目录里，
// 而 self-model 与 dream-collector 都只 readdir 根目录 → 自我介绍显示"只聊过 4 次"、
// 做梦采集也只看得到 4 个 8 月的残留文件。这类"路径假设"必须走同一个函数，别再各写一份。
export function collectSessionFiles(root, { maxDepth = 4 } = {}) {
  const out = [];
  if (!root) return out;
  const walk = (dir, depth) => {
    if (depth > maxDepth) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return }
    for (const d of entries) {
      const full = path.join(dir, d.name);
      if (d.isDirectory()) {
        if (d.name === '.trash' || d.name.startsWith('.')) continue;
        walk(full, depth + 1);
      } else if (d.isFile() && d.name.endsWith('.jsonl')) {
        // 归档副本不是一次真实对话
        if (/\.(archive|bak)\.jsonl$/.test(d.name)) continue;
        out.push(full);
      }
    }
  };
  walk(root, 0);
  return out.sort();
}

export function scanSessionFiles() {
  const out = [];
  try {
    const root = _sessionsDir ? path.dirname(_sessionsDir) : "";
    if (!root) return out;
    for (const sub of fs.readdirSync(root)) {
      if (sub.startsWith(".")) continue; // 跳过 .trash 等隐藏目录
      const dir = path.join(root, sub);
      let st; try { st = fs.statSync(dir); } catch { continue; }
      if (!st.isDirectory()) continue;
      for (const f of fs.readdirSync(dir)) {
        if (f.endsWith(".jsonl")) out.push(path.join(dir, f));
      }
    }
  } catch {}
  return out;
}

export function parseSessionFile(file) {
  const info = { id: null, createdAt: null, updatedAt: null, name: null, preview: "", messageCount: 0, file, cwd: null, group: null };
  let latestTimestampMs = null;
  try {
    const lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean);
    for (const line of lines) {
      let e; try { e = JSON.parse(line); } catch { continue; }
      if (!e || typeof e !== "object") continue;
      if (!info.id && e.type === "session") {
        info.id = e.id; info.createdAt = e.timestamp; info.updatedAt = e.timestamp; info.cwd = e.cwd;
        latestTimestampMs = timestampMs(e.timestamp);
        continue;
      }
      if (e.timestamp) {
        const nextTimestampMs = timestampMs(e.timestamp);
        if (nextTimestampMs !== null && (latestTimestampMs === null || nextTimestampMs >= latestTimestampMs)) {
          info.updatedAt = e.timestamp;
          latestTimestampMs = nextTimestampMs;
        } else if (nextTimestampMs === null && latestTimestampMs === null) {
          // 全部时间都不可解析时，保留 JSONL 中最后一个时间字段，随后由文件 mtime 兜底排序。
          info.updatedAt = e.timestamp;
        }
      }
      if (e.type === "session_info") {
        if (e.name) info.name = e.name;
        if (e.group) info.group = e.group;
      }
      if (e.type === "message" && e.message?.role === "user") {
        info.messageCount++;
        if (!info.preview) {
          const t = extractText(e.message.content);
          if (t) info.preview = t.slice(0, 60);
        }
      }
    }
  } catch {}
  // 兜底：header 可能被重写丢失，从文件名 <ts>_<sessionId>.jsonl 提取
  if (!info.id) {
    const base = path.basename(file, ".jsonl");
    const m = base.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    if (m) info.id = m[0];
  }
  return info;
}

// ── 会话解析缓存（2026-08-19 索引优化）──
const fileCache = new Map(); // file -> { info, mtimeMs, size }
export function parseSessionFileCached(file) {
  try {
    const st = fs.statSync(file);
    const hit = fileCache.get(file);
    if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) return hit.info;
    const info = parseSessionFile(file);
    fileCache.set(file, { info, mtimeMs: st.mtimeMs, size: st.size });
    // 2026-10-22：512 → 4096。会话 1100+、总 485MB，小缓存导致每次全量扫都要重解析大半。
    if (fileCache.size > 4096) {
      let oldest = null;
      for (const [k, v] of fileCache) if (!oldest || v.mtimeMs < oldest.mtimeMs) oldest = { k, ...v };
      if (oldest) fileCache.delete(oldest.k);
    }
    return info;
  } catch {
    fileCache.delete(file);
    return parseSessionFile(file);
  }
}

function formatSessions(rows) {
  return rows
    .filter(s => s.id)
    .sort(compareSessionTimes)
    .map(s => ({
      id: s.id,
      name: s.name || (s.preview ? s.preview.slice(0, 20) : "新会话"),
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      preview: s.preview,
      messageCount: s.messageCount,
      file: s.file,
      cwd: s.cwd,
      group: classifySessionGroup({
        name: s.name || s.preview || "",
        cwd: s.cwd,
        group: s.group,
        workspaceCwd: _workspaceCwd,
      }),
    }));
}

// ── 会话列表缓存（避免每次请求全量扫描+解析所有 JSONL，会话多时性能瓶颈）──
let sessionListCache = null;
export function getSessionList() {
  if (!sessionListCache) sessionListCache = formatSessions(scanSessionFiles().map(file => ({
    ...parseSessionFileCached(file), fileMtimeMs: fileCache.get(file)?.mtimeMs,
  })));
  return sessionListCache;
}

// Cold JSONL parsing (including multi-MB lines) must not run on the HTTP thread.
// Transfer only summaries; unchanged files stay in the shared mtime cache.
let scanning = null;
function parseColdFiles(files) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./list-worker.mjs", import.meta.url), { workerData: files });
    worker.once("message", resolve);
    worker.once("error", reject);
    worker.once("exit", code => reject(new Error("session_list_worker_exit:" + code)));
  });
}
async function scanAsync() {
  const files = scanSessionFiles();
  const rows = new Map(), missing = [];
  for (let i = 0; i < files.length; i += 32) {
    await new Promise(resolve => setImmediate(resolve));
    for (const file of files.slice(i, i + 32)) {
      let st;
      try { st = fs.statSync(file); } catch { continue; }
      const hit = fileCache.get(file);
      if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) {
        rows.set(file, { ...hit.info, fileMtimeMs: st.mtimeMs });
      } else missing.push({ file, mtimeMs: st.mtimeMs, size: st.size });
    }
  }
  const parsed = missing.length ? await parseColdFiles(missing) : [];
  for (const {info, mtimeMs} of parsed) rows.set(info.file, { ...info, fileMtimeMs: mtimeMs });
  return { parsed, sessions: formatSessions([...rows.values()]) };
}
export function getSessionListAsync() {
  if (sessionListCache) return Promise.resolve(sessionListCache);
  if (scanning) return scanning;
  const pending = scanAsync().then(({parsed, sessions}) => {
    if (scanning === pending && !sessionListCache) {
      for (const row of parsed) fileCache.set(row.info.file, row);
      while (fileCache.size > 4096) fileCache.delete(fileCache.keys().next().value);
      sessionListCache = sessions;
    }
    return sessions;
  }).finally(() => { if (scanning === pending) scanning = null; });
  scanning = pending;
  return pending;
}
export function invalidateSessionCache() { sessionListCache = null; scanning = null; }

// A reconnect can race the list worker. Never build a second, synchronous
// index for GET messages. Match a unique SDK filename and verify the header;
// use the shared worker for large, ambiguous or legacy filenames.
export async function findSessionAsync(id) {
  if (!id) return null;
  const cached = sessionListCache?.find(s => s.id === id);
  if (cached) return cached;
  const candidates = scanSessionFiles().filter(file => {
    const stem = path.basename(file, ".jsonl");
    return stem === id || stem.endsWith("_" + id);
  });
  if (candidates.length === 1) {
    const file = candidates[0];
    try {
      const st = await fs.promises.stat(file);
      if (st.size <= 4 * 1024 * 1024) {
        const info = parseSessionFileCached(file);
        if (info.id === id) {
          if (sessionListCache && !sessionListCache.some(s => s.id === id)) invalidateSessionCache();
          return formatSessions([{ ...info, fileMtimeMs: st.mtimeMs }])[0];
        }
      }
    } catch { /* deleted or moved while locating the session */ }
  }
  if (sessionListCache) invalidateSessionCache();
  return (await getSessionListAsync()).find(s => s.id === id) || null;
}

// 按 id 查会话：缓存里没有就强制重扫一次再查。
// 为什么必须自愈（2026-09-18 真机 bug）：新建会话的 JSONL 是**懒落盘**的（SDK 在出现 assistant
// 消息前不写文件）。缓存可能在这之前就建好了，于是文件已经在盘上、列表里却没有它 →
// /api/sessions/<id>/messages 直接 404"会话不存在" → 前端上传后刷新消息拿不到 →
// 用户看到的就是"文件传上去了，聊天里没有"。
export function findSession(id) {
  if (!id) return null;
  const hit = getSessionList().find(s => s.id === id);
  if (hit) return hit;
  // 2026-10-22：缓存没命中时，**先按文件名后缀找那一个文件**再解析它。
  // 以前直接 invalidate + 全量重扫（1100 文件 / 485MB，同步解析），实测能把事件循环卡 60–180 秒，
  // watchdog 因此连续判死强杀，表现为"进程反复重启"。
  try {
    for (const file of scanSessionFiles()) {
      if (!path.basename(file).includes(id)) continue;
      const info = parseSessionFileCached(file);
      if (info?.id === id) {
        invalidateSessionCache(); // 列表需要下次重建（此时解析都命中缓存，代价很小）
        return getSessionList().find(s => s.id === id) || null;
      }
    }
  } catch {}
  invalidateSessionCache();
  return getSessionList().find(s => s.id === id) || null;
}

// 轻量读取会话文件 entries（只解析 JSONL 首部信息）
export function readEntriesFromFile(file) {
  const lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean);
  return lines.map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}

// 从会话最新 assistant 消息提取文件附件（供 SSE 实时推送）
export function extractMessageFiles(sm, baselineLines = 0) {
  try {
    const file = sm.sessionFile;
    if (!file || !fs.existsSync(file)) return [];
    const entries = readEntriesFromFile(file);
    // 只提取本次对话开始之后（baselineLines 之后）新增的 assistant 消息中的 file 块
    // 避免历史文件每次对话都被重新捞出来推送
    for (let i = entries.length - 1; i >= baselineLines; i--) {
      const e = entries[i];
      if (e?.type !== "message" || e?.message?.role !== "assistant") continue;
      const c = e.message.content;
      const files = extractFiles(c);
      if (files.length) return files;
    }
    return [];
  } catch { return []; }
}

// 从会话最新 assistant 消息提取图片附件（供 SSE 实时推送）
export function extractMessageImages(sm) {
  try {
    const file = sm.sessionFile;
    if (!file || !fs.existsSync(file)) return [];
    const entries = readEntriesFromFile(file);
    for (let i = entries.length - 1; i >= 0; i--) {
      const e = entries[i];
      if (e?.type !== "message" || e?.message?.role !== "assistant") continue;
      const images = extractImages(e.message.content);
      if (images.length) return images;
    }
    return [];
  } catch { return []; }
}
