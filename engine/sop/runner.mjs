// engine/sop/runner.mjs —— 通用 SOP 执行器（2026-12-10）
//
// 分工：图（model/graph）负责"下一步哪几个合法"，runner 负责"推进 + 记录 + 校验"，
// 业务负责"每一步具体做什么"（注入 runNode）。runner 自己零 IO、零模型调用——
// 所有副作用（发子任务、写文件、调工具）都只在 runNode 里发生。
//
// 核心循环：
//   取当前节点 → 只把 allowedNext(当前) 交给 runNode → 校验它提名的 nextId
//   → 合法就落状态前进；非法就把"合法集合 + 上次返回摘要"回灌 ctx.lastError 重试一次；
//   仍非法记一次 invalidTransitions，达到上限才失败。
//   为什么不是非法即停：StaffDeck 实测 355 事件里 21 次失败有 17 次是模型盲猜非法
//   nextId——把合法集合回灌给它重挑，大多数能救回来；直接停会把能救的流程判死。
//
// 状态：{ sopId, currentNodeId, steps:[], slots:{}, done:false }。
// 每步结束把 currentNodeId / steps / slots 写回**同一个对象**，二次调用从
// currentNodeId 继续，已完成的步骤不会再执行（runNode 不会被重复调用）。
//
// 不变量：
//   · 终点（endIds）不调用 runNode，到达即结束——终点是"结果"，不是"再干一步"。
//   · ask / handoff 不推进 currentNodeId、不写 steps，原样挂起等外部恢复。
//   · 失败 / 预算耗尽 / 非法超限都返回 ok:false，由调用方决定是否转人工或回滚。
//   · runner 自身不读时钟：要算 handoff 过期时间，调用方传 options.now；
//     过期后怎么走由 resumeHandoff() 决定（未过期回原节点、过期沿默认出口、无出口则 failed）。

import { validateSop } from "./model.mjs";
import { allowedNext, checkTransition, defaultNext, isTerminal, nodeById } from "./graph.mjs";

export const DEFAULT_BUDGET = Object.freeze({ maxNodes: 30, maxInvalidTransitions: 3, handoffTtlMs: 24 * 60 * 60 * 1000 });
export const NODE_STATUSES = Object.freeze(["completed", "ask", "handoff", "failed"]);
const SUMMARY_CHARS = 300;
const DEFAULT_HANDOFF_TTL_MS = DEFAULT_BUDGET.handoffTtlMs;

const toInt = (value, fallback, min) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= min ? Math.floor(n) : fallback;
};

/** 只认正整数；预算传坏值时回落默认，不抛异常（调度层不该因为一个数字崩掉） */
export function readBudget(budget = {}) {
  const b = budget && typeof budget === "object" ? budget : {};
  return {
    maxNodes: toInt(b.maxNodes, DEFAULT_BUDGET.maxNodes, 1),
    maxInvalidTransitions: toInt(b.maxInvalidTransitions, DEFAULT_BUDGET.maxInvalidTransitions, 1),
    // 转人工挂起的默认有效期（24h）；人一直不回时由 handoff-sweep 按它判定过期。
    handoffTtlMs: toInt(b.handoffTtlMs, DEFAULT_HANDOFF_TTL_MS, 1),
  };
}

