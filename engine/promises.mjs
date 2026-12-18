// ===== promises.mjs —— 承诺兑现：把"我回头给你"这种话变成可追踪的账 =====
//
// 为什么需要它：模型最廉价的讨好方式就是承诺——"下次给你补上""回头我再改"。
// 说完就滑过去了，下一轮它自己也不记得，于是承诺变成一种**不被观测的说法**。
// 这个模块把承诺落成账：提取 → 存下 → 到期提醒 → 由人（或证据）结清。
//
// 两条硬规矩：
//   ① **绝不自动标记"已兑现"**。结清只能来自显式调用（台前按钮或明确证据）。
//      自动判定"大概做了吧"正是这个项目在治的病。
//   ② 只提取**助手自己**的延迟承诺，且必须是真实承诺句。宁可漏，不可灌水——
//      提取错一次，账本就成了噪音，人就不看了。
import fs from "node:fs";
import path from "node:path";
import { atomicWriteText } from "./atomic-io.mjs";

const STORE = "承诺兑现.json";
const MAX_RECORDS = 200;
const DUE_HINTS = { 明天: 1, 后天: 2 };

export function promisePaths(wsRoot) {
  return { dir: path.join(wsRoot, "记忆"), file: path.join(wsRoot, "记忆", STORE) };
}

/** 去重键：按要点前 40 字比对，避免同一句承诺每轮重复入库。 */
function keyOf(text) {
  return String(text || "").replace(/\s+/g, "").slice(0, 40);
}

/**
 * 括号里的插话不是承诺。
 * 例：「这版先这样（我下次再帮你复查），或者告诉我…」——命中位置落在未闭合的左括号里，
 * 那只是插入语的一部分，不是助手在担责。实测漏网过一条，账本里多了一句截断半句的噪音。
 */
function isParentheticalFragment(raw, index) {
  const before = String(raw || "").slice(0, Math.max(0, index));
  let depth = 0;
  for (const ch of before) {
    if (ch === "（" || ch === "(") depth++;
    else if (ch === "）" || ch === ")") depth = Math.max(0, depth - 1);
  }
  return depth > 0;
}

/**
 * 「…，或者告诉我你能接受用 X」= 把选择权交回给对方，是建议不是承诺。
 * 只认句首附近紧跟第二人称的「或者/还是/要么」，免得把「我明天补上，或者后天」这类真承诺滤掉。
 */
function isEitherOrSuggestion(tail) {
  const s = String(tail || "");
  return /^[\s\S]{0,12}?(?:或者|还是|要么)\s*(?:告诉我|你先|你可以|你们|你)/.test(s);
}

/**
 * 「下次再帮你复查」「回头帮你看看有没有报错」= 姿态性客套，或把复核交回给对方，不是担责。
 * 2026-11-03 真机投诉：伙伴写「（下次再帮你复查）」，账上多了一条不是自己的事。
 * 只滤「帮你」紧跟复核/追问类动词、且 tail 短（没有明确交付物）的句子——
 * 「我明天帮你把配置改好」这类带交付物的照旧算承诺。宁可漏，不可灌水。
 */
function isBoastfulRecheck(tail) {
  const s = String(tail || "").replace(/\s+/g, "");
  if (s.length > 24) return false;
  if (!/^帮你/.test(s)) return false;
  if (/^帮你(?:再|重新)*(?:复查|检查|核对|确认|排查|复盘|看看|看一看|瞧一眼)/.test(s)) return true;
  if (/^帮你(?:再)?(?:重新)?(?:查|问|想|弄清楚|确认)(?:一下)?(?:怎么|为什么|是什么|多少|哪些|吗|呢)/.test(s)) return true;
  return false;
}

/**
 * 疑问句不是承诺：「一会儿顺口报一下吗？」是在征求意见，不是担责。
 * 2026-11-03 真机：这句被记进了账，提示词里天天追问一件没发生过的"事"。
 */
function isQuestion(tail) {
  const s = String(tail || "").trim();
  return /[吗呢？?]\s*$/.test(s);
}

/**
 * 引述 / 元讨论不是承诺。
 * 2026-11-04 真机：我在解释“什么才算承诺”时把这句原话复述了一遍，抽取器又把复述记成了新承诺，
 * 账本于是自我繁殖（p_mvzysesw_1 / p_mvyiu5rk_0 / p_mw0iq227_0 三条都是这么来的）。
 * 判据两条：命中落在未闭合的引号里；或命中前后紧邻元讨论词（句式/白名单/这类/不是承诺…）。
 */
