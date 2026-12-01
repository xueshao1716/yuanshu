// ===== skill-candidates.mjs —— 成功一次，提议固化成技能（2026-12-01）=====
//
// 参考 GenericAgent「做成一次就沉淀成技能」，但不自动装：
//   1. 收轮时（零 token）按客观信号判断这轮值不值得固化，值得就记一条候选；
//   2. 用户在面板点「起草」，才调辅助模型按 skill-author 的格式写 SKILL.md；
//   3. 用户点「安装」，走 installSkill 的同一道校验（不合格不落盘）。
// 任何读写异常都吞掉，绝不影响对话收尾。
import fs from "node:fs";
import path from "node:path";
import { buildAuthorPrompt } from "./skill-author.mjs";

export const CANDIDATES_REL = path.join("记忆", "运行时", "技能候选.jsonl");
export const MIN_OK_TOOLS = 4;          // 至少 4 次成功的工具调用才算"多步任务"
export const MAX_FAIL_RATIO = 1 / 3;    // 失败占比超过 1/3 说明在乱试，不值得固化
export const DAILY_LIMIT = 3;           // 每天最多提 3 条，免得刷屏
export const PENDING_CAP = 20;          // 待处理候选封顶
const DEDUPE_DAYS = 14;

const READ_ONLY = /^(read|ls|glob|grep|find|search|web_?search|web_?fetch|recall|memory_search|think|todo\w*)$/i;

export function candidatesPath(wsRoot) {
  return path.join(String(wsRoot || "."), CANDIDATES_REL);
}

/** 签名：工具名序列（去连续重复）+ 用户原话前 24 个有效字符。用来去重。 */
export function candidateSignature(userText, toolEvents = []) {
  const names = [];
  for (const e of toolEvents) {
    if (e?.type !== "tool") continue;
    if (names[names.length - 1] !== e.name) names.push(String(e.name || "?"));
  }
  const text = String(userText || "").replace(/[\s\p{P}]+/gu, "").slice(0, 24);
  return `${names.join(">")}|${text}`;
}

/**
 * 判断本轮值不值得提议固化。只用客观信号：
 *   关系判定不是负向；成功工具数 ≥ MIN_OK_TOOLS；失败占比 ≤ MAX_FAIL_RATIO；
 *   最后一次工具调用成功；至少一次非只读工具（真的做了事，不只是在查）；用户原话不是太短。
 */
export function judgeSkillCandidate({ userText = "", toolEvents = [], verdictKind = "neutral", sessionTitle = "" } = {}) {
  const tools = (toolEvents || []).filter((e) => e?.type === "tool");
  const okCount = tools.filter((e) => e.ok !== false).length;
  const failCount = tools.length - okCount;
  const reject = (reason) => ({ ok: false, reason });
  if (verdictKind === "negative") return reject("用户不满意");
  if (/造技能/.test(String(sessionTitle || ""))) return reject("本身就是造技能会话");
  if (String(userText || "").trim().length < 6) return reject("用户原话太短");
  if (okCount < MIN_OK_TOOLS) return reject(`成功工具调用不足 ${MIN_OK_TOOLS} 次`);
  if (failCount / tools.length > MAX_FAIL_RATIO) return reject("失败太多");
  if (tools[tools.length - 1]?.ok === false) return reject("最后一步失败");
  if (!tools.some((e) => !READ_ONLY.test(String(e.name || "")))) return reject("只查不做");
  return { ok: true, reason: "", signature: candidateSignature(userText, tools) };
}

export function readCandidates(wsRoot) {
  try {
    return fs.readFileSync(candidatesPath(wsRoot), "utf8").split(/\r?\n/).filter(Boolean).map((l) => {
      try { return JSON.parse(l) } catch { return null }
    }).filter(Boolean);
  } catch { return [] }
}

function writeCandidates(wsRoot, list) {
  const file = candidatesPath(wsRoot);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, list.map((c) => JSON.stringify(c)).join("\n") + (list.length ? "\n" : ""), "utf8");
}

function briefArgs(args) {
  let s = "";
  try { s = typeof args === "string" ? args : JSON.stringify(args ?? {}) } catch { s = String(args) }
  return s.replace(/\s+/g, " ").slice(0, 160);
}

