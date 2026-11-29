// ===== followups.mjs —— 帮你跟进：用户自己说过要办的事 + 快用完的东西（2026-11-29）=====
//
// 学字节「小豆」的「帮你跟进」：它从历史对话里捞出你说过但没办的事，到点问一句。
// 元枢原来的 promises.mjs 只记**助手自己**的承诺；用户说「我明天要交房租」「提醒我周五体检」
// 滑过去就没了。这里补上用户这一侧：
//   ① 待办：从用户原话里抽「时间词 + 我要/得…」「提醒我…」，估一个该问的时间
//   ② 消耗品：「开了一袋猫粮（能吃 30 天）」记开封日；没说能用多久就按以往两次开封的间隔推算，
//      快用完前两天问要不要补
//   ③ 边界（小豆实测被骂最多的就是这个）：
//      - 同一件事最多问 2 次，两次都没回就安静搁置，不再提
//      - 用户说「不用了，别再提」→ 记进「别再提」清单，以后同类的一律不抽、不推
// 抽取只用正则，宁可漏不可灌水（同 promises.mjs 的口径）：抽错一次，这个列表就成了噪音。
// 存 WS_ROOT/记忆/跟进.json；纯函数为主，server.mjs 只接路由、定时器和推送。
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { atomicWriteJson } from "./atomic-io.mjs";

const DAY = 86400_000;
const HOUR = 3600_000;
export const MAX_ASKS = 2;          // 同一件事最多主动问 2 次
const ASK_GAP = 20 * HOUR;          // 两次问之间至少隔 20 小时
const QUIET_AFTER = DAY;            // 第 2 次问完 24 小时还没动静 → 搁置
const DEFAULT_WAIT = 2 * DAY;       // 没说时间的（回头、改天）两天后问
const MAX_ITEMS = 200;
const MAX_MUTED = 100;
const MAX_STARTS = 6;

export function followupFile(wsRoot) { return path.join(wsRoot, "记忆", "跟进.json"); }

const newId = () => `f_${Date.now().toString(36)}${crypto.randomBytes(3).toString("hex")}`;
const clip = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
/** 去重 / 别再提的比对键：去掉空白标点，取前 20 字 */
export const keyOf = (s) => String(s || "").replace(/[\s，,。.!！?？、；;：:"“”'‘’（）()【】\[\]~～]/g, "").slice(0, 20);

export function readFollowups(wsRoot) {
  try {
    const d = JSON.parse(fs.readFileSync(followupFile(wsRoot), "utf8"));
    return {
      items: Array.isArray(d?.items) ? d.items : [],
      supplies: d?.supplies && typeof d.supplies === "object" ? d.supplies : {},
      muted: Array.isArray(d?.muted) ? d.muted : [],
    };
  } catch { return { items: [], supplies: {}, muted: [] }; }
}

export function writeFollowups(wsRoot, data) {
  const file = followupFile(wsRoot);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // 已结束的老条目先丢，进行中的不丢
  let items = data.items || [];
  if (items.length > MAX_ITEMS) {
    const open = items.filter(i => i.status === "pending");
    const closed = items.filter(i => i.status !== "pending").slice(-(Math.max(0, MAX_ITEMS - open.length)));
    const keep = new Set([...open, ...closed].map(i => i.id));
    items = items.filter(i => keep.has(i.id));
  }
  atomicWriteJson(file, { items, supplies: data.supplies || {}, muted: (data.muted || []).slice(-MAX_MUTED) });
}

// ── 时间词 → 该问的时间 ──────────────────────────────────────────

const CN_NUM = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 半: 0.5 };
function cnNumber(s) {
  if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
  if (s === "十") return 10;
  const m = String(s).match(/^([一二两三四五六七八九])?十([一二三四五六七八九])?$/);
  if (m) return (m[1] ? CN_NUM[m[1]] : 1) * 10 + (m[2] ? CN_NUM[m[2]] : 0);
  return CN_NUM[s] ?? NaN;
}
const WEEKDAY = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0 };