const META_TALK = /句式|白名单|正则|抽取|提取|单测|不是承诺|不该(?:记|入)|多余条目|这类|这种真正的承诺/;
function isQuotedOrMetaTalk(raw, index, len = 0) {
  const s = String(raw || "");
  const before = s.slice(0, Math.max(0, index));
  const depth = (open, close) => Math.max(0, before.split(open).length - before.split(close).length);
  if (depth("「", "」") > 0 || depth("“", "”") > 0) return true;
  if (before.split("`").length % 2 === 0) return true;
  const ctx = s.slice(Math.max(0, index - 24), index + len + 24);
  return META_TALK.test(ctx);
}

/**
 * 从助手回复里提取延迟承诺（纯函数，可单测）。
 * 只认"时间词 + 我来做"的句式；条件句、否定句、给用户的建议一律不认。
 */
export function extractPromises(assistText, { at = new Date(), sessionId = "" } = {}) {
  const raw = String(assistText || "");
  if (!raw.trim()) return [];
  const atDate = at instanceof Date && !Number.isNaN(at.getTime()) ? at : new Date();
  const found = [];
  const patterns = [
    // ① "我 + 时间词 + 动作"：主语明确
    /我(明天|后天|下次|回头|稍后|待会|待会儿|一会儿|晚点|之后)([^\n。；;]{4,60})/g,
    // ② "时间词 + 我 + 动作"：主语同样明确。
    //    刻意**不认**"下次再重新检查一遍配置比较好"这类没有主语的句子——那是在给用户建议，
    //    不是助手自己担责；混进来一次，账本就成了噪音。
    /(?:^|[。；;！!？?\s])(明天|后天|下次|回头|稍后|待会|待会儿|一会儿|晚点|之后)我([^\n。；;]{4,60})/g,
  ];
  for (const re of patterns) {
    for (const m of raw.matchAll(re)) {
      const when = m[1];
      const tail = String(m[2] || "").trim();
      if (!tail) continue;
      // 括号里的插话、或者「或者告诉我你能接受…」这类把选择权交回去的句子，都不是承诺
      if (isParentheticalFragment(raw, m.index) || /^[）)]/.test(tail)) continue;
      if (isEitherOrSuggestion(tail)) continue;
      if (isBoastfulRecheck(tail)) continue;
      if (isQuestion(tail)) continue;
      // 引述/元讨论（讨论“什么算承诺”时复述的原话）不是新承诺
      if (isQuotedOrMetaTalk(raw, m.index, m[0].length)) continue;
      // 否定 = 决定，不是承诺
      if (/^(?:不|没|别|不用|不再)/.test(tail)) continue;
      // 条件句不是承诺
      const window = raw.slice(Math.max(0, m.index - 12), m.index + m[0].length);
      if (/如果|假如|要是|万一|除非/.test(window)) continue;
      // "我建议你下次…" 之类是在给用户建议，不是自己担责
      const lead = raw.slice(Math.max(0, m.index - 6), m.index);
      if (/建议|推荐|你可以|你可以先|不如你/.test(lead)) continue;
      const text = `${when}${tail}`.replace(/\s+/g, " ").slice(0, 120);
      // 整理类/格式类的"之后"常常是叙述顺序而非承诺，去掉明显的过程连接词开头
      if (/^(?:之后|下次)(?:我)?(?:再)?(?:说|讲|看情况)/.test(text)) continue;
      const days = DUE_HINTS[when];
      const due = days ? new Date(atDate.getTime() + days * 86400_000).toISOString() : null;
      found.push({
        id: `p_${atDate.getTime().toString(36)}_${found.length}`,
        at: atDate.toISOString(),
        sessionId: String(sessionId || "").slice(0, 64),
        text,
        due,
        status: "pending",
        evidence: null,
        closedAt: null,
      });
    }
  }
  // 同一轮里重复命中同一件事只留一条
  const seen = new Set();
  return found.filter((p) => {
    const k = keyOf(p.text);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function loadPromises(wsRoot, fsMod = fs) {
  try {
    const f = promisePaths(wsRoot).file;
    if (!fsMod.existsSync(f)) return [];
    const parsed = JSON.parse(fsMod.readFileSync(f, "utf8"));
    // 2026-10-22 修：历史账本是「对象（按序号键）」，只认数组会让整个承诺功能静默失效
    // （实测：文件里 180+ 条，loadPromises 却返回 0 条，提示词里的【待兑现承诺】一直是空的）。
    const list = Array.isArray(parsed) ? parsed : (parsed && typeof parsed === 'object' ? Object.values(parsed) : []);
    return list.filter((p) => p && typeof p === "object" && p.text);
  } catch { return []; }
}

function savePromises(wsRoot, list, fsMod = fs) {
  try {
    fsMod.mkdirSync(promisePaths(wsRoot).dir, { recursive: true });
    // 超限时优先丢弃已结清的旧账，绝不丢还挂着的 pending
    let next = list;
    if (next.length > MAX_RECORDS) {
      const closed = next.filter((p) => p.status !== "pending");
      const open = next.filter((p) => p.status === "pending");
      const room = Math.max(0, MAX_RECORDS - open.length);
      next = [...closed.slice(-room), ...open].sort((a, b) => String(a.at).localeCompare(String(b.at)));
    }
    atomicWriteText(promisePaths(wsRoot).file, JSON.stringify(next, null, 2), fsMod);
    return { ok: true, count: next.length };
  } catch (e) { return { ok: false, error: String(e?.message || e).slice(0, 80) }; }
}

/** 收录本轮的承诺；同要点已在账上（任意状态）就不再重复记。 */
export function recordPromises(wsRoot, list, fsMod = fs) {
  try {
    const incoming = Array.isArray(list) ? list : [];
    if (!incoming.length) return { ok: true, added: 0 };
    const existing = loadPromises(wsRoot, fsMod);
    const known = new Set(existing.map((p) => keyOf(p.text)));
    const added = incoming.filter((p) => !known.has(keyOf(p.text)));
    if (!added.length) return { ok: true, added: 0 };
    const saved = savePromises(wsRoot, [...existing, ...added], fsMod);
    return saved.ok ? { ok: true, added: added.length } : { ok: false, added: 0, error: saved.error };
  } catch (e) { return { ok: false, error: String(e?.message || e).slice(0, 80) }; }
}

/**
 * 2026-11-19：自动判定（harness 对照判「变差」等）落一条 kind:"fix" 的账。
 * 起因：外部评审查出 harness-试验.md 里 19 次「建议回退」、0 次执行——判定只写进日志，
 * 从没进待办；唯一一条手记的也被 3 天保鲜期自动搁置了。
 * 规则：同一个 fixKey 账上已有未结的，只累计次数、更新最近一次，不新开（以前同一件事登记 6 次）；
 * fix 账不受保鲜期影响，只能显式结清或由用户销账。
 */
export function recordFixPromise(wsRoot, { fixKey, text, recheck = "", at = new Date() } = {}, fsMod = fs) {
  try {
    const key = String(fixKey || "").trim();
    if (!key || !String(text || "").trim()) return { ok: false, error: "缺少 fixKey 或 text" };
    const list = loadPromises(wsRoot, fsMod);
    const atIso = (at instanceof Date ? at : new Date(at)).toISOString();
    const open = list.find((p) => p.kind === "fix" && p.fixKey === key && p.status === "pending");
    if (open) {
      open.hits = (Number(open.hits) || 1) + 1;
      open.lastAt = atIso;
      open.text = String(text).slice(0, 160);
      const saved = savePromises(wsRoot, list, fsMod);
      return saved.ok ? { ok: true, added: 0, merged: open.id } : { ok: false, error: saved.error };
    }
    const p = {
      id: `f_${new Date(atIso).getTime().toString(36)}`,
      at: atIso, sessionId: "auto", kind: "fix", fixKey: key,
      text: String(text).slice(0, 160), recheck: String(recheck).slice(0, 160),
      hits: 1, lastAt: atIso, due: null, status: "pending", evidence: null, closedAt: null,
    };
    const saved = savePromises(wsRoot, [...list, p], fsMod);
    return saved.ok ? { ok: true, added: 1, id: p.id } : { ok: false, error: saved.error };
  } catch (e) { return { ok: false, error: String(e?.message || e).slice(0, 80) }; }
}

/** 结清/作废。**必须显式调用**——本模块没有任何自动结清路径。 */
export function closePromise(wsRoot, id, { status = "kept", evidence = null, now = new Date() } = {}, fsMod = fs) {
  try {
    if (!["kept", "dropped", "missed"].includes(status)) return { ok: false, reason: "状态只能是 kept / dropped / missed" };
    const list = loadPromises(wsRoot, fsMod);
    const hit = list.find((p) => p.id === id);
    if (!hit) return { ok: false, reason: "承诺不存在" };
    hit.status = status;
    // 2026-11-03：evidence 传对象时旧代码 String() 出的是 "[object Object]"，账本里成了坏证据。
    const evText = evidence === null || evidence === undefined || evidence === ""
      ? ""
      : (typeof evidence === "object" ? JSON.stringify(evidence) : String(evidence));
    hit.evidence = evText ? evText.slice(0, 200) : null;
    hit.closedAt = (now instanceof Date ? now : new Date()).toISOString();
    const saved = savePromises(wsRoot, list, fsMod);
    if (!saved.ok) return { ok: false, id, status, reason: `承诺账本写入失败：${saved.error || "未知错误"}` };
    return { ok: true, id, status };
  } catch (e) { return { ok: false, error: String(e?.message || e).slice(0, 80) }; }
}

// ── 2026-10-18：销账工具 + 超期自动搁置 ──────────────────────────────
//
// 真机投诉：「我明确表示不需要了，她一直挂在记忆里当代办。」
// 根因：closePromise 只有夜间复盘和网页按钮在调，**模型自己没有销账手段**，
// 于是用户说"不用了"之后这条账只能一直 pending。
//
// 因此补两件事：
//   ① 给模型一个 promise_close（**只允许 dropped**）。规则①仍然成立：绝不自动/自行标记已兑现。
//   ② 超期搁置：pending 超过「承诺保鲜期」自动转 expired（不是 done），可人工改回，且不再进提示词。
//
// 2026-10-18 伙伴定口径：「超过三天的都不要了」。所以保鲜期从 14 天缩到 3 天——
// 三天都没结清的账不再当作欠着的事，也不该继续占她的待办位。
export const PROMISE_STALE_DAYS = 3;

export const PROMISE_TOOL_SCHEMAS = [{
  type: "function",
  function: {
    name: "promise_close",
    description: "把一条自己承诺过、但用户已明确表示不需要的事从待兑现账上销掉（只能销账，不能标记已兑现）。用户说「不用了 / 不需要 / 别做了 / 算了」时立刻调用，不要留着继续当待办。",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string", description: "【待兑现承诺】清单里那一条的 id（p_ 开头）" },
        reason: { type: "string", description: "用户的明确说法，例如「这个不用了」。会作为销账证据留存" },
      },
      required: ["id", "reason"],
    },
  },
}];

