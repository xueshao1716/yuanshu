// engine/mcp-protocol.mjs —— MCP 协议版本与协商（2026-12-13）
//
// 背景：MCP 在 2026-07-28 引入**无状态修订**（去掉 initialize 握手，改用 server/discover）。
// 元枢原来的客户端只会说 2025-03-26 / 2024-11-05 的老握手，遇到只认新协议的 server 会连不上；
// 反过来，老 server（尤其 Python mcp < 1.9.4）收到不认识的方法会**直接不回应**，不能冒然先试新协议。
//
// 所以照 pi 1.10 的做法（docs/mcp.md 的 Protocol versions）：
//   ① 默认先按老握手 initialize，老 server 照常工作；
//   ② 只有 initialize 被明确拒绝，才用 server/discover 试无状态修订；
//   ③ 显式配置 protocol:"2026-07-28" 时直接走无状态（给"同时支持两版"的 server 用）。
//
// 本模块只放纯函数与常量，连接层自己负责 IO —— 这样协商策略能被单测覆盖。

export const PROTOCOL_STATELESS = "2026-07-28";
/** 老握手的版本候选，从新到旧。 */
export const LEGACY_VERSIONS = Object.freeze(["2025-06-18", "2025-03-26"]);
export const CLIENT_INFO = Object.freeze({ name: "yuanshu", version: "2.244.5" });

/**
 * 生成协商计划：按顺序尝试，第一个成功即停。
 * @param {{ protocol?: string }} opts
 * @returns {Array<{ kind: 'initialize'|'discover', version?: string }>}
 */
export function negotiationPlan({ protocol = "auto" } = {}) {
  const p = String(protocol || "auto").trim();
  if (p === PROTOCOL_STATELESS) return [{ kind: "discover", version: PROTOCOL_STATELESS }];
  // auto 或指定老版本：先老握手（老 server 只认这个），失败再由调用方 tryDiscover
  if (p && p !== "auto") return [{ kind: "initialize", version: p }, { kind: "discover", version: PROTOCOL_STATELESS }];
  return [...LEGACY_VERSIONS.map((version) => ({ kind: "initialize", version })), { kind: "discover", version: PROTOCOL_STATELESS }];
}

/** initialize 参数 */
export function initializeParams(version) {
  return { protocolVersion: version, capabilities: { tools: {}, roots: { listChanged: false } }, clientInfo: { ...CLIENT_INFO } };
}

/** server/discover 参数（无状态修订没有握手） */
export function discoverParams() {
  return { protocolVersion: PROTOCOL_STATELESS, clientInfo: { ...CLIENT_INFO } };
}

/**
 * 老 server 收到不认识的方法可能**不回应**（Python mcp < 1.9.4 就是这样）。
 * 判定"该换下一种方式"：明确的方法未找到 / 协议版本错误 / 超时 / 显式拒绝。
 */
export function shouldFallback(err) {
  const msg = String(err?.message || err || "").toLowerCase();
  if (!msg) return false;
  return /method not found|-32601|protocol|unsupported|版本|not supported|超时|timeout|unknown method/.test(msg);
}

/**
 * server → client 的请求要回什么。不回会让 server 挂住等应答。
 * @param {{ method?: string, roots?: string[] }} req
 * @returns {{ handled: boolean, result?: any, error?: { code: number, message: string } }}
 */
export function answerServerRequest({ method, roots = [] } = {}) {
  const m = String(method || "");
  if (m === "roots/list") {
    return {
      handled: true,
      result: {
        roots: (roots.length ? roots : ["."]).map((p) => ({ uri: `file:///${String(p).replace(/\\/g, "/").replace(/^\/+/, "")}`, name: String(p).split(/[\\/]/).filter(Boolean).pop() || "workspace" })),
      },
    };
  }
  if (m === "ping") return { handled: true, result: {} };
  // elicitation / sampling 元枢不支持：明确回错误码，让 server 走自己的降级分支，而不是无限等待
  return { handled: false, error: { code: -32601, message: `yuanshu 不支持 ${m || "未知请求"}` } };
}

/** 工具列表变化通知：判断是否需要重新拉 tools/list */
export function isToolsListChanged(notification = {}) {
  return String(notification?.method || "") === "notifications/tools/list_changed";
}

/** 统一工具条目形状（stdio 与 http 两条连接共用，避免两边各写一遍） */
export function normalizeTool(t, serverName) {
  return {
    name: t?.name,
    description: t?.description || "",
    inputSchema: t?.inputSchema || { type: "object", properties: {} },
    readOnly: t?.annotations?.readOnlyHint === true,
    serverName,
  };
}

export function normalizeToolList(result, serverName) {
  return (result?.tools || []).filter((t) => t && t.name).map((t) => normalizeTool(t, serverName));
}
