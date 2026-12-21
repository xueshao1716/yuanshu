// 自动跟进（2026-12-21）：把每天的动作审计+例行任务自动收成两份小记录，不让工作记忆/动手记录再靠人手动更新：
//   文档/动手记录/YYYY-MM-DD.md  —— 当天动手记录（自动生成，与手动报告并存）
//   记忆/工作记忆.md             —— 顶部维护一块 <!-- auto-followup --> 自动跟进摘要，原始交接正文保留在下面
// 由 server 每 5 分钟检查一次：动作审计文件有变化或换天就重新生成；纯本地读写，不调用模型、不花钱。
import fs from 'node:fs';
import path from 'node:path';
import { buildAuditDigest, localDay, stamp, clipLine } from './audit-digest.mjs';
import { taskAttention } from './task-center.mjs';

export const FOLLOWUP_STATE_REL = path.join('记忆', '运行时', '自动跟进.json');
export const WORK_MEMORY_REL = path.join('记忆', '工作记忆.md');
export const HANDS_ON_DIR_REL = path.join('文档', '动手记录');
export const AUTO_START = '<!-- auto-followup:start -->';
export const AUTO_END = '<!-- auto-followup:end -->';
const BACKFILL_DAYS = 2; // 自动补生成最近两个没有文件的过去工作日（不动已有手动/自动文件）

const pad2 = n => String(n).padStart(2, '0');
const dayMs = (d) => { const [y, m, dd] = String(d).split('-').map(Number); return new Date(y, m - 1, dd).getTime(); };
const daysBetween = (a, b) => Math.round((dayMs(a) - dayMs(b)) / 86400000);
const shiftDay = (d, n) => { const dt = new Date(dayMs(d) + n * 86400000); return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`; };
const safeRel = (wsRoot, rel) => path.join(wsRoot, rel);
function atomicWrite(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, text, 'utf8');
  fs.renameSync(tmp, file);
}

export function taskStatsForDay(tasks = [], day) {
  const out = { total: 0, ok: 0, failed: 0, other: 0, okLabels: [], failedLabels: [] };
  for (const t of Array.isArray(tasks) ? tasks : []) {
    for (const h of Array.isArray(t?.history) ? t.history : []) {
      const at = Number(h?.startedAt);
      if (!Number.isFinite(at) || localDay(at) !== day) continue;
      out.total++;
      const label = String(t.label || t.id || '任务');
      if (h.status === 'ok') { out.ok++; if (out.okLabels.length < 8 && !out.okLabels.includes(label)) out.okLabels.push(label); }
      else if (['error', 'missed', 'interrupted'].includes(h.status)) { out.failed++; if (out.failedLabels.length < 8) out.failedLabels.push(`${label}(${h.status})`); }
      else out.other++;
    }
  }
  return out;
}

export function followupAttention(tasks = []) {
  const out = [];
  for (const t of Array.isArray(tasks) ? tasks : []) {
    const a = taskAttention(t);
    if (!a) continue;
    out.push({ id: t.id, label: String(t.label || t.id || '任务'), message: a.message });
    if (out.length >= 8) break;
  }
  return out;
}

const toolLine = (tools = {}) => Object.entries(tools).map(([n, c]) => `${n}×${c}`).join('、') || '无';
const actionLine = (a) => `${a.time} · ${a.tool} · ${a.ok === false ? `❌${a.error ? ' ' + a.error : ''}` : '✅'}${a.ms == null ? '' : ` · ${a.ms}ms`}${a.args ? ` · \`${a.args}\`` : ''}`;

export function renderHandsOnRecord({ day, summary, taskStats, attention = [], generatedAt = Date.now() }) {
  const lines = [];
  lines.push(`# ${day} 动手记录（自动生成）`);
  lines.push(`> 自动生成于 ${stamp(generatedAt)}；来源：动作审计 + 例行任务记录。手写报告可另存 ${day}-<runid>-<标题>.md，不会覆盖本文件。`);
  lines.push('');
  lines.push('## 今日动作概览');
  lines.push(`- 完成动作 ${summary.actions} 次（成功 ${summary.ok} / 失败 ${summary.failed}）；涉及 ${summary.runCount} 个 run、${summary.sessionCount} 个 session`);
  lines.push(`- 工具计数：${toolLine(summary.tools)}`);
  lines.push(`- 动作时间：${summary.firstAt ? stamp(summary.firstAt) : '—'} → ${summary.lastAt ? stamp(summary.lastAt) : '—'}`);
  lines.push('');
  lines.push('## 今日例行任务');
  if (taskStats.total) {
    lines.push(`- 运行 ${taskStats.total} 次：成功 ${taskStats.ok} / 失败 ${taskStats.failed}${taskStats.other ? ` / 其他 ${taskStats.other}` : ''}`);
    if (taskStats.okLabels.length) lines.push(`- 成功：${taskStats.okLabels.join('、')}`);
    if (taskStats.failedLabels.length) lines.push(`- 失败：${taskStats.failedLabels.join('、')}`);
  } else lines.push('- 今天没有例行任务运行记录。');
  lines.push('');
  lines.push('## 最近动作（最多 20 条，新的在前）');
  const latest = (summary.latest || []).slice(0, 20);
  if (!latest.length) lines.push('- 今天没有完成的动作记录。');
  for (const a of latest) lines.push(`- ${actionLine(a)}`);
  lines.push('');
  lines.push('## 需要跟进');
  const failedActions = (summary.latest || []).filter(a => a.ok === false).slice(0, 5);
  if (failedActions.length) {
    lines.push(`- 失败动作 ${summary.failed} 次（最近 ${failedActions.length} 条）：`);
    for (const a of failedActions) lines.push(`  - ${actionLine(a)}`);
  }
  if (attention.length) {
    lines.push(`- 需要处理的例行任务 ${attention.length} 个：`);
    for (const a of attention) lines.push(`  - ${a.label}：${clipLine(a.message, 100)}`);
  }
  if (!failedActions.length && !attention.length) lines.push('- 暂无失败动作或未送达的例行任务。');
  lines.push('');
  lines.push(`> 数据源：记忆/运行时/动作审计.jsonl（${summary.totalLines} 行）；本文件只保留压缩摘要，完整审计留在原文件。`);
  let text = lines.join('\n');
  const MAX = 9000;
  if (text.length > MAX) text = text.slice(0, MAX - 120) + '\n…[自动动手记录已截断，完整数据见动作审计.jsonl]';
  return text + '\n';
}

