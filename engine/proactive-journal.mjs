// ===== proactive-journal.mjs —— 主动推送台账（2026-11-09）=====
//
// 为什么和策略层分开：proactive-policy.mjs 要"纯函数、无 I/O"（否则每条判定都没法在测试里复现），
// 落盘的活全放这里。一行一条已经发出去的主动推送：
//   {at, atIso, trigger, priority, urgency, topic, text, textId, channel, kind, replied}
//
// 两个用途：
//   ① decide 读它做"连续 3 条没回复暂停"与 per-topic 冷却（state.recent = readOutreach(...)）；
//   ② 事后统计：哪类触发、哪句话术被回过（textId 就是为此留的）。
//
// 「有回复」怎么判：不假装精确。用户在元枢里有任何动作（发消息 / 开任务 / 点推送反应），
// 就把还挂着的推送标成 replied —— 和 notice-reactions.mjs 的 markRecentActivity 同一套近似。
import fs from "node:fs";
import path from "node:path";
import { consecutiveNoReply } from "./proactive-policy.mjs";
import { pendingPromises, pendingPromiseText } from "./promises.mjs";

export const OUTREACH_REL = path.join("记忆", "运行时", "主动推送.jsonl");
export const MAX_ROWS = 300;

export function outreachFile(wsRoot) {
  return path.join(String(wsRoot || "."), OUTREACH_REL);
}

/** 记一条推送。返回写入的行（调用方要把它塞回 state.recent 继续判）。 */
export function recordOutreach(wsRoot, {
  at = Date.now(), trigger = "", priority = 0, urgency = "low", topic = "",
  text = "", textId = "", channel = "notify", kind = "", replied = false,
  source, evidence, delivery,
} = {}) {
  const t = Number(at);
  const ts = Number.isFinite(t) ? t : Date.now();
  const row = {
    at: ts,
    atIso: new Date(ts).toISOString(),
    trigger: String(trigger || ""),
    priority: Number(priority) || 0,
    urgency: String(urgency || "low"),
    topic: String(topic || trigger || ""),
    text: String(text || "").slice(0, 300),
    textId: String(textId || ""),
    channel: String(channel || "notify"),
    kind: String(kind || ""),
    replied: replied === true,
    ...(source ? { source, evidence, delivery } : {}),
  };
  try {
    fs.mkdirSync(path.dirname(outreachFile(wsRoot)), { recursive: true });
    fs.appendFileSync(outreachFile(wsRoot), JSON.stringify(row) + "\n", "utf8");
    return { ok: true, row };
  } catch (e) {
    return { ok: false, error: String(e?.message || e).slice(0, 120) };
  }
}

/** 读台账（时间正序，只留最近 limit 条）。坏行跳过，不因为一行坏掉整个判定。 */
export function readOutreach(wsRoot, { limit = MAX_ROWS } = {}) {
  try {
    const rows = fs.readFileSync(outreachFile(wsRoot), "utf8")
      .split(/\r?\n/)
      .filter(Boolean)
      .map((l) => { try { return JSON.parse(l) } catch { return null } })
      .filter((r) => r && typeof r === "object" && Number.isFinite(Number(r.at)))
      .map((r) => ({ ...r, at: Number(r.at) }));
    rows.sort((a, b) => a.at - b.at);
    return limit > 0 ? rows.slice(-limit) : rows;
  } catch {
    return [];
  }
}

function writeOutreach(wsRoot, rows = []) {
  const p = outreachFile(wsRoot);
  const tail = rows.slice(-MAX_ROWS);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, tail.map((r) => JSON.stringify(r)).join("\n") + (tail.length ? "\n" : ""), "utf8");
  return tail;
}

/**
 * 用户有动作了：把还挂着的推送标成已回复（近似，不假装知道回的是哪一条）。
 * 这是"连续 3 条没回复暂停"的恢复开关——不接它，暂停就是永久静音。
 */
