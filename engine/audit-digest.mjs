// 动作审计按天摘要（2026-12-20）：
// 动作审计.jsonl 已到 10MB+（28k 行），整文件 read 既被截断又浪费上下文；
// 现在日报/晚报只拿「按天压缩摘要」：当日成功/失败/工具计数/最近 N 条完成动作/文件最新时间，
// 同时把摘要写成 记忆/运行时/动作审计/YYYY-MM-DD.md（小文件），原始 JSONL 作为冷数据保留。
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const pad2 = n => String(n).padStart(2, '0');
export const AUDIT_REL = path.join('记忆', '运行时', '动作审计.jsonl');
export const AUDIT_DAY_DIR_REL = path.join('记忆', '运行时', '动作审计');

export function localDay(ms) {
  const d = new Date(Number(ms));
  if (!Number.isFinite(d.getTime())) return '';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function clock(ms) {
  const d = new Date(Number(ms));
  if (!Number.isFinite(d.getTime())) return '--:--:--';
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}
export function stamp(ms) {
  const d = new Date(Number(ms));
  if (!Number.isFinite(d.getTime())) return '';
  return `${localDay(ms)} ${clock(ms)}`;
}
export function clipLine(s, max = 100) {
  return [...String(s ?? '').replace(/\s+/g, ' ').trim()].slice(0, max).join('');
}
export function auditArgsText(argsPreview) {
  const raw = String(argsPreview || '').trim();
  if (!raw) return '';
  let obj = null;
  try { obj = JSON.parse(raw); } catch {}
  if (obj && typeof obj === 'object') {
    for (const k of ['command', 'cmd', 'path', 'file', 'query', 'prompt', 'problem', 'text', 'action', 'name']) {
      if (obj[k] !== undefined && obj[k] !== '') return clipLine(obj[k], 100);
    }
    return clipLine(JSON.stringify(obj), 100);
  }
  return clipLine(raw, 100);
}
function errorText(row) {
  if (!row || row.ok !== false) return '';
  return clipLine(row.error || row.resultPreview || '', 80);
}
function formatMs(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n < 0) return '';
  if (n < 1000) return `${Math.round(n)}ms`;
  if (n < 60000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}s`;
  return `${Math.floor(n / 60000)}m${Math.round((n % 60000) / 1000)}s`;
}

/** 流式累计器：内存只保留当日计数、before 行 args 映射和最近 limit 条完成动作。 */
function createAccumulator({ day, limit = 20, now = Date.now() } = {}) {
  const target = DAY_RE.test(String(day || '')) ? String(day) : localDay(now);
  const lim = Math.max(1, Math.min(50, Math.floor(Number(limit)) || 20));
  const before = new Map();
  const runs = new Set();
  const sessions = new Set();
  const tools = {};
  const latest = [];
  let totalLines = 0, latestAt = 0;
  let dayRows = 0, actions = 0, ok = 0, failed = 0, firstAt = 0, lastAt = 0;
  return {
    get totalLines() { return totalLines; },
    push(row) {
      if (!row || typeof row !== 'object') return;
      const at = Number(row.at ?? row.ts);
      if (!Number.isFinite(at)) return;
      totalLines++;
      if (at > latestAt) latestAt = at;
      if (localDay(at) !== target) return;
      dayRows++;
      if (!firstAt || at < firstAt) firstAt = at;
      if (at > lastAt) lastAt = at;
      if (row.runId) runs.add(String(row.runId));
      const sess = row.sessionId || row.session;
      if (sess) sessions.add(String(sess));
      const phase = String(row.phase || '');
      if (phase === 'before') {
        if (row.argsHash) before.set(String(row.argsHash), row.argsPreview || '');
        return;
      }
      if (phase && phase !== 'after') return;
      if (phase !== 'after' && row.ok === undefined) return;
      actions++;
      if (row.ok === true) ok++;
      else if (row.ok === false) failed++;
      const tool = String(row.tool || 'unknown');
      tools[tool] = (tools[tool] || 0) + 1;
      const argsRaw = row.argsPreview || (row.argsHash ? before.get(String(row.argsHash)) : '') || '';
      latest.push({
        at, time: clock(at), tool, ok: row.ok, ms: Number.isFinite(Number(row.ms)) ? Number(row.ms) : null,
        args: auditArgsText(argsRaw), error: errorText(row),
      });
      if (latest.length > lim) latest.shift();
    },
    finish({ fileBytes = 0, fileMtime = 0 } = {}) {
      return {
        day: target, totalRows: dayRows, actions, ok, failed,
        tools: Object.fromEntries(Object.entries(tools).sort((a, b) => b[1] - a[1])),
        runCount: runs.size, sessionCount: sessions.size, firstAt, lastAt,
        latestAt, totalLines, fileBytes, fileMtime,
        latest: latest.slice().reverse(), // 新的在前
      };
    },
  };
}

export function summarizeAuditRows(rows, { day, limit = 20, now = Date.now(), fileBytes = 0, fileMtime = 0 } = {}) {
  const acc = createAccumulator({ day, limit, now });
  for (const r of Array.isArray(rows) ? rows : []) acc.push(r);
  return acc.finish({ fileBytes, fileMtime });
}

export function renderAuditDigest(summary) {
  const lines = [];
  lines.push(`# 动作审计日报 · ${summary.day}`);
  lines.push(`> 数据源：记忆/运行时/动作审计.jsonl（${(Number(summary.fileBytes || 0) / 1048576).toFixed(2)} MB，共 ${summary.totalLines} 行）；文件最新一条：${summary.latestAt ? stamp(summary.latestAt) : '（无）'}`);
  lines.push(`> 这是按天压缩摘要（${summary.totalRows} 行 → 统计 + 最近 ${summary.latest.length} 条完成动作）；完整审计留在原始 JSONL，不要整文件喂给模型。`);
  lines.push('');
  lines.push('## 当天概览');
  lines.push(`- 完成动作 ${summary.actions} 次（成功 ${summary.ok} / 失败 ${summary.failed}）；涉及 ${summary.runCount} 个 run、${summary.sessionCount} 个 session`);
  lines.push(`- 当天最早 ${summary.firstAt ? stamp(summary.firstAt) : '—'}；最晚 ${summary.lastAt ? stamp(summary.lastAt) : '—'}`);
  const toolText = Object.entries(summary.tools).map(([n, c]) => `${n}×${c}`).join('、') || '无';
  lines.push(`- 工具计数：${toolText}`);
  lines.push('');
  lines.push('## 最近完成动作（新的在前）');
  if (!summary.latest.length) lines.push('- 当天没有完成的动作记录。');
  for (const a of summary.latest) {
    const status = a.ok === false ? `❌${a.error ? ` 失败：${a.error}` : ' 失败'}` : '✅';
    const dur = a.ms == null ? '' : ` · ${formatMs(a.ms)}`;
    const arg = a.args ? ` · \`${a.args}\`` : '';
    lines.push(`- ${a.time} · ${a.tool} · ${status}${dur}${arg}`);
  }
  let text = lines.join('\n');
  const MAX = 7000;
  if (text.length > MAX) text = text.slice(0, MAX - 120) + '\n…[摘要已截断：调小 limit 或指定 day 再看；原始数据在未截断的文件里]';
  return text;
}