/** 超期未结清的 pending 自动转 expired。不是"已兑现"，是"不再当待办"。 */
export function expireStalePromises(wsRoot, { days = PROMISE_STALE_DAYS, now = new Date(), fsMod = fs } = {}) {
  try {
    const list = loadPromises(wsRoot, fsMod);
    const nowMs = (now instanceof Date ? now : new Date()).getTime();
    let expired = 0;
    for (const p of list) {
      if (p.status !== "pending") continue;
      if (p.kind === "fix") continue; // 自动判定出的修复账不过期：要么做，要么由用户裁决
      const at = new Date(p.at).getTime();
      if (!Number.isFinite(at)) continue;
      if (nowMs - at <= days * 86400_000) continue;
      p.status = "expired";
      p.evidence = `超过 ${days} 天未结清，自动搁置（未标记已兑现，可人工改回）`;
      p.closedAt = new Date(nowMs).toISOString();
      expired++;
    }
    if (!expired) return { ok: true, expired: 0 };
    const saved = savePromises(wsRoot, list, fsMod);
    return saved.ok ? { ok: true, expired } : { ok: false, expired: 0, error: saved.error };
  } catch (e) { return { ok: false, error: String(e?.message || e).slice(0, 80) }; }
}

/** 模型侧销账执行器：只允许 dropped，且必须带用户原话作为证据。 */
export function promiseExtraExecutors(wsRoot, { now = () => new Date() } = {}) {
  return {
    promise_close: (args = {}) => {
      const id = String(args?.id || "").trim();
      const reason = String(args?.reason || "").trim();
      if (!id) return { text: "缺少 id：用【待兑现承诺】清单里的 p_ 开头编号，不要编造", isError: true };
      if (!reason) return { text: "缺少 reason：写清用户是怎么说的（例如「这个不用了」）作为销账证据", isError: true };
      const hit = loadPromises(wsRoot).find((p) => p.id === id);
      if (!hit) return { text: `账上没有 ${id}；用清单里的真实 id，不要猜`, isError: true };
      if (hit.status !== "pending") return { text: `这条已经结清（${hit.status}），不用重复销账`, isError: false };
      const r = closePromise(wsRoot, id, { status: "dropped", evidence: `用户明确不需要：${reason}`, now: now() });
      if (!r.ok) return { text: `销账失败：${r.reason || r.error || "未知错误"}`, isError: true };
      const left = pendingPromises(wsRoot, { now: now() }).length;
      const brief = hit.text.length > 60 ? `${hit.text.slice(0, 60)}…` : hit.text;
      return { text: `已销账：${brief}。账上还剩 ${left} 条待兑现。`, isError: false };
    },
  };
}