function at(base, addDays, hour) {
  const d = new Date(base);
  d.setDate(d.getDate() + addDays);
  d.setHours(hour, 0, 0, 0);
  return d;
}

export const TIME_WORD = "今天|今晚上?|明天|明早|明晚|后天|大后天|下(?:个)?(?:周|星期|礼拜)[一二三四五六日天]?|(?:这|本)?(?:周|星期|礼拜)[一二三四五六日天末]|月底|下个?月|过两天|过几天|回头|改天|晚点|待会儿?|一会儿|有空|(?:\\d+|[一二两三四五六七八九十]+)天(?:后|以后|之后)";

/** 从一句话里找时间词，返回该问的时间；找不到返回 null（调用方按默认等两天）。 */
export function parseDue(text, now = new Date()) {
  const s = String(text || "");
  const m = s.match(new RegExp(TIME_WORD));
  if (!m) return null;
  const w = m[0];
  const n = new Date(now);
  if (/^今晚/.test(w)) return at(n, 0, 21);
  if (w === "今天") return n.getHours() < 18 ? at(n, 0, 20) : new Date(n.getTime() + 2 * HOUR);
  if (w === "明早") return at(n, 1, 9);
  if (w === "明晚") return at(n, 1, 20);
  if (w === "明天") return at(n, 1, 10);
  if (w === "大后天") return at(n, 3, 10);
  if (w === "后天") return at(n, 2, 10);
  if (/^(晚点|待会|一会儿)/.test(w)) return new Date(n.getTime() + 3 * HOUR);
  if (w === "过两天") return at(n, 2, 10);
  if (w === "过几天") return at(n, 3, 10);
  if (w === "月底") { const d = new Date(n.getFullYear(), n.getMonth() + 1, 0, 10); return d > n ? d : at(n, 1, 10); }
  if (/^下个?月/.test(w)) return new Date(n.getFullYear(), n.getMonth() + 1, 3, 10);
  const nd = w.match(/^(\d+|[一二两三四五六七八九十]+)天/);
  if (nd) { const k = cnNumber(nd[1]); if (k > 0 && k <= 365) return at(n, k, 10); }
  const wk = w.match(/^(下)?(?:个)?(?:这|本)?(?:周|星期|礼拜)([一二三四五六日天末])?$/);
  if (wk) {
    const next = !!wk[1];
    const ch = wk[2];
    const today = n.getDay();
    if (!ch) return at(n, 7, 10); // 「下周」
    const target = ch === "末" ? 6 : WEEKDAY[ch];
    // 周一为一周开头：先算到本周那天的偏移，「下周X」再加 7
    const mondayIdx = (d) => (d + 6) % 7;
    let ahead = mondayIdx(target) - mondayIdx(today);
    if (next) ahead += 7;
    else if (ahead < 0) ahead += 7;
    const due = at(n, ahead, 10);
    return due > n ? due : at(n, ahead, 20) > n ? at(n, ahead, 20) : new Date(n.getTime() + 2 * HOUR);
  }
  return null; // 回头 / 改天 / 有空：没有具体时间
}

// ── 抽取 ────────────────────────────────────────────────────────

const ACT_CUT = /[，,。.!！?？；;\n]/;
const cutAction = (s) => clip(String(s || "").split(ACT_CUT)[0], 40);

/** 这句不是待办：疑问、假设、在使唤助手、贴进来的长文 */
function notTodo(sentence, action) {
  if (/[?？]\s*$|[吗呢么嘛]\s*[?？]?\s*$/.test(sentence)) return true;
  if (/如果|假如|要是|万一|假设|比如/.test(sentence)) return true;
  if (/^(你|让你|叫你|帮我|给我)/.test(action)) return true;
  if (action.length < 2) return true;
  return false;
}

