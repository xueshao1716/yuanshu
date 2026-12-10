// engine/sop/graph.mjs —— 流程图的纯函数层（2026-12-10）
//
// 这一层零 IO、零模型调用、零副作用：给它一张已经过 validateSop 的 SOP，问它问题。
// 之所以独立成一层，是因为"合法转移集合"是整件事的地基：
//   · 执行器每步只把 allowedNext() 的结果交给模型，模型在集合里挑；
//   · 挑错了把集合原样回灌，让它重挑（StaffDeck 实测过：355 事件里 21 次失败有 17 次
//     是模型盲猜非法下一步——所以"先判转移、再判必填"的顺序很关键）。
//
// 所有函数都接收 normalizeSop() 之后的结构；不做防御式重解析，保持纯与快。

import { isDefaultEdge } from "./model.mjs";

/** 按 id 取节点 */
export function nodeById(sop, id) {
  return sop.nodes.find((n) => n.id === id) || null;
}

/** 某节点的所有出边，按 priority 升序（priority 小的先被考虑） */
export function outgoingEdges(sop, id) {
  return sop.edges
    .filter((e) => e.from === id)
    .slice()
    .sort((a, b) => a.priority - b.priority);
}

/**
 * 这一步"允许去哪"——执行器唯一该交给模型的集合。
 * 返回 [{ nextId, when, label, priority, isDefault }]
 */
export function allowedNext(sop, id) {
  return outgoingEdges(sop, id).map((e) => ({
    nextId: e.to,
    when: e.when,
    label: e.label,
    priority: e.priority,
    isDefault: isDefaultEdge(e),
  }));
}

/**
 * 无需模型判断就能推进的情况：只有一条出边，或唯一一条默认出口。
 * 返回 nextId 或 null（null = 必须让模型挑）。
 */
export function defaultNext(sop, id) {
  const outs = outgoingEdges(sop, id);
  if (outs.length === 1) return outs[0].to;
  const defaults = outs.filter(isDefaultEdge);
  return defaults.length === 1 ? defaults[0].to : null;
}

export function isTerminal(sop, id) {
  return sop.endIds.includes(id);
}

/** 校验模型提名的下一步是否合法（这是执行器的硬闸门） */
export function checkTransition(sop, fromId, toId) {
  const allowed = allowedNext(sop, fromId).map((a) => a.nextId);
  if (!fromId || !nodeById(sop, fromId)) return { ok: false, reason: "当前节点不存在", allowed };
  if (!toId) return { ok: false, reason: "没有给出下一步", allowed };
  if (!allowed.includes(toId)) return { ok: false, reason: `不允许从 ${fromId} 直接到 ${toId}`, allowed };
  return { ok: true, allowed };
}

/**
 * 找转人工节点：优先当前节点，否则沿出边 BFS 找最近的 handoff 节点。
 * 多个同距离候选时返回 null（不猜）——猜错会把流程送去错的审批人。
 */
export function findHandoffNode(sop, fromId) {
  const start = nodeById(sop, fromId);
  if (start && isHandoff(start)) return start.id;
  const seen = new Set([fromId]);
  let frontier = [fromId];
  while (frontier.length) {
    const next = [];
    for (const id of frontier) {
      for (const e of outgoingEdges(sop, id)) {
        if (seen.has(e.to)) continue;
        seen.add(e.to);
        const n = nodeById(sop, e.to);
        if (n && isHandoff(n)) next.push(n.id);
        else next.push(e.to);
      }
    }
    const handoffs = next.filter((id) => {
      const n = nodeById(sop, id);
      return n && isHandoff(n);
    });
    if (handoffs.length === 1) return handoffs[0];
    if (handoffs.length > 1) return null;
    frontier = next.filter((id) => {
      const n = nodeById(sop, id);
      return n && !isHandoff(n);
    });
  }
  return null;
}

function isHandoff(node) {
  return node.kind === "handoff" || (node.actions || []).includes("handoff");
}

/**
 * 从起点沿"默认出口"走一遍，返回能自动推进到的节点序列。
 * 用于界面预览/试跑前的静态检查：如果这个序列在中途断了，说明存在需要模型判断的分岔。
 */
export function walkDefaults(sop, limit = 100) {
  const path = [];
  const seen = new Set();
  let cur = sop.startId;
  for (let i = 0; i < limit && cur; i++) {
    if (seen.has(cur)) { path.push({ id: cur, cycle: true }); break; }
    seen.add(cur);
    const node = nodeById(sop, cur);
    if (!node) break;
    path.push({ id: node.id, name: node.name, kind: node.kind, terminal: isTerminal(sop, cur) });
    if (isTerminal(sop, cur)) break;
    cur = defaultNext(sop, cur);
    if (!cur) {
      path.push({ id: null, note: "这里需要模型判断（多条出边且无唯一默认出口）" });
      break;
    }
  }
  return path;
}

/** 人类可读的一行摘要：A → B → (分支) C | D → E */
export function renderPath(sop) {
  return walkDefaults(sop)
    .map((p) => (p.id ? `${p.id}${p.terminal ? "◎" : ""}` : `⟨${p.note}⟩`))
    .join(" → ");
}