const dayPhrase = (ms) => {
  const days = Math.floor(ms / 86400_000);
  if (days <= 0) {
    const hours = Math.floor(ms / 3600_000);
    return hours <= 0 ? "刚刚" : `${hours} 小时前`;
  }
  return days === 1 ? "昨天" : `${days} 天前`;
};

/** 到期/积压判定：有明确 due 就比 due，否则按挂了多久算。 */
export function promiseAge(p, now = new Date()) {
  const at = new Date(p?.at).getTime();
  const nowMs = (now instanceof Date ? now : new Date()).getTime();
  if (!Number.isFinite(at)) return { ms: 0, overdue: false, phrase: "时间未知" };
  const ms = Math.max(0, nowMs - at);
  const dueMs = p?.due ? new Date(p.due).getTime() : NaN;
  const overdue = Number.isFinite(dueMs) ? nowMs > dueMs + 86400_000 : ms > 7 * 86400_000;
  return { ms, overdue, phrase: dayPhrase(ms) };
}

// 只合并明确标记的重复项。过期、缺失和循环引用保留一个可见代表。
// 同组已有结论时不再派发副本，原始账本仍可用于复核。
export function openPromises(list) {
  const byId = new Map(list.filter(p => p.id).map(p => [p.id,p]));
  function group(p) {
    if (!p.dupeOf) return p.id || p;
    const seen = new Set();
    while (p.dupeOf) {
      if (seen.has(p.id)) return [...seen].slice([...seen].indexOf(p.id)).sort()[0];
      seen.add(p.id);
      if (!byId.has(p.dupeOf)) return p.dupeOf;
      p = byId.get(p.dupeOf);
    }
    return p.id;
  }
  const groups = new Map();
  const settled = new Set();
  for (const p of list) {
    const key = group(p);
    // 历史副本可能先于主单关闭，不能因此把未处理的主单一起隐藏。
    if (["kept","dropped","missed"].includes(p.status) &&
        (key === p.id || byId.get(key)?.status !== "pending")) settled.add(key);
    if (p.status !== "pending") continue;
    if (!groups.has(key) || p.id === key) groups.set(key,p);
  }
  return [...groups].filter(([key]) => !settled.has(key)).map(([,p]) => p);
}

