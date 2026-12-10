// engine/sop/model.mjs —— 流程定义（SOP）的数据模型与校验（2026-12-10）
//
// 设计来源：读了 OpenBMB/StaffDeck（Apache-2.0）的 SOP 实现后**独立重写**（Python → Node，
// 命名与结构均自拟，未搬运源码）。它最值得学的一点是"字段极少"：node 7 个、edge 5 个
// 就能跑完业务，不必上 BPMN。
//
// 与它相同的核心取舍：
//   · condition 是**给人看的中文**，不是表达式引擎。求值交给模型，代码只认 ""/default/else
//     （作为"唯一默认出口"），其余情况把候选边连同条件文本一起交给模型挑。
//   · node 的 kind 只是标签，真正驱动行为的是 instruction + expects + actions。
//   · 起点/终点是图字段（startId / endIds），不是节点类型。
//
// 与它不同的地方：这里不做租户、权限、多渠道；只做"一张图 + 校验 + 纯函数"。

export const NODE_KINDS = Object.freeze(["collect", "decide", "act", "knowledge", "reply", "handoff", "sub"]);
export const ACTIONS = Object.freeze(["continue", "ask", "call_tool", "reply", "handoff", "submit"]);
export const DEFAULT_EDGE_WORDS = Object.freeze(["", "default", "else", "默认", "其他", "其它"]);

const isStr = (v) => typeof v === "string";
const trim = (v) => (isStr(v) ? v.trim() : "");

/**
 * 规范化：去空白、补默认值、把缺 id 的节点按顺序编号。
 * 只做"能确定的事"，不猜业务含义（猜错了比报错更糟）。
 */
export function normalizeSop(raw = {}) {
  const nodes = Array.isArray(raw.nodes) ? raw.nodes.map((n, i) => ({
    id: trim(n?.id) || `n${i + 1}`,
    kind: NODE_KINDS.includes(n?.kind) ? n.kind : "collect",
    name: trim(n?.name) || `步骤 ${i + 1}`,
    instruction: isStr(n?.instruction) ? n.instruction.trim() : "",
    expects: Array.isArray(n?.expects) ? n.expects.map(trim).filter(Boolean) : [],
    actions: Array.isArray(n?.actions) ? n.actions.map(trim).filter((a) => ACTIONS.includes(a)) : [],
    assignee: trim(n?.assignee) || "",
    subSopId: trim(n?.subSopId) || "",
  })) : [];
  const edges = Array.isArray(raw.edges) ? raw.edges.map((e) => ({
    from: trim(e?.from),
    to: trim(e?.to),
    when: isStr(e?.when) ? e.when.trim() : "",
    priority: Number.isFinite(Number(e?.priority)) ? Number(e.priority) : 0,
    label: trim(e?.label),
  })) : [];
  return {
    sopId: trim(raw.sopId) || "sop-unnamed",
    name: trim(raw.name) || "未命名流程",
    version: trim(raw.version) || "1.0.0",
    intent: Array.isArray(raw.intent) ? raw.intent.map(trim).filter(Boolean) : [],
    goal: trim(raw.goal),
    startId: trim(raw.startId) || nodes[0]?.id || "",
    endIds: Array.isArray(raw.endIds) ? raw.endIds.map(trim).filter(Boolean) : [],
    nodes,
    edges,
    rules: Array.isArray(raw.rules) ? raw.rules.map(trim).filter(Boolean) : [],
    interruption: raw.interruption && typeof raw.interruption === "object" ? { ...raw.interruption } : {},
  };
}

/** 默认出口：when 为空/default/else 的边 */
export function isDefaultEdge(edge) {
  const w = trim(edge?.when).toLowerCase();
  return DEFAULT_EDGE_WORDS.includes(w);
}

/**
 * 校验：结构 → 引用 → 可达 → 环。
 * 返回 { ok, errors[], warnings[] }，errors 非空即不可执行；warnings 只提示不拦。
 */