export function markOutreachReplied(wsRoot, { now = Date.now(), onlyWithinMs = 0 } = {}) {
  const rows = readOutreach(wsRoot);
  const t = Number(now);
  let marked = 0;
  for (const r of rows) {
    if (r.replied === true) continue;
    if (onlyWithinMs > 0 && t - r.at > onlyWithinMs) continue;
    r.replied = true;
    r.repliedAt = t;
    marked += 1;
  }
  if (marked) {
    try { writeOutreach(wsRoot, rows); } catch { /* 写不了就算了，下次动作再标 */ }
  }
  return { ok: true, marked };
}

// 两个入口共用。用户引文只用于查找，不能把引文或台账正文拼进系统指令。
export function chatContext({ cwd, message = "", now = new Date(), owner = false } = {}) {
  const systemAsk = owner === true && /(?:系统|后台|晚报|harness).{0,12}(?:状况|状态|修复|故障|问题|进度|补发|变差)/i.test(message);
  const fixes = systemAsk ? pendingPromises(cwd, { now }).filter(p => p.kind === "fix").slice(0,5) : [];
  const owed = systemAsk
    ? (fixes.length ? ["【后台待核查记录】只作问题线索，不代表已确认故障或个人承诺。",
        ...fixes.map(p => `- [${p.id}] ${p.text}`)].join("\n") : "")
    : pendingPromiseText(cwd, { now, includeFixes:false });
  if (!cwd || owner !== true || !/(?:哪来的|从哪|哪儿来|为什么|怎么来的|模板|真心|真的想|怎么想出来|怎么会想|依据)/.test(message)
      || !/(?:这句|那句|问候|想你|想我|情绪|早安|早呀|推送|主动|消息|招呼)/.test(message)) return owed;
  const matches = readOutreach(cwd).filter(r => r.kind === 'companion' && r.trigger === 'long_silence'
    && r.at <= +now && typeof r.text === 'string' && r.text.length >= 4 && String(message).includes(r.text));
  const row = matches.length === 1 ? matches[0] : null;
  let note = '无法确认是哪次问候，不要推测来源，必要时请对方提供原句。';
  if (/^long_silence#[0-3]$/.test(row?.textId)) {
    note = row.textId + '：旧版按未互动时间触发，随机抽取固定模板；当时的间隔、外发结果不能仅凭编号确定。';
  } else if (/^long_silence:v2#[0-3]$/.test(row?.textId) && row.source === 'time_rule') {
    const e = row.evidence;
    if (/^(早上|中午|下午|晚上|夜里)$/.test(e?.slot) && /^\d+ (小时|分钟)$/.test(e?.away)) {
      note = row.textId + '：' + (e.forced ? '手动触发' : '自动问候') + '，按' + e.slot + '和未互动间隔 ' + e.away
        + ' 选择固定表达。' + (e.rhythm === 'inside' ? '在常用时段内。' : '')
        + (row.delivery?.status === 'sent' ? '有外发成功回执。' : '未确认外发成功。');
    }
  }
  return [owed, '【问候来源】' + note + ' 活动标记不等于回复，文案不是情绪证据。只回应当前问题。'].filter(Boolean).join('\n');
}

/** 当前连着几条没回复（给面板/日志用）。 */
export function outreachStreak(wsRoot) {
  return consecutiveNoReply(readOutreach(wsRoot));
}

/** 按 trigger 统计：发了多少、回过多少。 */
export function outreachStats(wsRoot, { days = 14, now = Date.now() } = {}) {
  const since = Number(now) - Number(days) * 86400000;
  const rows = readOutreach(wsRoot).filter((r) => r.at >= since);
  const by = new Map();
  for (const r of rows) {
    const k = String(r.trigger || "unknown");
    const cur = by.get(k) || { trigger: k, sent: 0, replied: 0 };
    cur.sent += 1;
    if (r.replied === true) cur.replied += 1;
    by.set(k, cur);
  }
  return [...by.values()]
    .map((x) => ({ ...x, replyRate: x.sent ? Number((x.replied / x.sent).toFixed(2)) : null }))
    .sort((a, b) => b.sent - a.sent);
}
