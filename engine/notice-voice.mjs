// ===== notice-voice.mjs —— 主动推送的"她自己说"（2026-10-30）=====
//
// 伙伴的原话：
//   「💬 元枢 · 下午━━━━━━━━• 离开 49 分钟 了，要不要回来接着做？—— 16:42 · 详情在元枢」
//   「这个汇报太生硬了，话术不活。前面改成主人物的名称，后面别写详情在元枢，应该简单汇报什么事。」
//   「晚上的反思进化、早上的晨报也应该报一下，排版让她自己决定，但一定要好看。」
//
// 离开提醒、简报和审批直接按记录生成；其余模型文案仍走重试与校验。
import { factNotices } from "./notice-facts.mjs";
export { coldWakeFacts, morningFacts } from "./notice-facts.mjs";
import fs from "node:fs";
import path from "node:path";

const PERSONA_REL = path.join("记忆", "人格定义.json");

export const FORBIDDEN = ["元枢", "详情在元枢", "系统提示", "作为AI", "作为一个AI"];

export function personaName(wsRoot) {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(String(wsRoot || "."), PERSONA_REL), "utf8"));
    const name = String(raw?.name || raw?.名字 || "").trim();
    if (name) return name.slice(0, 12);
  } catch {}
  return "小语";
}

/** 兜底话术：模型不可用/不合格时才用。刻意口语、短、说清事。 */
export const FALLBACK = {
  ...factNotices,
  done: ({ what, minutes, gate, files, source }) => (gate?.verdict === "RED"
    ? `${what || "手头的活"}干完了，但交付门没过：${String(gate.summary || "有改动没被验证").slice(0, 60)}`
    : gate?.verdict === "YELLOW"
      ? `${what || "手头的活"}做完了，${String(gate.summary || "需要你确认").replace(/^可以交付[，,]?/, "").slice(0, 70)}`
      : `${what || "手头的活"}做完了${minutes ? `，用了 ${minutes} 分钟` : ""}。${Array.isArray(files) && files.length ? "产出：" + files.slice(0, 4).join("、") + (files.length > 4 ? " 等。" : "。") : "产出已归档到生成物。"}${source ? `来源：${String(source).slice(0, 30)}。` : ""}要清单我再整理，要改下一版直接说。`),
};

/** 各类型的写作要求（给模型的要求，不是最终文案） */
export function briefFor(kind, facts = {}) {
  // 2026-10-30：提示词里不要列"禁用词清单"——模型会把它原样复述回来。
  const base = [
    "写一条手机上发的短消息，第一人称，像跟熟人说话。",
    "40 字以内，最多一个 emoji，一眼能看出发生了什么。",
    "语气克制、可靠、像靠谱的搭档；可以轻松，但不抱怨、不自嘲、不玩梗。",
    "直接给消息本身，不要解释、不要列要求、不要加引号。",
  ];
  if (Object.hasOwn(factNotices, kind)) return factNotices[kind](facts);
  if (kind === "done" && facts.gate?.verdict === "RED") {
    return [...base,
      `背景：${facts.what || "手头的活"} 的改动没有被验证覆盖：${String(facts.gate.summary || "").slice(0, 80)}`,
      "必须如实说：活干到哪、交付门为什么没过、还差什么验证。不许说完成。",
    ].join("\n");
  }
  if (kind === "done") {
    return [...base,
      `背景：${facts.what || "手头的活"} 已经做完了${facts.minutes ? `，用了 ${facts.minutes} 分钟` : ""}。`,
      "要说清：哪件事做完了、用了多久、结果在哪看。别邀功，别重复对方的话。",
    ].join("\n");
  }
  return [...base, `背景：${facts.what || "一件事做完了"}。`].join("\n");
}