/** 用户事项优先，同类中先看逾期和等待时间。 */
export function pendingPromises(wsRoot, { now = new Date(), limit = 0, fsMod = fs } = {}) {
  const list = openPromises(loadPromises(wsRoot, fsMod))
    .map((p) => ({ ...p, age: promiseAge(p, now) }))
    .sort((a, b) => (Number(a.kind === "fix") - Number(b.kind === "fix")) || (Number(b.age.overdue) - Number(a.age.overdue)) || (b.age.ms - a.age.ms));
  return limit > 0 ? list.slice(0, limit) : list;
}

/**
 * 注入提示词的文本。**不写"已完成"**，只陈述账上有什么，并要求主动交代。
 * 没有待兑现承诺时返回空串——不要为了显得尽责而占上下文。
 */
export function pendingPromiseText(wsRoot, { now = new Date(), limit = 5, fsMod = fs, includeFixes = true } = {}) {
  const pending = pendingPromises(wsRoot, { now, limit, fsMod });
  const personal = pending.filter(p => p.kind !== "fix");
  const list = personal.length || !includeFixes ? personal : pending.slice(0, 1);
  if (!list.length) return "";
  // 带 id：不给编号，模型没法调用 promise_close 销账（2026-10-18）
  const lines = list.map((p) => p.kind === "fix"
    ? `- [${p.id}] 【系统判定·待处理】${p.age.phrase}起：${p.text}${Number(p.hits) > 1 ? `（已判 ${p.hits} 次）` : ""}${p.recheck ? `；复测：${p.recheck}` : ""}。做不了或不该改，就问用户要不要保留，别搁着`
    : `- [${p.id}] ${p.age.phrase}：${p.text}${p.age.overdue ? "（已逾期）" : ""}`);
  return [
    "【待兑现承诺】以下是你自己此前说过要做的事，账上还没结清。",
    "主动交代进度：做完了就给出可核查的证据并说明；没做就说没做。",
    "用户明确说过「不用了 / 不需要 / 别做了 / 算了」的，**立刻用 promise_close(id, reason=他的原话) 销账**，不要留着继续当待办，也不要再提。",
    "不要假装没说过，也不要把「打算做」讲成「已经做了」。",
    ...lines,
  ].join("\n");
}