/** 从用户原话抽待办。超过 400 字的多半是贴进来的文档，整条不抽。 */
export function extractTodos(message, now = new Date()) {
  const msg = String(message || "");
  if (!msg.trim() || msg.length > 400) return [];
  const out = [];
  const seen = new Set();
  const push = (text, sentence) => {
    const t = clip(text, 60);
    const k = keyOf(t);
    if (!k || k.length < 2 || seen.has(k)) return;
    seen.add(k);
    const due = parseDue(sentence, now);
    out.push({ text: t, due: due ? due.toISOString() : "" });
  };
  for (const sentence of msg.split(/[。！!；;\n]/).map(s => s.trim()).filter(Boolean)) {
    // ① 明说要提醒
    let m = sentence.match(/(?:记得提醒我|提醒我一下|提醒我|别让我忘了|帮我记着|帮我记一下)[，,：: ]*(.{2,50})/);
    if (m) {
      const action = cutAction(m[1]);
      if (!/[?？]\s*$/.test(sentence) && action.length >= 2) push(action, sentence);
      continue;
    }
    // ② 我 + 时间词 + 要/得…   ③ 时间词 + 我 + 要/得…
    m = sentence.match(new RegExp(`我(${TIME_WORD})(?:还)?(?:要|得|需要|必须|该|再去|去)(.{2,50})`))
      || sentence.match(new RegExp(`(${TIME_WORD})[，, ]?我(?:还)?(?:要|得|需要|必须|该|去)(.{2,50})`));
    if (m) {
      const action = cutAction(m[2]);
      if (notTodo(sentence, action)) continue;
      push(`${m[1]}${action}`, sentence);
    }
  }
  return out.slice(0, 3);
}

/** 「开了一袋猫粮，能吃 30 天」→ {name:"猫粮", unit:"袋", days:30}；没说天数 days=null */
export function extractSupply(message) {
  const msg = String(message || "");
  if (!msg.trim() || msg.length > 400) return null;
  const m = msg.match(/(?:开|拆|换|买)了(?:一|1|两|2)?(?:新)?(袋|瓶|盒|包|桶|罐|支|卷|箱|管|提|板)(?:新的?)?([一-龥A-Za-z]{1,8}?)(?=[，,。.!！~～\s]|$|能|可以|够|大概|应该|估计)/);
  if (!m) return null;
  if (/[?？]\s*$|如果|假如|要是|要不要|该不该/.test(msg)) return null;
  const name = m[2].replace(/[了的]$/, "");
  if (name.length < 1) return null;
  let days = null;
  const d = msg.match(/(?:能|可以|够|大概|应该|估计)?(?:能)?(?:用|吃|喝|撑)(\d+|[一二两三四五六七八九十半]+)(?:个)?(天|周|星期|礼拜|月)/);
  if (d) {
    const k = cnNumber(d[1]);
    const mult = d[2] === "天" ? 1 : d[2] === "月" ? 30 : 7;
    if (k > 0) days = Math.round(k * mult);
    if (!(days >= 1 && days <= 365)) days = null;
  }
  return { name, unit: m[1], days };
}

// ── 状态变更（都返回新的 data，不改入参）────────────────────────

const isMuted = (data, text) => {
  const k = keyOf(text);
  if (!k) return false;
  return (data.muted || []).some(x => x.key && (k.includes(x.key) || x.key.includes(k)));
};

function nowIso(now) { return (now instanceof Date ? now : new Date(now)).toISOString(); }

/** 加一条待办（对话抽到的 / 手动加的 / 模型用工具加的）。重复的、在别再提清单里的跳过。 */
export function addTodo(data, { text, due = "", sessionId = "", source = "chat" } = {}, now = new Date()) {
  const t = clip(text, 60);
  if (!t) throw bad("内容不能为空");
  if (isMuted(data, t)) return { data, added: null, reason: "muted" };
  const k = keyOf(t);
  if ((data.items || []).some(i => i.status === "pending" && keyOf(i.text) === k)) return { data, added: null, reason: "dup" };
  const item = { id: newId(), kind: "todo", text: t, at: nowIso(now), due: due || "", sessionId, source, status: "pending", asks: 0, lastAskAt: "", snoozeUntil: "" };
  return { data: { ...data, items: [...(data.items || []), item] }, added: item };
}