/** 校验：返回 {ok, reasons[]} */
export function checkNotice(text, { kind = "away", maxChars = 80, facts = {} } = {}) {
  const t = String(text || "").trim();
  const reasons = [];
  if (!t) reasons.push("空内容");
  if (t.length > maxChars) reasons.push(`太长（${t.length} > ${maxChars}）`);
  for (const w of FORBIDDEN) if (t.includes(w)) reasons.push(`出现禁用词「${w}」`);
  if ((t.match(/\n/g) || []).length > 2) reasons.push("换行太多");
  // 2026-10-30：真机写过「复盘了 101 件破事…明天躺平摆烂 🤡」——这不是产品该有的语气
  if (/(摆烂|躺平|破事|宕机|烂透|崩了|废了|自闭)/.test(t)) reasons.push("语气太丧");
  // 2026-10-30：推理模型会把「我们需要回答…」这种思考过程当正文吐回来，这不是消息
  if (/^(我们需要|We need|让我|先看|首先|题目|好的，我)/.test(t)) reasons.push("这是推理过程，不是消息");
  if (Object.hasOwn(factNotices, kind)) {
    // 不靠关键词猜测是否在说真话，逐字核对由同一份事实生成的正文。
    const expected = factNotices[kind](facts);
    if (t !== expected) {
      const noTrace = kind === "reflection" && !facts.report && !facts.events;
      reasons.push(noTrace ? "没有轨迹却说有发现" : "文案与通知事实不一致");
    }
    if (t === expected) return { ok: reasons.length === 0, reasons };
  }
  // 至少有点具体信息：数字、时间、动作词，三选一
  if (!/\d/.test(t) && !/(分钟|小时|今天|昨天|明天|早|晚)/.test(t) && !/(做完|弄好|弄完|记下|列好|过了一遍|留着|复盘|整理|收尾|排好|归了|看了|完成|跑完|交付|好了)/.test(t)) {
    reasons.push("没看出发生了什么");
  }
  return { ok: reasons.length === 0, reasons };
}

/**
 * 让她写一条：write(prompt) → 文本（模型）。校验不过重写一次，再不行兜底。
 * @returns {{text:string, source:'model'|'fallback'|'model-retry', reasons:string[]}}
 */
export async function composeNotice({ kind = "away", facts = {}, wsRoot = ".", write = null, maxChars = 80 } = {}) {
  if (Object.hasOwn(factNotices, kind)) {
    return { text: factNotices[kind](facts), source: "fallback", reasons: [] };
  }
  const fallback = (FALLBACK[kind] || FALLBACK.done)(facts);
  if (typeof write !== "function") return { text: fallback, source: "fallback", reasons: ["没有写作通道"] };

  const brief = briefFor(kind, facts);
  let lastReasons = [];
  // 2026-10-31：交付门 RED 时，直接给"没过门"的兜底——不把决定权交给模型
  if (kind === "done" && facts.gate && ["RED", "YELLOW"].includes(facts.gate.verdict)) {
    const text = FALLBACK.done(facts);
    try { if (typeof write === "function" && !writeBlocked) console.log("[notice] 交付门 RED，使用兜底话术") } catch {}
    return { text, source: "fallback", reasons: [`交付门 ${facts.gate.verdict}`] };
  }
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt = attempt === 0
        ? `${brief}\n\n只输出这条消息本身，不要解释。`
        : `${brief}\n\n上一次这样写不行：${lastReasons.join("；")}。重写，仍然只输出消息本身。`;
      const raw = await write(prompt);
      let text = String(raw || "").trim().replace(/^["「『]|["」』]$/g, "").trim();
      // 写成长篇（复述要求）时，抽第一句真像消息的；抽不出来就让校验去判死
      if (text.length > maxChars && text.length > 120) {
        const sentences = text.split(/(?<=[。！？!?\n])/).map((x) => x.trim()).filter(Boolean);
        const pick = sentences.find((x) => x.length <= maxChars && !/^(要求|背景|注意|不要|规则|格式)[：:]/.test(x));
        if (pick) text = pick;
      }
      const checked = checkNotice(text, { kind, maxChars, facts });
      if (checked.ok) return { text, source: attempt === 0 ? "model" : "model-retry", reasons: [] };
      lastReasons = checked.reasons;
    } catch (e) {
      lastReasons = [`写作失败：${String(e?.message || e).slice(0, 60)}`];
    }
  }
  try { if (lastReasons.length) console.log(`[notice] 用兜底话术（${kind}）：${lastReasons.join("；")}`) } catch {}
  return { text: fallback, source: "fallback", reasons: lastReasons };
}

/** 人类名 + 一句"什么事"，给推送排版用 */
export function noticeEnvelope({ kind = "away", facts = {}, now = Date.now(), text = "" }) {
  const d = new Date(now);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const clockSlot = d.getHours() < 6 ? "夜里" : d.getHours() < 12 ? "早上" : d.getHours() < 14 ? "中午" : d.getHours() < 19 ? "下午" : "晚上";
  // 2026-10-30：时段要说的是"这条是什么简报"，不是此刻几点——夜里补跑的晨报不该写"下午"
  const slot = kind === "night" ? (d.getHours() < 5 ? clockSlot : "晚上") : kind === "morning" ? "早上" : clockSlot;
  const summary = kind === "away" ? (facts.away ? "近 " + facts.away + " 的动态" : "近期动态")
    : Object.hasOwn(factNotices, kind) ? factNotices[kind](facts)
    : String(facts.what || "一件事做完了").slice(0, 24);
  return { head: `${slot} ${hh}:${mm}`, summary, body: text };
}