export function renderWorkMemoryAuto({ day, summary, taskStats, attention = [], generatedAt = Date.now() }) {
  const recent = (summary.latest || []).slice(0, 3).map(a => `${a.time} ${a.tool}`).join('、') || '无';
  const follow = attention.slice(0, 3).map(a => `${a.label}：${clipLine(a.message, 50)}`).join('；');
  return [
    AUTO_START,
    `# 自动跟进 · ${day}（更新于 ${stamp(generatedAt)}）`,
    '> 本段由元枢自动维护（动作审计有变化或换天后数分钟内刷新）；原始交接正文保留在下方，不再作为“今天”的依据。',
    `- 最近工作日：${day}；完成动作 ${summary.actions} 次（成功 ${summary.ok} / 失败 ${summary.failed}）；涉及 ${summary.runCount} 个 run、${summary.sessionCount} 个 session`,
    `- 工具：${toolLine(summary.tools)}`,
    `- 当天例行任务：${taskStats.total ? `运行 ${taskStats.total} 次（成功 ${taskStats.ok} / 失败 ${taskStats.failed}）` : '无运行记录'}；需要跟进：${attention.length ? `${attention.length} 项（${follow}）` : '无'}${summary.failed ? `；失败动作 ${summary.failed} 次（见动手记录）` : ''}`,
    `- 最近动作：${recent}`,
    `- 详细动手记录：文档/动手记录/${day}.md`,
    AUTO_END,
  ].join('\n');
}

