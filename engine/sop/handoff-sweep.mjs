// engine/sop/handoff-sweep.mjs —— 转人工队列 + 过期扫描（2026-12-10）
//
// 背景：SOP 走到 handoff 节点会挂起等人工；但"人不回"不能等于"永久占住会话"。
// 所以每条挂起记录都带 expiresAt（默认 24h），到期由 sweepExpiredHandoffs 统一处理：
//   · 有默认出口 → 标 expired 并按默认出口恢复（fallback，记录里写明从哪到哪）；
//   · 没有默认出口 → 标 expired + outcome=failed，写明原因（不假装能自动继续）。
//
// 队列存放：工程/待审/sop-handoff/<id>.json —— 和"验收队列"同一套待审存储
// （reviewStoragePath/reviewAtomicWrite 的路径安全与原子写），但独立子目录，
// 免得人工挂起记录混进「改动验收」的 accept/reject 列表。
//
// 幂等性（可重入扫描的保证）：
//   1. 只挑 status === 'pending' 的记录；
//   2. 过期判定只看 expiresAt 与调用方传入的 now；
//   3. 状态迁移是"读 → 算 → 一次性原子写"，迁移完成后 status 不再是 pending，
//      重跑不会二次处理；expiredAt 固定写成记录自己的 expiresAt（不是扫描时刻），
//      所以同一份过期记录无论扫几次、用哪个 now，落盘内容都一致。

import fs from 'node:fs';
import { resumeHandoff, DEFAULT_BUDGET } from './runner.mjs';
import { reviewStoragePath, reviewAtomicWrite } from '../review-file-safety.mjs';

const QUEUE_DIR = '工程/待审/sop-handoff';
const STATUSES = Object.freeze(['pending', 'expired', 'resolved']);
const LIST_STATUSES = Object.freeze(['pending', 'expired', 'all']);
const MAX_RECORD_BYTES = 8 * 1024 * 1024;

function normalizeNow(now) {
  if (typeof now === 'number' && Number.isFinite(now)) return Math.floor(now);
  if (typeof now === 'string') {
    const parsed = Date.parse(now);
    if (Number.isFinite(parsed)) return parsed;
  }
  return Date.now();
}

function iso(ms) {
  return new Date(ms).toISOString();
}