/** 记一条候选。返回 { recorded, reason, candidate? }。 */
export function recordSkillCandidate(wsRoot, { userText = "", toolEvents = [], reply = "", sessionId = "", verdictKind = "neutral", sessionTitle = "", now = new Date() } = {}) {
  try {
    if (!wsRoot) return { recorded: false, reason: "没有工作区" };
    const j = judgeSkillCandidate({ userText, toolEvents, verdictKind, sessionTitle });
    if (!j.ok) return { recorded: false, reason: j.reason };
    const list = readCandidates(wsRoot);
    const nowMs = now.getTime();
    const today = now.toISOString().slice(0, 10);
    if (list.some((c) => c.signature === j.signature && nowMs - Date.parse(c.at) < DEDUPE_DAYS * 86400e3)) {
      return { recorded: false, reason: "近期已提过同类候选" };
    }
    if (list.filter((c) => String(c.at || "").startsWith(today)).length >= DAILY_LIMIT) return { recorded: false, reason: "今天已提够" };
    if (list.filter((c) => c.status === "pending" || c.status === "drafted").length >= PENDING_CAP) return { recorded: false, reason: "待处理候选已满" };
    const tools = toolEvents.filter((e) => e?.type === "tool");
    const candidate = {
      id: `sc-${nowMs.toString(36)}`,
      at: now.toISOString(),
      status: "pending",
      sessionId: String(sessionId || ""),
      signature: j.signature,
      userText: String(userText).slice(0, 400),
      steps: tools.slice(0, 24).map((e) => ({ name: String(e.name || "?"), args: briefArgs(e.args), ok: e.ok !== false })),
      replyExcerpt: String(reply || "").slice(0, 600),
    };
    list.push(candidate);
    writeCandidates(wsRoot, list.slice(-200));
    return { recorded: true, reason: "", candidate };
  } catch (e) {
    return { recorded: false, reason: String(e?.message || e).slice(0, 120) };
  }
}

export function listSkillCandidates(wsRoot, { status = "" } = {}) {
  const all = readCandidates(wsRoot);
  return (status ? all.filter((c) => c.status === status) : all).slice().reverse();
}

export function getSkillCandidate(wsRoot, id) {
  return readCandidates(wsRoot).find((c) => c.id === id) || null;
}

export function updateSkillCandidate(wsRoot, id, patch = {}) {
  const list = readCandidates(wsRoot);
  const i = list.findIndex((c) => c.id === id);
  if (i < 0) return null;
  list[i] = { ...list[i], ...patch, updatedAt: new Date().toISOString() };
  writeCandidates(wsRoot, list);
  return list[i];
}

/** 起草用的消息：skill-author 的格式要求 + 这次成功的真实步骤。 */
export function buildDraftMessages(candidate) {
  const c = candidate || {};
  const steps = (c.steps || []).map((s, i) => `${i + 1}. ${s.name}${s.ok ? "" : "（失败）"} ${s.args}`).join("\n");
  const goal = `把下面这次已经做成的任务，提炼成以后可复用的做法。用户原话：${c.userText || ""}`;
  return [
    { role: "system", content: "你是元枢，在把自己做成过的一件事沉淀成技能。只输出 SKILL.md 正文，不要代码围栏、不要解释。" },
    {
      role: "user",
      content: [
        buildAuthorPrompt({ goal }),
        "",
        "这次实际执行的工具步骤（参数已截断）：",
        steps || "（无）",
        "",
        "最后的回复摘录：",
        c.replyExcerpt || "（无）",
        "",
        "要求：步骤写成可泛化的做法，不要写死这次的具体文件名/数值；失败的步骤写进「边界」。",
        "第一行就是「# 技能名」，技能名用简短中文或 kebab-case 英文。",
      ].join("\n"),
    },
  ];
}

/** 模型输出 → SKILL.md 正文 + 推荐技能名。 */
export function parseDraft(text) {
  let t = String(text || "").trim();
  const fence = t.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```\s*$/);
  if (fence) t = fence[1].trim();
  const title = (t.match(/^#\s+(.+)$/m)?.[1] || "").trim();
  const name = title.replace(/[\\/:*?"<>|]/g, "_").replace(/\s+/g, "-").slice(0, 40);
  return { content: t, name };
}