export async function buildAuditDigest(wsRoot, { day, limit = 20, now = Date.now(), write = true } = {}) {
  const root = String(wsRoot || '.');
  const file = path.join(root, AUDIT_REL);
  if (!fs.existsSync(file)) return { ok: false, error: `动作审计文件不存在: ${file}` };
  const st = fs.statSync(file);
  const acc = createAccumulator({ day, limit, now });
  let invalidRows = 0;
  const rl = readline.createInterface({ input: fs.createReadStream(file, 'utf8'), crlfDelay: Infinity });
  try {
    for await (const line of rl) {
      if (!line.trim()) continue;
      let row = null;
      try { row = JSON.parse(line); } catch { invalidRows++; continue; }
      const at = Number(row?.at ?? row?.ts);
      if (!Number.isFinite(at) || !row?.phase) { invalidRows++; continue; }
      if (at > Number(now)) continue;
      acc.push(row);
    }
  } finally { rl.close(); }
  const summary = acc.finish({ fileBytes: st.size, fileMtime: st.mtimeMs });
  if (invalidRows) summary.invalidRows = invalidRows;
  const text = renderAuditDigest(summary);
  let digestPath = '';
  if (write) {
    digestPath = path.join(root, AUDIT_DAY_DIR_REL, `${summary.day}.md`);
    fs.mkdirSync(path.dirname(digestPath), { recursive: true });
    fs.writeFileSync(digestPath, text + '\n', 'utf8');
  }
  return { ok: true, text, digestPath, summary };
}