export function mergeWorkMemory(existing, block) {
  const old = String(existing || '# 工作记忆\n');
  const re = new RegExp(`${AUTO_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${AUTO_END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
  if (re.test(old)) return old.replace(re, block);
  return block + '\n\n' + old;
}

export function readFollowupStatus(wsRoot) {
  try {
    const file = safeRel(wsRoot, FOLLOWUP_STATE_REL);
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  } catch { return null; }
}

export async function generateDailyFollowup({ wsRoot, now = Date.now(), tasks = [], force = false } = {}) {
  const root = String(wsRoot || '.');
  const auditFile = path.join(root, '记忆', '运行时', '动作审计.jsonl');
  if (!fs.existsSync(auditFile)) return { ok: false, error: `动作审计文件不存在: ${auditFile}` };
  const today = localDay(now);
  const auditMtimeMs = fs.statSync(auditFile).mtimeMs;
  const prev = readFollowupStatus(root);
  // 1) 今天没有动作/任务时，自动跟进显示最近一个仍有数据的工作日（最多回看 3 天），避免清晨显示空摘要。
  const r0 = await buildAuditDigest(root, { day: today, limit: 50, now, write: true });
  const todayTasks = taskStatsForDay(tasks, today);
  let target = today;
  const latestDay = r0.summary.latestAt ? localDay(r0.summary.latestAt) : '';
  if (r0.summary.actions === 0 && todayTasks.total === 0 && latestDay && latestDay !== today && Math.abs(daysBetween(latestDay, today)) <= 3) target = latestDay;
  const digest = target === today ? r0 : await buildAuditDigest(root, { day: target, limit: 50, now, write: true });
  if (!digest.ok) return digest;
  if (!force && prev && prev.lastDay === target && prev.lastAuditMtimeMs === auditMtimeMs) {
    return { ok: true, skipped: true, day: target, state: prev };
  }
  const taskStats = taskStatsForDay(tasks, target);
  const attention = followupAttention(tasks);
  const generatedAt = now;
  const record = renderHandsOnRecord({ day: target, summary: digest.summary, taskStats, attention, generatedAt });
  const recordRel = path.join(HANDS_ON_DIR_REL, `${target}.md`);
  atomicWrite(path.join(root, recordRel), record);
  // 2) 工作记忆：只维护顶部自动跟进块，原始交接正文原样保留；首次修改先留备份。
  const wmFile = path.join(root, WORK_MEMORY_REL);
  const wmBak = wmFile + '.bak-pre-auto-followup';
  if (fs.existsSync(wmFile) && !fs.existsSync(wmBak)) fs.copyFileSync(wmFile, wmBak);
  const existing = fs.existsSync(wmFile) ? fs.readFileSync(wmFile, 'utf8') : '# 工作记忆\n\n';
  const block = renderWorkMemoryAuto({ day: target, summary: digest.summary, taskStats, attention, generatedAt });
  const merged = mergeWorkMemory(existing, block);
  if (merged !== existing) atomicWrite(wmFile, merged);
  // 3) 回填最近两个没有自动动手记录的过去日期（只写缺失的 YYYY-MM-DD.md，不碰手动命名文件）
  const backfilled = [];
  for (let i = 1; i <= BACKFILL_DAYS; i++) {
    const d = shiftDay(target, -i);
    const rel = path.join(HANDS_ON_DIR_REL, `${d}.md`);
    const abs = path.join(root, rel);
    if (fs.existsSync(abs)) continue;
    try {
      const rd = await buildAuditDigest(root, { day: d, limit: 50, now, write: true });
      if (!rd.ok) continue;
      const txt = renderHandsOnRecord({ day: d, summary: rd.summary, taskStats: taskStatsForDay(tasks, d), attention: followupAttention(tasks), generatedAt });
      atomicWrite(abs, txt);
      backfilled.push(d);
    } catch (e) { /* 单个回填失败不阻止今日生成 */ }
  }
  const state = {
    version: 1, lastDay: target, lastGeneratedAt: generatedAt, lastAuditMtimeMs: auditMtimeMs,
    lastActionCount: digest.summary.actions, lastFailedCount: digest.summary.failed,
    recordRel: recordRel.replace(/\\/g, '/'), workMemoryRel: WORK_MEMORY_REL.replace(/\\/g, '/'), backfilled, lastError: '',
  };
  atomicWrite(safeRel(root, FOLLOWUP_STATE_REL), JSON.stringify(state, null, 2) + '\n');
  return { ok: true, skipped: false, day: target, state, summary: digest.summary, recordRel, backfilled };
}

/** server 定时调用：没有变化就跳过；有变化才重生成。 */
export async function maybeAutoFollowup(opts = {}) {
  try { return await generateDailyFollowup(opts); }
  catch (e) {
    const root = String(opts.wsRoot || '.');
    try {
      const file = safeRel(root, FOLLOWUP_STATE_REL);
      const st = readFollowupStatus(root) || { version: 1 };
      st.lastError = String(e?.message || e).slice(0, 240);
      st.lastErrorAt = opts.now || Date.now();
      atomicWrite(file, JSON.stringify(st, null, 2) + '\n');
    } catch {}
    return { ok: false, error: String(e?.message || e) };
  }
}
