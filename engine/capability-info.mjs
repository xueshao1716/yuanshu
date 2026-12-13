// engine/capability-info.mjs —— 让模型能查"我到底有什么能力"（2026-12-13）
//
// 借鉴 DSH 0.3.0：可以在对话里引用已安装的插件，让智能体获知版本、安装位置与启用状态。
// 元枢现状：技能/插件/MCP 的数据都有，但模型自己没有可靠入口——只能靠提示词里的静态清单，
// 而静态清单必然过时（今天用户技能从 132 变成 184 就是这么发生的）。
//
// 设计取舍：
//   · 只做**工具**，不往系统提示里注入动态清单——注入会随技能增删变化，打碎 prompt 前缀缓存
//     （我们 11 月刚为此把时间/情绪/待办全部搬到末尾，不能又开一个口子）。
//   · 数据源复用现有实现，不重复扫描：技能用 stats-api.listSkills()、插件用 plugin-store.listInstalled()、
//     MCP 用 mcp-client.loadMcpConfig()（只看配置；运行时连接状态由宿主补，读不到就标 unknown）。

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DESC_MAX = 80;
const LIST_MAX = 200;
const NAME_MAX = 120;

const clip = (v, max) => {
  const s = String(v ?? "").replace(/\s+/g, " ").trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

const TYPE_OF = { skill: "技能", plugin: "插件", mcp: "MCP" };

/**
 * 兜底：按目录扫技能（不依赖服务端初始化）。
 * 三个来源与运行时的加载顺序一致：内置 → 工作区 → 用户目录。
 */
function scanSkillDirs({ wsRoot = "", deps = {} } = {}) {
  const fsMod = deps.fs || fs;
  const osMod = deps.os || os;
  const roots = [
    { dir: path.join(wsRoot || ".", "技能"), source: "自建 · 本地" },
    { dir: path.join(osMod.homedir(), ".pi", "agent", "skills"), source: "线上 · 已安装" },
    { dir: path.join(osMod.homedir(), ".agents", "skills"), source: "线上 · 已安装" },
  ];
  const out = [];
  const seen = new Set();

  for (const { dir, source } of roots) {
    let entries = [];
    try { entries = fsMod.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      if (!e.isDirectory()) continue;
      const name = String(e.name || "").trim();
      if (!name || seen.has(name)) continue;
      const skillFile = path.join(dir, name, "SKILL.md");
      let description = "";
      let exists = false;
      try {
        const raw = fsMod.readFileSync(skillFile, "utf8");
        exists = true;
        const m = raw.match(/^description:\s*(.+)$/m) || raw.match(/^#\s*(.+)$/m);
        description = m ? m[1] : "";
      } catch { /* 没有 SKILL.md 也照样算一个能力，只是没说明 */ }
      seen.add(name);
      out.push({ kind: "skill", name: clip(name, NAME_MAX), description: clip(description, DESC_MAX), source, path: skillFile, enabled: exists });
    }
  }
  return out;
}



/**
 * 汇总三类能力。
 * @param {{ wsRoot: string, deps?: object }} opts
 * @returns {Promise<{ ok: boolean, counts: object, items: object[], truncated: boolean, notes: string[] }>}
 */
export async function listCapabilities({ wsRoot = "", deps = {} } = {}) {
  const notes = [];
  const items = [];

  // ① 技能
  // 优先用服务端已初始化的 listSkills（它合并了内置/工作区/用户三处）；
  // 独立进程或初始化失败时退到"自己扫目录"——宁可多写 20 行，也不要因为依赖没注入就报"技能 0 项"
  // （今天用户技能从 132 变 184 就是这么发现的：报 0 会被误读成"没有能力"）。
  try {
    const listSkills = deps.listSkills || (await import("./stats-api.mjs")).listSkills;
    const raw = await listSkills();
    if (!Array.isArray(raw) || !raw.length) throw new Error("listSkills 未返回条目");
    for (const s of raw) {
      const name = String(s?.name || "").trim();
      if (!name) continue;
      items.push({
        kind: "skill",
        name: clip(name, NAME_MAX),
        description: clip(s?.description || "", DESC_MAX),
        source: String(s?.sourceLabel || s?.source || s?.location || ""),
        path: String(s?.path || ""),
        enabled: true,
      });
    }
  } catch (e) {
    const scanned = scanSkillDirs({ wsRoot, deps });
    for (const s of scanned) items.push(s);
    if (!scanned.length) {
      try {
        const builtin = (deps.listBuiltinSkills || (await import("./stats-api.mjs")).listBuiltinSkills)();
        for (const b of Array.isArray(builtin) ? builtin : []) {
          const name = String(b?.name || "").trim();
          if (!name) continue;
          items.push({ kind: "skill", name: clip(name, NAME_MAX), description: clip(b?.description || "", DESC_MAX), source: "内置 · 只读", path: String(b?.path || ""), enabled: true });
        }
      } catch {}
    }
    const after = items.filter((i) => i.kind === "skill");
    if (!after.length) notes.push(`技能读取失败：${clip(e?.message || e, 80)}`);
  }

  // ② 插件
  try {
    const listPlugins = deps.listPlugins || (await import("./plugin-store.mjs")).listInstalled;
    const raw = listPlugins(wsRoot) || [];
    for (const p of Array.isArray(raw) ? raw : []) {
      const name = String(p?.name || p?.id || "").trim();
      if (!name) continue;
      items.push({
        kind: "plugin",
        name: clip(name, NAME_MAX),
        description: clip(p?.description || p?.summary || "", DESC_MAX),
        source: "已安装插件",
        path: String(p?.path || ""),
        version: String(p?.version || ""),
        enabled: p?.enabled !== false && p?.exists !== false,
      });
    }
  } catch (e) {
    notes.push(`插件读取失败：${clip(e?.message || e, 80)}`);
  }

  // ③ MCP 服务（只看配置；连接状态由宿主在用，这里如实标 unknown）
  try {
    const loadMcp = deps.loadMcpConfig || (await import("./mcp-client.mjs")).loadMcpConfig;
    const cfg = loadMcp(wsRoot) || { servers: [] };
    for (const s of Array.isArray(cfg.servers) ? cfg.servers : []) {
      const name = String(s?.name || "").trim();
      if (!name) continue;
      items.push({
        kind: "mcp",
        name: clip(name, NAME_MAX),
        description: clip(s?.description || s?.url || s?.cmd || "", DESC_MAX),
        source: "MCP 服务",
        path: String(s?.configPath || ""),
        status: s?.connected === true ? "connected" : s?.connected === false ? "failed" : "unknown",
        enabled: s?.enabled !== false,
      });
    }
  } catch (e) {
    notes.push(`MCP 配置读取失败：${clip(e?.message || e, 80)}`);
  }

  const counts = { skill: 0, plugin: 0, mcp: 0 };
  for (const it of items) counts[it.kind] = (counts[it.kind] || 0) + 1;
  const truncated = items.length > LIST_MAX;
  return { ok: true, counts, items: truncated ? items.slice(0, LIST_MAX) : items, truncated, notes };
}

/** 单条详情：按名字精确匹配（不区分大小写），可限定 kind。 */
export async function describeCapability({ wsRoot = "", name = "", kind = "", deps = {} } = {}) {
  const target = String(name || "").trim().toLowerCase();
  if (!target) return { ok: false, error: "需要 name" };
  const all = await listCapabilities({ wsRoot, deps });
  const pool = kind ? all.items.filter((i) => i.kind === kind) : all.items;
  const hit = pool.find((i) => i.name.toLowerCase() === target)
    || pool.find((i) => i.name.toLowerCase().includes(target));
  if (!hit) return { ok: false, error: `没有找到能力「${name}」${kind ? `（类型 ${kind}）` : ""}`, counts: all.counts };
  return { ok: true, item: hit, counts: all.counts };
}

/** 一行摘要（可放进工具返回或调试日志，不进系统提示）。 */
export function capabilitySummaryLine(counts = {}) {
  return `技能 ${counts.skill || 0} · 插件 ${counts.plugin || 0} · MCP ${counts.mcp || 0}`;
}

/** 给模型看的列表文本：按类型分组，每条一行。 */
export function formatCapabilityList(list) {
  const lines = [];
  const byKind = { skill: [], plugin: [], mcp: [] };
  for (const it of list.items) (byKind[it.kind] || (byKind[it.kind] = [])).push(it);
  for (const kind of ["skill", "plugin", "mcp"]) {
    const arr = byKind[kind] || [];
    if (!arr.length) continue;
    lines.push(`【${TYPE_OF[kind] || kind}】${arr.length} 项`);
    for (const it of arr) {
      const tag = it.enabled === false ? "（未启用）" : "";
      const ver = it.version ? ` v${it.version}` : "";
      const desc = it.description ? ` —— ${it.description}` : "";
      lines.push(`· ${it.name}${ver}${tag}${desc}`);
    }
  }
  if (list.truncated) lines.push(`…（超过 ${LIST_MAX} 项已截断，用 describe 按名字查具体条目）`);
  for (const n of list.notes || []) lines.push(`（${n}）`);
  return lines.join("\n");
}

export const CAPABILITY_INFO_TOOL = {
  type: "function",
  function: {
    name: "capability_info",
    description: [
      "查自己有哪些能力：技能 / 插件 / MCP 服务。",
      "action=list 列出全部（按类型分组，带一句话描述与启用状态）；action=describe 按名字查单个（版本、路径、是否启用）。",
      "纪律：① 不确定自己有没有某个能力时，先 list 或 describe，不要凭空假设；",
      "② 清单里没有不等于不能用——可能只是没加载，别据此断定做不到；",
      "③ 描述被截到 80 字，需要细节用 describe 查那一条。",
    ].join(""),
    parameters: {
      type: "object",
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["list", "describe"] },
        name: { type: "string", description: "describe 时必填：技能/插件/MCP 的名字（支持部分匹配）" },
        kind: { type: "string", enum: ["skill", "plugin", "mcp"], description: "可选：限定类型" },
      },
    },
  },
};