/** 按历次开封间隔估一袋能用多久：最近 3 段间隔的平均，只认 2–180 天 */
export function estimateDays(starts = []) {
  const ts = starts.map(s => new Date(s).getTime()).filter(Number.isFinite).sort((a, b) => a - b);
  const gaps = [];
  for (let i = 1; i < ts.length; i++) {
    const g = (ts[i] - ts[i - 1]) / DAY;
    if (g >= 2 && g <= 180) gaps.push(g);
  }
  if (!gaps.length) return null;
  const last = gaps.slice(-3);
  return Math.round(last.reduce((a, b) => a + b, 0) / last.length);
}

/** 记一次开封。能算出用量就挂一条「快用完了」的跟进；上一袋没问完的跟进当作已补上。 */
export function recordSupply(data, { name, unit = "", days = null, sessionId = "" } = {}, now = new Date()) {
  const n = clip(name, 12);
  if (!n) throw bad("东西名字不能为空");
  if (isMuted(data, n)) return { data, added: null, estimate: null, reason: "muted" };
  const prev = (data.supplies || {})[n] || { starts: [], days: null, unit };
  const starts = [...(prev.starts || []), nowIso(now)].slice(-MAX_STARTS);
  const explicit = days && days > 0 ? days : null;
  const estimate = explicit || prev.days || estimateDays(starts);
  const supplies = { ...(data.supplies || {}), [n]: { starts, days: explicit || prev.days || null, unit: unit || prev.unit || "" } };
  // 上一袋的提醒：新开了一袋 = 已经补上
  let items = (data.items || []).map(i => i.kind === "supply" && i.supply === n && i.status === "pending" ? { ...i, status: "done", closedAt: nowIso(now) } : i);
  let added = null;
  if (estimate) {
    const start = now instanceof Date ? now : new Date(now);
    const dueMs = Math.max(start.getTime() + DAY, start.getTime() + (estimate - 2) * DAY);
    const d = new Date(dueMs); d.setHours(10, 0, 0, 0);
    const how = explicit ? `你说能用 ${estimate} 天` : `按以往约 ${estimate} 天一${unit || prev.unit || "份"}`;
    added = {
      id: newId(), kind: "supply", supply: n,
      text: `${n}大概快用完了（${start.getMonth() + 1}/${start.getDate()} 开的，${how}）`,
      at: nowIso(now), due: d.toISOString(), sessionId, source: "chat", status: "pending", asks: 0, lastAskAt: "", snoozeUntil: "",
    };
    items = [...items, added];
  }
  return { data: { ...data, items, supplies }, added, estimate };
}

/** 一轮对话结束后调用：抽待办 + 抽开封。返回新 data 和新增条目。 */
export function absorbTurn(data, { message, sessionId = "" } = {}, now = new Date()) {
  let cur = data;
  const added = [];
  for (const t of extractTodos(message, now)) {
    const r = addTodo(cur, { ...t, sessionId }, now);
    cur = r.data;
    if (r.added) added.push(r.added);
  }
  const sp = extractSupply(message);
  let supply = null;
  if (sp) {
    const r = recordSupply(cur, { ...sp, sessionId }, now);
    cur = r.data;
    supply = { name: sp.name, estimate: r.estimate };
    if (r.added) added.push(r.added);
  }
  return { data: cur, added, supply };
}

/**
 * 处理一条：done 办完了 / drop 不用了 / mute 不用了而且别再提 / snooze 推迟 days 天
 * mute 会把这件事（消耗品按名字）记进别再提清单。
 */