function createHandoffId(now = Date.now()) {
  return `h${Math.floor(now).toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function dirPath(wsRoot) {
  return reviewStoragePath(wsRoot, QUEUE_DIR);
}

function recordFile(wsRoot, id) {
  const safe = String(id || '');
  if (!/^h[a-z0-9]{2,90}$/i.test(safe)) throw new Error(`无效的人工挂起编号：${safe}`);
  return reviewStoragePath(wsRoot, `${QUEUE_DIR}/${safe}.json`);
}

function writeRecord(wsRoot, record) {
  const body = JSON.stringify(record, null, 2);
  if (Buffer.byteLength(body) > MAX_RECORD_BYTES) throw new Error('人工挂起记录超过 8MB，拒绝落盘');
  reviewAtomicWrite(recordFile(wsRoot, record.id), body);
}

function loadRecord(wsRoot, id, { throws = false } = {}) {
  let raw;
  try {
    raw = fs.readFileSync(recordFile(wsRoot, id), 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') {
      if (throws) throw new Error(`人工挂起记录不存在：${id}`);
      return null;
    }
    throw e;
  }
  const rec = JSON.parse(raw);
  if (!rec || rec.id !== id || rec.kind !== 'sop-handoff' || !STATUSES.includes(rec.status))
    throw new Error(`人工挂起记录已损坏或不是人工挂起：${id}`);
  return rec;
}

function isExpired(record, nowMs) {
  const at = Date.parse(record?.expiresAt || '');
  return Number.isFinite(at) && Number.isFinite(nowMs) ? nowMs >= at : false;
}

function summaryOf(record, nowMs) {
  return {
    id: record.id,
    kind: record.kind,
    status: record.status,
    expired: record.status === 'expired' || (record.status === 'pending' && isExpired(record, nowMs)),
    sopId: record.sopId || '',
    runId: record.runId || '',
    sessionId: record.sessionId || '',
    teamId: record.teamId || '',
    currentNodeId: record.currentNodeId || record.resume?.currentNodeId || '',
    defaultNextId: record.defaultNextId ?? record.resume?.defaultNextId ?? null,
    reason: record.reason || '',
    createdAt: record.createdAt || '',
    expiresAt: record.expiresAt || '',
    ...(record.reply ? { reply: String(record.reply).slice(0, 200) } : {}),
    ...(record.outcome ? { outcome: record.outcome } : {}),
  };
}

/**
 * 写一条转人工挂起记录。
 * @param {{ wsRoot: string, resume: object, runId?: string, sessionId?: string, teamId?: string,
 *   reason?: string, now?: number|string, id?: string }} args
 */
export async function enqueueHandoff({ wsRoot, resume, runId = '', sessionId = '', teamId = '', reason = '', now, id } = {}) {
  if (!resume || typeof resume !== 'object' || !resume.currentNodeId)
    return { ok: false, error: '缺少 resume 载荷（至少要 currentNodeId）' };
  const at = normalizeNow(now);
  const expiresAt = typeof resume.expiresAt === 'string' && Number.isFinite(Date.parse(resume.expiresAt))
    ? resume.expiresAt
    : iso(at + DEFAULT_BUDGET.handoffTtlMs);
  const record = {
    id: typeof id === 'string' && id ? id : createHandoffId(at),
    kind: 'sop-handoff',
    status: 'pending',
    sopId: String(resume.sopId || ''),
    currentNodeId: String(resume.currentNodeId || ''),
    defaultNextId: resume.defaultNextId ?? null,
    createdAt: iso(at),
    expiresAt,
    runId: String(runId || ''),
    sessionId: String(sessionId || ''),
    teamId: String(teamId || ''),
    reason: String(reason || '').slice(0, 300),
    resume: { ...resume, expiresAt },
  };
  writeRecord(wsRoot, record);
  return { ok: true, id: record.id, record };
}

/**
 * 列出人工挂起记录（只读；默认不看已回填的 resolved）。
 * @param {{ wsRoot: string, status?: 'pending'|'expired'|'all', now?: number|string }} args
 */
export function listHandoffs({ wsRoot, status = 'pending', now } = {}) {
  const wanted = LIST_STATUSES.includes(String(status || '')) ? String(status) : 'pending';
  const at = normalizeNow(now);
  let files = [];
  try {
    files = fs.readdirSync(dirPath(wsRoot)).filter((f) => f.endsWith('.json'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  const items = [];
  for (const file of files) {
    const id = file.slice(0, -5);
    let record;
    try { record = loadRecord(wsRoot, id); } catch { continue; } // 坏记录跳过，不拖垮整个列表
    if (!record) continue;
    if (wanted !== 'all' && record.status !== wanted) continue;
    items.push(summaryOf(record, at));
  }
  items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || String(b.id).localeCompare(String(a.id)));
  return { ok: true, status: wanted, now: iso(at), count: items.length, items };
}

/**
 * 过期扫描：把过期 pending 记录标 expired，并按 fallback 恢复或标失败。
 * 可重入、幂等：只处理 pending；同一份记录重复扫描不会二次改状态/内容。
 * @param {{ wsRoot: string, now?: number|string }} args
 */
export async function sweepExpiredHandoffs({ wsRoot, now, expiredAction = 'fallback' } = {}) {
  const at = normalizeNow(now);
  const pending = listHandoffs({ wsRoot, status: 'pending', now: at });
  const processed = [];
  for (const item of pending.items) {
    if (!item.expired) continue;
    const record = loadRecord(wsRoot, item.id);
    // 竞态/重复扫描兜底：读回来的时候已经不是 pending 就跳过（不写第二次）。
    if (!record || record.status !== 'pending') continue;
    const outcome = resumeHandoff(record.resume, { reply: record.reply || '', now: at, expiredAction });
    const next = {
      ...record,
      status: 'expired',
      expiredAt: record.expiresAt,
      outcome: outcome.status === 'fallback'
        ? { action: 'fallback', from: outcome.from, to: outcome.fallbackTo, reason: '人工未在有效期内回复，沿当前节点的默认出口继续' }
        : { action: 'failed', from: record.currentNodeId, error: String(outcome.error || '转人工超时且无法自动继续') },
    };
    if (outcome.state) next.resume = { ...record.resume, ...outcome.state, expiresAt: record.expiresAt, defaultNextId: record.defaultNextId };
    writeRecord(wsRoot, next);
    processed.push({ id: record.id, status: next.status, outcome: next.outcome });
  }
  return { ok: true, now: iso(at), scanned: pending.items.length, processed };
}

/**
 * 回填一条人工回复：未过期 → 从原节点继续（resolved）；过期 → fallback/failed（expired）。
 * 重复回填同一 id 不二次处理（alreadyHandled=true）。
 * @param {{ wsRoot: string, id: string, reply?: string, now?: number|string }} args
 */
export async function resolveHandoff({ wsRoot, id, reply = '', now, expiredAction = 'fallback' } = {}) {
  const at = normalizeNow(now);
  const record = loadRecord(wsRoot, id, { throws: false });
  if (!record) return { ok: false, status: 'missing', error: `人工挂起记录不存在：${id}` };
  if (record.status !== 'pending')
    return { ok: true, alreadyHandled: true, status: record.status, record, state: record.resume, ...(record.outcome ? { outcome: record.outcome } : {}) };

  const outcome = resumeHandoff(record.resume, { reply, now: at, expiredAction });
  const text = String(reply ?? '').slice(0, 2000);
  if (outcome.status === 'resumed') {
    record.status = 'resolved';
    record.reply = text;
    record.resolvedAt = iso(at);
    record.outcome = { action: 'resumed', at: record.currentNodeId };
  } else {
    record.status = 'expired';
    record.reply = text;
    record.expiredAt = record.expiresAt;
    record.outcome = outcome.status === 'fallback'
      ? { action: 'fallback', from: outcome.from, to: outcome.fallbackTo, reason: '人工回复超过有效期，按默认出口继续' }
      : { action: 'failed', from: record.currentNodeId, error: String(outcome.error || '转人工超时且无法自动继续') };
  }
  if (outcome.state) record.resume = { ...record.resume, ...outcome.state, expiresAt: record.expiresAt, defaultNextId: record.defaultNextId };
  writeRecord(wsRoot, record);
  return { ok: true, alreadyHandled: false, status: record.status, outcome: record.outcome, state: record.resume, record };
}

/**
 * 只读接口：GET /api/sop/handoffs?status=pending|expired（鉴权由 server 的统一中间件负责）。
 * 和 pending-api 一样，返回 { status, ...body } 由宿主 json 包装。
 */
export function createSopHandoffApi({ wsRoot, json }) {
  return {
    async list(res, status) {
      const wanted = LIST_STATUSES.includes(String(status || '')) ? String(status) : 'pending';
      try {
        const listed = listHandoffs({ wsRoot, status: wanted });
        return json(res, 200, { ok: true, filter: wanted, count: listed.count, items: listed.items });
      } catch {
        return json(res, 500, { ok: false, error: '人工挂起队列读取失败，请检查工作区存储路径与权限' });
      }
    },
  };
}
