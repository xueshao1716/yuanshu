// ===== about-me.mjs —— 「关于你」：她记得你什么，一页看全、能改能删（2026-11-29）=====
//
// 学字节「小豆」的「关于你」页。元枢对用户的了解散在三处 markdown 里，网页上只有
// 记忆库面板能改 sqlite 那一份，下面这三份只能去翻文件：
//   · 记忆/关系记忆.md —— 对你的了解（称呼 / 说话方式 / 雷点 / 习惯…），按 ## 分段
//   · 记忆/纠正记忆.md —— 你纠正过她的，按 ## / ### 分段
//   · 记忆.md          —— 固定约定，按 ## 分段（项目状态也混在里面，前端默认收起）
// 这里只做「按标题切段 → 改正文 / 删整段」。段 id 带正文哈希：页面开着期间文件被别处改过，
// 旧 id 就对不上，直接报「已变化，请刷新」，不会拿旧内容覆盖新内容。
// 每次改动把改前改后记进 记忆/运行时/关于你-改动.jsonl（留 200 行），删错了能找回。
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { atomicWriteText } from "./atomic-io.mjs";

export const ABOUT_SOURCES = Object.freeze([
  { key: "relation", label: "我对你的了解", rel: path.join("记忆", "关系记忆.md") },
  { key: "correction", label: "你纠正过我的", rel: path.join("记忆", "纠正记忆.md") },
  { key: "fixed", label: "固定约定", rel: "记忆.md" },
]);
const LOG_REL = path.join("记忆", "运行时", "关于你-改动.jsonl");
const MAX_LOG = 200;
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });

const hash = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12);

/**
 * 按 ##/### 标题切段。首个标题之前的文件头（# 标题 + 说明）不算段，原样保留。
 * 返回 {head, blocks:[{heading, level, body, raw}]}，head + blocks.raw 拼回去等于原文。
 */
export function splitBlocks(text) {
  const lines = String(text || "").split("\n");
  const blocks = [];
  const head = [];
  let cur = null;
  for (const line of lines) {
    const m = line.match(/^(#{2,3})\s+(.*?)\r?$/);   // 纠正记忆.md / 记忆.md 是 CRLF，不吃掉 \r 就一段都切不出
    if (m) {
      cur = { heading: m[2].trim(), level: m[1].length, lines: [line] };
      blocks.push(cur);
    } else if (cur) cur.lines.push(line);
    else head.push(line);
  }
  return {
    head: head.join("\n"),
    blocks: blocks.map(b => ({ heading: b.heading, level: b.level, body: b.lines.slice(1).join("\n"), raw: b.lines.join("\n") })),
  };
}

function joinBlocks(head, blocks) {
  return [head, ...blocks.map(b => b.raw)].join("\n");
}

const blockId = (key, i, b) => `${key}:${i}:${hash(b.raw)}`;

function sourceOf(key) {
  const s = ABOUT_SOURCES.find(x => x.key === key);
  if (!s) throw bad("不认识的记忆来源");
  return s;
}

/** 读全部三处，给前端 */
export function readAboutMe(wsRoot) {
  return ABOUT_SOURCES.map(s => {
    let text = "";
    try { text = fs.readFileSync(path.join(wsRoot, s.rel), "utf8"); } catch {}
    const { blocks } = splitBlocks(text);
    return {
      key: s.key, label: s.label, file: s.rel.replace(/\\/g, "/"),
      blocks: blocks.map((b, i) => ({ id: blockId(s.key, i, b), heading: b.heading, level: b.level, body: b.body.replace(/\r\n/g, "\n").trim() })),
    };
  });
}

function logChange(wsRoot, row) {
  try {
    const file = path.join(wsRoot, LOG_REL);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    let lines = [];
    try { lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean); } catch {}
    lines.push(JSON.stringify(row));
    atomicWriteText(file, lines.slice(-MAX_LOG).join("\n") + "\n");
  } catch {}
}

/**
 * 改正文（body 给字符串）或删整段（body 给 null）。
 * id 对不上（文件在别处被改过）→ 409。
 */
export function editAboutBlock(wsRoot, id, { body = null, heading = null } = {}, now = new Date()) {
  const [key, idxStr] = String(id || "").split(":");
  const src = sourceOf(key);
  const file = path.join(wsRoot, src.rel);
  let text = "";
  try { text = fs.readFileSync(file, "utf8"); } catch { throw bad("记忆文件不存在", 404); }
  const { head, blocks } = splitBlocks(text);
  const i = Number(idxStr);
  const b = blocks[i];
  if (!b || blockId(key, i, b) !== id) throw bad("这段记忆已经变了，请刷新后再改", 409);
  let next;
  if (body == null) {
    next = blocks.filter((_, j) => j !== i);
  } else {
    const h = heading != null && String(heading).trim() ? String(heading).replace(/\s+/g, " ").trim().slice(0, 80) : b.heading;
    const eol = text.includes("\r\n") ? "\r\n" : "\n";   // 沿用原文件的换行，CRLF 文件不改成混排
    const clean = String(body).replace(/\r\n/g, "\n").replace(/^#{1,3}\s/gm, "").trimEnd().replace(/\n/g, eol);
    // 段与段之间留一个空行，和原文件的排版一致
    // raw 是按 \n 切出来的行再拼回去的，末尾空行在 CRLF 文件里是一个孤零零的 \r
    const raw = `${"#".repeat(b.level)} ${h}${eol}${clean}${eol}${eol === "\r\n" ? "\r" : ""}`;
    next = blocks.map((x, j) => j === i ? { ...x, heading: h, body: clean, raw } : x);
  }
  atomicWriteText(file, joinBlocks(head, next));
  logChange(wsRoot, { at: now.toISOString(), file: src.rel.replace(/\\/g, "/"), heading: b.heading, action: body == null ? "delete" : "edit", before: b.raw.slice(0, 4000), after: body == null ? "" : String(body).slice(0, 4000) });
  return { ok: true };
}