export function resolveFollowup(data, id, { action, days = 1 } = {}, now = new Date()) {
  const item = (data.items || []).find(i => i.id === id);
  if (!item) throw bad("这条不存在", 404);
  if (item.status !== "pending" && action !== "reopen") throw bad("这条已经处理过了", 409);
  let next;
  let muted = data.muted || [];
  if (action === "done") next = { ...item, status: "done", closedAt: nowIso(now) };
  else if (action === "drop") next = { ...item, status: "dropped", closedAt: nowIso(now) };
  else if (action === "mute") {
    next = { ...item, status: "dropped", closedAt: nowIso(now) };
    const text = item.kind === "supply" ? item.supply : item.text;
    if (!isMuted(data, text)) muted = [...muted, { key: keyOf(text), text: clip(text, 60), at: nowIso(now) }];
  } else if (action === "snooze") {
    const k = Math.min(30, Math.max(1, Number(days) || 1));
    next = { ...item, snoozeUntil: new Date((now instanceof Date ? now : new Date(now)).getTime() + k * DAY).toISOString(), asks: 0 };
  } else if (action === "reopen") {
    next = { ...item, status: "pending", closedAt: "", asks: 0, lastAskAt: "", snoozeUntil: "" };
  } else throw bad("未知操作");
  return { data: { ...data, items: data.items.map(i => i.id === id ? next : i), muted }, item: next };
}

export function unmute(data, key) {
  return { ...data, muted: (data.muted || []).filter(x => x.key !== key) };
}

/** 该问的时间：有截止就按截止，没说时间的等两天；推迟过的按推迟到的时间 */
export function askAt(item) {
  const base = item.due ? new Date(item.due).getTime() : new Date(item.at).getTime() + DEFAULT_WAIT;
  const snooze = item.snoozeUntil ? new Date(item.snoozeUntil).getTime() : 0;
  return Math.max(base, snooze);
}

/** 问够次数仍没动静的，安静搁置（不算办完，网页上能找回） */
export function quietStale(data, now = new Date()) {
  const t = now instanceof Date ? now.getTime() : Number(now);
  let n = 0;
  const items = (data.items || []).map(i => {
    if (i.status !== "pending" || (i.asks || 0) < MAX_ASKS) return i;
    const last = new Date(i.lastAskAt).getTime();
    if (!Number.isFinite(last) || t - last < QUIET_AFTER) return i;
    n++;
    return { ...i, status: "quiet", closedAt: new Date(t).toISOString() };
  });
  return { data: n ? { ...data, items } : data, quieted: n };
}

/** 现在该主动问的，按该问时间排 */
export function dueFollowups(data, now = new Date()) {
  const t = now instanceof Date ? now.getTime() : Number(now);
  return (data.items || [])
    .filter(i => i.status === "pending" && (i.asks || 0) < MAX_ASKS && askAt(i) <= t)
    .filter(i => !i.lastAskAt || t - new Date(i.lastAskAt).getTime() >= ASK_GAP)
    .sort((a, b) => askAt(a) - askAt(b));
}

export function markAsked(data, id, now = new Date()) {
  return { ...data, items: (data.items || []).map(i => i.id === id ? { ...i, asks: (i.asks || 0) + 1, lastAskAt: nowIso(now) } : i) };
}

/** 推送用：话术类型 + 标题 */
export function pushCandidate(item) {
  return item.kind === "supply"
    ? { trigger: "supply_low", topic: `followup:${item.supply}`, vars: { title: item.text.replace(/（.*$/, "") } }
    : { trigger: "followup", topic: `followup:${keyOf(item.text)}`, vars: { title: item.text } };
}