/** 工具执行器：list → 文本清单；describe → 单条详情。 */
export async function executeCapabilityInfo(args = {}, { wsRoot = "", deps = {} } = {}) {
  const action = String(args.action || "").trim();
  if (action === "list") {
    const list = await listCapabilities({ wsRoot, deps });
    return {
      text: `${capabilitySummaryLine(list.counts)}\n${formatCapabilityList(list)}`,
      isError: false,
      details: { counts: list.counts, truncated: list.truncated, notes: list.notes },
    };
  }
  if (action === "describe") {
    const r = await describeCapability({ wsRoot, name: args.name, kind: args.kind, deps });
    if (!r.ok) return { text: r.error, isError: true, details: { counts: r.counts || null } };
    const it = r.item;
    const lines = [
      `【${TYPE_OF[it.kind] || it.kind}】${it.name}`,
      it.version ? `版本：${it.version}` : "",
      it.enabled === false ? "状态：未启用" : "状态：启用",
      it.status ? `连接：${it.status}` : "",
      it.source ? `来源：${it.source}` : "",
      it.path ? `位置：${it.path}` : "",
      it.description ? `说明：${it.description}` : "",
    ].filter(Boolean);
    return { text: lines.join("\n"), isError: false, details: { item: it, counts: r.counts } };
  }
  return { text: "action 只能是 list 或 describe", isError: true };
}
