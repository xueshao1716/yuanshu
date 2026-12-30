// 自动跟进（2026-12-21）：把每天的动作审计+例行任务自动收成两份小记录，不让工作记忆/动手记录再靠人手动更新：
//   文档/动手记录/YYYY-MM-DD.md  —— 当天动手记录（自动生成，与手动报告并存）
//   记忆/工作记忆.md             —— 顶部维护一块 <!-- auto-followup --> 自动跟进摘要，原始交接正文保留在下面
// 由 server 每 5 分钟检查一次：任一来源有变化或换天就重新生成；纯本地读写，不调用模型、不花钱。
import fs from 'node:fs';
import path from 'node:path';
import { buildAuditDigest, AUDIT_DAY_DIR_REL, localDay, stamp, clipLine } from './audit-digest.mjs';
import { taskAttention } from './task-center.mjs';

import { readWorkDay, shiftDay, workLines } from './work-day.mjs';
import { AUTO_START,AUTO_END,WORK_MEMORY_REL,FOLLOWUP_STATE_REL,readFollowupStatus,serialize,
  dailyRel,atomicWrite,snapshot,prepareMemory,fingerprint,intact,checkFollowupHealth } from './work-handoff.mjs';
export { AUTO_START,AUTO_END,WORK_MEMORY_REL,FOLLOWUP_STATE_REL,readFollowupStatus,checkFollowupHealth };
export { mergeWorkMemory } from './work-handoff.mjs';
export const HANDS_ON_DIR_REL = path.join('文档','动手记录');
const BACKFILL_DAYS = 2;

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

async function auditFor(root,day,now) {
  try {
    const result = await buildAuditDigest(root,{day,now,limit:50,write:false});
    if (!result.ok) return {summary:{},warning:'动作审计缺失，无法核实'};
    return {...result,warning:result.summary.invalidRows?'动作审计部分损坏，统计不完整':''};
  } catch { return {summary:{},warning:'动作审计不可读，无法核实'}; }
}

export function generateDailyFollowup(opts={}) {
  const root = path.resolve(opts.wsRoot||'.');
  return serialize(root,()=>refresh(root,opts));
}
async function refresh(root,{now=Date.now(),tasks=[],force=false}) {
  const today = localDay(now);
  const prev = readFollowupStatus(root);
  const input = fingerprint(root,tasks);
  if (!force && !prev?.lastError && prev?.today===today && prev.input===input && intact(root,prev))
    return {ok:true,skipped:true,day:prev.lastDay,state:prev};
  const file = path.join(root,WORK_MEMORY_REL);
  const old = snapshot(file);
  const view = readWorkDay(root,{day:today,now,tasks});
  const current = await auditFor(root,today,now);
  const latest = localDay(current.summary.latestAt);
  const target = !current.warning && !current.summary.actions && !view.items.length && !view.runs.length &&
    latest && latest<today && latest>=shiftDay(today,-3) ? latest : today;
  const digest = target===today ? current : await auditFor(root,target,now);
  const {summary} = digest;
  const audit = digest.warning || ('自动跟进 · '+target+'：完成动作 '+summary.actions+' 次，失败动作 '+summary.failed+' 次（仅为工具统计）。');
  const lines = workLines(view,{audit});
  const body = lines.map(s=>'- '+s).join('\n');
  const block = [AUTO_START,'# 当前交接 · '+today,body,AUTO_END].join('\n');
  const recordRel = path.join(HANDS_ON_DIR_REL,target+'.md');
  const daily = dailyRel(today);
  const backfilled = [];
  for (let i=1; i<=BACKFILL_DAYS && !digest.warning; i++) {
    const day = shiftDay(target,-i);
    const abs = path.join(root,HANDS_ON_DIR_REL,day+'.md');
    if (fs.existsSync(abs)) continue;
    try {
      const rd = await auditFor(root,day,now);
      if (rd.warning) continue;
      atomicWrite(abs,renderHandsOnRecord({day,summary:rd.summary,taskStats:taskStatsForDay(tasks,day),generatedAt:now}),null);
      backfilled.push(day);
    } catch { /* 补写旧日不阻断今天 */ }
  }
  if (snapshot(file)!==old) throw new Error('工作记忆已被并发修改');
  const prepared = prepareMemory(file,old,block,prev);
  const recordFile = path.join(root,recordRel);
  const existing = snapshot(recordFile);
  if (existing===null || existing.startsWith('# '+target+' 动手记录（自动生成）')) {
    const record = digest.warning ? '# '+target+' 动手记录（自动生成）\n'+digest.warning+'\n'
      : renderHandsOnRecord({day:target,summary,taskStats:taskStatsForDay(tasks,target),attention:followupAttention(tasks),generatedAt:now});
    if (!digest.warning || !existing) atomicWrite(recordFile,record,existing);
  }
  if (!digest.warning) atomicWrite(path.join(root,AUDIT_DAY_DIR_REL,target+'.md'),digest.text+'\n');
  const state = {version:2,today,input,lastDay:target,lastGeneratedAt:now,lastAuditMtimeMs:summary.fileMtime,
    lastActionCount:summary.actions??null,lastFailedCount:summary.failed??null,autoHash:prepared.autoHash,archiveHash:prepared.archiveHash,manualHash:prepared.manualHash,
    dailyRel:daily,recordRel:recordRel.replaceAll('\\','/'),workMemoryRel:WORK_MEMORY_REL.replaceAll('\\','/'),backfilled,lastError:''};
  atomicWrite(path.join(root,daily),'# 工作日结 · '+today+'\n'+body+'\n');
  if (prepared.text!==old) atomicWrite(file,prepared.text,old);
  try {
    atomicWrite(path.join(root,FOLLOWUP_STATE_REL),JSON.stringify(state,null,2)+'\n');
  } catch(e) {
    if (old!==null && prepared.text!==old) atomicWrite(file,old,prepared.text);
    throw e;
  }
  checkFollowupHealth({wsRoot:root,now,tasks});
  return {ok:true,skipped:false,day:target,state,summary,recordRel,backfilled};
}

/** server 定时调用：没有变化就跳过；有变化才重生成。 */
export async function maybeAutoFollowup(opts = {}) {
  try { return await generateDailyFollowup(opts); }
  catch (e) {
    const root = String(opts.wsRoot || '.');
    try {
      const file = path.join(root, FOLLOWUP_STATE_REL);
      const st = readFollowupStatus(root) || { version: 1 };
      st.lastError = String(e?.message || e).slice(0, 240);
      st.lastErrorAt = opts.now || Date.now();
      atomicWrite(file, JSON.stringify(st, null, 2) + '\n');
    } catch {}
    return { ok: false, error: String(e?.message || e) };
  }
}