/** 调用方传进来的时间戳（数字或 ISO 字符串）；没传就是 null（runner 自己不读时钟） */
function resolveNow(value) {
  if (typeof value === "number" && Number.isFinite(value)) return Math.floor(value);
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function summarize(text) {
  const s = typeof text === "string" ? text : String(text ?? "");
  return s.length > SUMMARY_CHARS ? `${s.slice(0, SUMMARY_CHARS)}…` : s;
}

/**
 * 非法提名的回灌话术（就是重试时塞进 ctx.lastError.message、由集成方原样交给模型的那段）。
 * 三件事必须说清：守门答案是什么、合法集合是哪些、上一次它答了什么。
 */
export function formatInvalidTransition({ fromId, toId, allowed = [], previous, attempt = 1 }) {
  const legal = (allowed || [])
    .map((a) => (a && a.when ? `${a.nextId}（条件：${a.when}）` : a && a.nextId))
    .filter(Boolean)
    .join(" / ");
  const prev = typeof previous === "string" ? previous : String(previous?.summary ?? previous?.reply ?? "");
  const lines = [
    `你提名的下一步「${toId || "（空）"}」不是当前节点 ${fromId} 的合法出口。`,
    `合法出口只有这些：${legal || "（无，请按 status=failed 汇报）"}。`,
    prev ? `你上一次的返回摘要：${prev}` : "",
    `请回到当前节点 ${fromId} 的 instruction 重新判断该走哪一条；nextId 必须原样取自上面的合法出口，不要自造节点名、不要跳步。`,
    attempt > 1 ? `（这是第 ${attempt} 次提名，连续非法会消耗重试预算并终止流程。）` : "",
  ];
  return lines.filter(Boolean).join("\n");
}

/** 建一份可续跑的初始状态（不传也能跑，state 只用于跨调用保存） */
export function createSopState(rawSop, overrides = {}) {
  const { sop } = validateSop(rawSop);
  return {
    sopId: sop.sopId,
    currentNodeId: sop.startId,
    steps: [],
    slots: {},
    done: false,
    ...overrides,
  };
}

/**
 * 执行一张 SOP。
 *
 * @param {object} rawSop normalizeSop/validateSop 能吃的数据
 * @param {{
 *   runNode: (node: object, ctx: {
 *     node: object, slots: object, allowed: Array, stepIndex: number,
 *     attempt: number, lastError: null | { reason, allowed, allowedIds, previous, message, attempt },
 *     reply: string
 *   }) => Promise<{ status: 'completed'|'ask'|'handoff'|'failed', reply?: string, slots?: object, nextId?: string,
 *     error?: string, contextChars?: number }>,
 *   state?: object, budget?: { maxNodes?: number, maxInvalidTransitions?: number, handoffTtlMs?: number },
 *   now?: number|string, onEvent?: (type: string, payload: object) => void,
 * }} options
 * @returns {Promise<object>} 见下方 status 说明；state 字段与传入的 state 是同一个对象。
 *   status='handoff' 时额外返回 { resume: { sopId, currentNodeId, slots, steps, defaultNextId, expiresAt }, expiresAt }，
 *   resume 可原样存档，之后交给 resumeHandoff() 决定"恢复原节点"还是"过期后沿默认出口继续"。
 */
export async function runSop(rawSop, options = {}) {
  const { runNode, onEvent } = options;
  if (typeof runNode !== "function") throw new Error("runSop 需要注入 runNode(node, ctx)");

  const checked = validateSop(rawSop);
  if (!checked.ok) throw new Error(`SOP 不可执行：${checked.errors.join("；")}`);
  const sop = checked.sop;
  const { maxNodes, maxInvalidTransitions, handoffTtlMs } = readBudget(options.budget);
  const nowMs = resolveNow(options.now);

  const st = options.state && typeof options.state === "object" ? options.state : {};
  if (st.sopId && st.sopId !== sop.sopId)
    throw new Error(`续跑状态的 sopId（${st.sopId}）与当前流程（${sop.sopId}）不一致`);
  st.sopId = sop.sopId;
  if (!Array.isArray(st.steps)) st.steps = [];
  if (!st.slots || typeof st.slots !== "object" || Array.isArray(st.slots)) st.slots = {};

  let current = nodeById(sop, st.currentNodeId) ? st.currentNodeId : sop.startId;
  st.currentNodeId = current;
  st.done = false;
  let nodesRun = 0;
  let invalidTransitions = 0;

  const emit = (type, payload = {}) => { onEvent?.(type, payload); };
  const base = () => ({
    sopId: sop.sopId,
    currentNodeId: current,
    steps: st.steps,
    slots: st.slots,
    nodesRun,
    invalidTransitions,
    state: st,
  });

  emit("sop_start", { sopId: sop.sopId, currentNodeId: current, allowed: allowedNext(sop, current) });

  while (true) {
    // 终点的意义是"结束"，不再叫 runNode：否则终点节点没有出边，永远算非法。
    if (isTerminal(sop, current)) {
      st.done = true;
      emit("sop_completed", { nodeId: current, nodesRun, steps: st.steps.length });
      return { ...base(), ok: true, status: "completed", endId: current, done: true };
    }

    if (nodesRun >= maxNodes) {
      const error = `节点预算耗尽（maxNodes=${maxNodes}），停在 ${current}`;
      emit("sop_budget", { nodeId: current, maxNodes });
      return { ...base(), ok: false, status: "budget", nodeId: current, error, done: false };
    }

    const node = nodeById(sop, current);
    if (!node) {
      const error = `当前节点不存在：${current}`;
      emit("sop_failed", { nodeId: current, error });
      return { ...base(), ok: false, status: "failed", nodeId: current, error, done: false };
    }

    const allowed = allowedNext(sop, current);
    const stepIndex = st.steps.length;
    emit("node_start", { nodeId: current, stepIndex, allowed });

    let lastError = null;
    let attempt = 0;
    let outcome = null;

    while (!outcome) {
      attempt += 1;
      const ctx = {
        node, slots: st.slots, allowed, stepIndex, attempt, lastError,
        // 人工回填的回复（resumeHandoff 恢复时写进 state.handoffReply）：节点据此继续，不必重问。
        reply: typeof st.handoffReply === 'string' ? st.handoffReply : '',
      };
      const raw = await runNode(node, ctx);
      const res = raw && typeof raw === "object" ? raw : { status: "failed", reply: String(raw ?? "") };
      if (res.slots && typeof res.slots === "object" && !Array.isArray(res.slots))
        Object.assign(st.slots, res.slots);

      const status = String(res.status || "");
      if (!NODE_STATUSES.includes(status)) {
        outcome = { kind: "failed", res, error: `节点 ${current} 返回了未知状态「${status}」` };
        break;
      }
      if (status !== "completed") { outcome = { kind: status, res }; break; }

      // completed 必须给出合法 nextId；没给才用图算出来的唯一默认出口（这不是模型提名，不必校验）。
      const given = res.nextId == null ? "" : String(res.nextId).trim();
      const target = given || defaultNext(sop, current) || "";
      const check = target
        ? checkTransition(sop, current, target)
        : { ok: false, reason: `节点 ${current} 没有默认出口，必须显式给出 nextId` };
      if (check.ok) { outcome = { kind: "completed", res, target, attempts: attempt }; break; }

      const previous = {
        status,
        nextId: given,
        summary: summarize(res.reply),
      };
      lastError = {
        reason: check.reason,
        allowed,
        allowedIds: allowed.map((a) => a.nextId),
        previous,
        attempt,
        message: formatInvalidTransition({ fromId: current, toId: given, allowed, previous, attempt }),
      };
      emit("invalid_transition", {
        nodeId: current, toId: given, reason: check.reason, attempt, allowedIds: lastError.allowedIds,
      });

      // 第一次非法免费重试（回灌合法集合）；之后每次仍非法才记一笔，记满上限才失败。
      if (attempt > 1) {
        invalidTransitions += 1;
        if (invalidTransitions >= maxInvalidTransitions) {
          const error = `非法转移达到上限（${maxInvalidTransitions} 次），停在 ${current}`;
          emit("sop_failed", { nodeId: current, error, lastError });
          return { ...base(), ok: false, status: "failed", nodeId: current, error, lastError, done: false };
        }
      }
    }

    if (outcome.kind === "completed") {
      const reportedChars = outcome.res.contextChars;
      st.steps.push({
        stepIndex,
        nodeId: current,
        status: "completed",
        nextId: outcome.target,
        attempts: outcome.attempts,
        summary: summarize(outcome.res.reply),
        // 实际塞进模型提示的上下文字符数（由 runNode 上报）；没有上报就不写，别拿 0 冒充。
        ...(typeof reportedChars === "number" && Number.isFinite(reportedChars)
          ? { contextChars: Math.max(0, Math.floor(reportedChars)) }
          : {}),
      });
      st.currentNodeId = outcome.target;
      emit("node_completed", {
        nodeId: current, nextId: outcome.target, stepIndex, attempts: outcome.attempts, currentNodeId: outcome.target,
      });
      nodesRun += 1;
      current = outcome.target;
      continue;
    }

    if (outcome.kind === "ask" || outcome.kind === "handoff") {
      // 挂起：不推进、不写 steps，原样把 runNode 的返回交回调用方。
      emit("node_suspended", { nodeId: current, status: outcome.kind });
      const suspended = {
        ...base(), ok: true, status: outcome.kind, nodeId: current,
        reply: outcome.res.reply, nextId: outcome.res.nextId ?? null,
        result: outcome.res, lastError, done: false,
      };
      if (outcome.kind === "handoff") {
        // 转人工必须留一份可存档的 resume 载荷：人回了 → 从原节点继续；
        // 人一直不回 → 过期后沿当前节点的默认出口继续（没有默认出口就 failed，见 resumeHandoff）。
        const expiresAt = nowMs == null ? null : new Date(nowMs + handoffTtlMs).toISOString();
        suspended.expiresAt = expiresAt;
        suspended.resume = {
          sopId: sop.sopId,
          currentNodeId: current,
          slots: { ...st.slots },
          steps: st.steps.slice(),
          defaultNextId: defaultNext(sop, current),
          expiresAt,
        };
        emit("handoff_suspended", { nodeId: current, expiresAt, defaultNextId: suspended.resume.defaultNextId });
      }
      return suspended;
    }

    const error = String(outcome.error || outcome.res?.reply || "节点执行失败");
    emit("node_failed", { nodeId: current, error });
    return {
      ...base(), ok: false, status: "failed", nodeId: current,
      reply: outcome.res?.reply, error, lastError, done: false,
    };
  }
}

/**
 * 恢复一次转人工挂起。三态清晰，不猜：
 *   · 未过期  → status='resumed'：state.currentNodeId 还是原节点，人工回复写进 state.handoffReply，
 *               调用方拿 state 再跑 runSop 就只补这一节点（ctx.reply 里能读到回复）。
 *   · 已过期且有默认出口 → status='fallback'：state.currentNodeId 直接落到默认出口，沿它继续。
 *   · 已过期且没有默认出口 → ok:false / status='failed'，error 里写清节点和原因。
 * expiresAt 缺失/坏掉时按"未过期"处理（不因坏数据误杀流程）。
 *
 * @param {object} resume runSop(...).resume 原样（或其存档副本）
 * @param {{ reply?: string, now?: number|string, expiredAction?: 'fallback'|'failed' }} [options]
 *   now 由调用方给（runner 不读时钟）；expiredAction 默认 'fallback'（沿默认出口继续），
 *   传 'failed' 则过期即失败——用于"宁可停下也不要自动走"的严谨流程。
 */
export function resumeHandoff(resume, { reply = "", now, expiredAction = "fallback" } = {}) {
  const rec = resume && typeof resume === "object" ? resume : {};
  const nowMs = resolveNow(now);
  const expiresMs = Date.parse(String(rec.expiresAt ?? ""));
  const expired = nowMs != null && Number.isFinite(expiresMs) ? nowMs >= expiresMs : false;
  const state = {
    sopId: rec.sopId,
    currentNodeId: rec.currentNodeId,
    steps: Array.isArray(rec.steps) ? rec.steps.slice() : [],
    slots: rec.slots && typeof rec.slots === "object" && !Array.isArray(rec.slots) ? { ...rec.slots } : {},
    handoffReply: String(reply ?? ""),
    resumedFromHandoff: true,
  };
  if (!expired) {
    return { ok: true, status: "resumed", expired: false, from: state.currentNodeId, state, reply: state.handoffReply };
  }
  const action = String(expiredAction || "fallback").toLowerCase();
  if (action === "fail" || action === "failed") {
    return {
      ok: false, status: "failed", expired: true, from: rec.currentNodeId, state,
      error: `转人工已超时（expiresAt=${rec.expiresAt || "未设置"}），按 expiredAction=failed 不自动继续，停在节点 ${rec.currentNodeId || "（未知）"}`,
    };
  }
  const to = rec.defaultNextId == null ? "" : String(rec.defaultNextId).trim();
  if (to) {
    state.currentNodeId = to;
    return {
      ok: true, status: "fallback", expired: true, from: rec.currentNodeId,
      fallbackTo: to, state, reply: state.handoffReply,
    };
  }
  return {
    ok: false, status: "failed", expired: true, from: rec.currentNodeId, state,
    error: `转人工已超时（expiresAt=${rec.expiresAt || "未设置"}）且节点 ${rec.currentNodeId || "（未知）"} 没有默认出口，流程无法自动继续`,
  };
}