/** 给前端：进行中的全给，结束的只给最近 30 条（新的在前） */
export function publicFollowups(data, now = new Date()) {
  const t = now instanceof Date ? now.getTime() : Number(now);
  const shape = (i) => ({ ...i, askAt: new Date(askAt(i)).toISOString(), overdue: i.status === "pending" && askAt(i) <= t });
  const items = data.items || [];
  const open = items.filter(i => i.status === "pending").map(shape).sort((a, b) => a.askAt.localeCompare(b.askAt));
  const closed = items.filter(i => i.status !== "pending").slice(-30).reverse().map(shape);
  const supplies = Object.entries(data.supplies || {}).map(([name, s]) => ({
    name, unit: s.unit || "", lastStart: (s.starts || []).slice(-1)[0] || "", starts: (s.starts || []).length,
    days: s.days || estimateDays(s.starts || []) || null, explicit: !!s.days,
  }));
  return { open, closed, supplies, muted: data.muted || [] };
}

/**
 * 进对话提示词：只放「已经问过 / 已到点」的那几条，好让用户回一句「交了」她能记下。
 * 没有就返回空串，不占上下文。
 */
export function followupPromptText(wsRoot, { now = new Date(), limit = 5 } = {}) {
  const data = readFollowups(wsRoot);
  const t = now instanceof Date ? now.getTime() : Number(now);
  const list = (data.items || []).filter(i => i.status === "pending" && ((i.asks || 0) > 0 || askAt(i) <= t)).slice(-limit);
  if (!list.length) return "";
  return [
    "【帮用户跟进】用户自己说过要办、到点了的事（不是你的承诺）。",
    "只在用户提到相关的事、或回应你的提醒时再说，不要每轮都提。用户说办完了 / 不用了 / 别再提，就用 followup 工具记下（done / drop / mute）。",
    ...list.map(i => `- [${i.id}] ${i.text}${i.asks ? `（已提醒 ${i.asks} 次）` : ""}`),
  ].join("\n");
}

// ── 模型工具 ────────────────────────────────────────────────────

export const FOLLOWUP_TOOL_SCHEMA = {
  type: "function",
  function: {
    name: "followup",
    description: "帮用户跟进他自己要办的事。add：用户让你记着/提醒的事（写清做什么，when 用他的原话时间词如「周五」「3天后」）；done/drop/mute/snooze：处理【帮用户跟进】清单里的一条（mute = 不用了而且以后别再提）。",
    parameters: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["add", "done", "drop", "mute", "snooze"] },
        id: { type: "string", description: "处理已有条目时用，f_ 开头" },
        text: { type: "string", description: "add 时：要办的事，一句话" },
        when: { type: "string", description: "add 时可选：时间词，如「明天」「下周三」「5天后」" },
        days: { type: "number", description: "snooze 时推迟几天，默认 1" },
      },
      required: ["action"],
    },
  },
};

export function followupExecutors(wsRoot, { now = () => new Date() } = {}) {
  return {
    followup: (args = {}) => {
      try {
        const action = String(args?.action || "");
        let data = readFollowups(wsRoot);
        if (action === "add") {
          const due = parseDue(args?.when || args?.text || "", now());
          const r = addTodo(data, { text: args?.text, due: due ? due.toISOString() : "", source: "agent" }, now());
          if (!r.added) return { text: r.reason === "muted" ? "用户说过这类事别再提，没记" : "已经记着了，不用重复", isError: false };
          writeFollowups(wsRoot, r.data);
          return { text: `记下了：${r.added.text}${due ? `，${due.getMonth() + 1}/${due.getDate()} 前后会提醒` : "，两天后问一句"}`, isError: false };
        }
        const id = String(args?.id || "").trim();
        if (!id) return { text: "缺少 id：用【帮用户跟进】清单里的 f_ 开头编号", isError: true };
        const r = resolveFollowup(data, id, { action, days: args?.days }, now());
        writeFollowups(wsRoot, r.data);
        const word = { done: "标记办完了", drop: "不跟了", mute: "不跟了，以后同类的也不再提", snooze: "推迟了" }[action] || "处理了";
        return { text: `${word}：${r.item.text}`, isError: false };
      } catch (e) { return { text: String(e?.message || e).slice(0, 120), isError: true }; }
    },
  };
}