export function validateSop(raw) {
  const sop = normalizeSop(raw);
  const errors = [];
  const warnings = [];

  if (!sop.nodes.length) errors.push("流程没有任何节点");
  const ids = new Set();
  for (const n of sop.nodes) {
    if (ids.has(n.id)) errors.push(`节点 id 重复：${n.id}`);
    ids.add(n.id);
    if (!n.instruction) warnings.push(`节点 ${n.id} 没有 instruction（执行时模型将无依据）`);
    if (n.kind === "sub" && !trim(n.subSopId)) errors.push(`子流程节点 ${n.id} 缺少 subSopId`);
  }

  if (!sop.startId) errors.push("缺少 startId");
  else if (!ids.has(sop.startId)) errors.push(`startId 指向不存在的节点：${sop.startId}`);
  if (!sop.endIds.length) errors.push("缺少 endIds（至少一个终点）");
  for (const e of sop.endIds) if (!ids.has(e)) errors.push(`endIds 指向不存在的节点：${e}`);

  for (const e of sop.edges) {
    if (!ids.has(e.from)) errors.push(`边的起点不存在：${e.from} → ${e.to}`);
    if (!ids.has(e.to)) errors.push(`边的终点不存在：${e.from} → ${e.to}`);
  }

  // 每个非终点节点都要有出口，否则流程会卡死
  for (const n of sop.nodes) {
    if (sop.endIds.includes(n.id)) continue;
    const out = sop.edges.filter((e) => e.from === n.id);
    if (!out.length) errors.push(`节点 ${n.id} 不是终点但没有出边（流程会卡死）`);
    else if (out.length > 1 && !out.some(isDefaultEdge)) {
      warnings.push(`节点 ${n.id} 有 ${out.length} 条出边但没有默认出口，执行时完全依赖模型选边`);
    }
  }

  // 可达性：从起点能否到每个终点、每个节点是否可达
  if (ids.has(sop.startId)) {
    const seen = new Set();
    const stack = [sop.startId];
    while (stack.length) {
      const cur = stack.pop();
      if (seen.has(cur)) continue;
      seen.add(cur);
      for (const e of sop.edges) if (e.from === cur) stack.push(e.to);
    }
    for (const t of sop.endIds) if (!seen.has(t)) errors.push(`终点不可达：${t}`);
    for (const n of sop.nodes) if (!seen.has(n.id)) warnings.push(`节点不可达（永远走不到）：${n.id}`);
  }

  // 环：只在"非默认出口"之外还成环时提示——回退是合法用法，但环内必须有办法出去
  const cyclic = findCycle(sop);
  if (cyclic) warnings.push(`存在环：${cyclic.join(" → ")}（回退是允许的，但要确认能走出去）`);

  return { ok: errors.length === 0, errors, warnings, sop };
}

/** 找一条环（存在则返回节点序列，否则 null） */
export function findCycle(sop) {
  const idSet = new Set(sop.nodes.map((n) => n.id));
  const color = new Map(); // 0 未访问 1 在栈上 2 完成
  const stackPath = [];
  let found = null;
  const adj = new Map();
  for (const n of sop.nodes) adj.set(n.id, []);
  for (const e of sop.edges) if (idSet.has(e.from) && idSet.has(e.to)) adj.get(e.from).push(e.to);

  const dfs = (id) => {
    if (found) return;
    color.set(id, 1);
    stackPath.push(id);
    for (const next of adj.get(id) || []) {
      const c = color.get(next) || 0;
      if (c === 0) dfs(next);
      else if (c === 1) { found = [...stackPath.slice(stackPath.indexOf(next)), next]; return; }
      if (found) return;
    }
    stackPath.pop();
    color.set(id, 2);
  };
  for (const n of sop.nodes) if (!color.get(n.id) && !found) dfs(n.id);
  return found;
}

/** 摘要：给界面/日志用的人话 */
export function describeSop(sop) {
  const kinds = {};
  for (const n of sop.nodes) kinds[n.kind] = (kinds[n.kind] || 0) + 1;
  return {
    sopId: sop.sopId,
    name: sop.name,
    version: sop.version,
    nodes: sop.nodes.length,
    edges: sop.edges.length,
    start: sop.startId,
    ends: sop.endIds,
    kinds,
  };
}
