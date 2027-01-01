// engine/unified-chat.mjs —— 统一对话通道（2026-08-20 从 server.mjs 拆出）
// unifiedChat/handleUnifiedChat：对话 + 工具循环 + 思考 + 媒体 + 压缩 + 重试 + 任务进度
// 依赖注入：initUnifiedChat({ executeUnifiedTool, findKeyByEntry, readJsonFile, getModelList, getDefaultModel, authPath, modelsPath, cwd })
import { boldMode, BOLD_PROMPT } from "./full-authority.mjs";
import { modelEndpoint } from './model/endpoints.mjs';
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { json, readBody } from "./http-utils.mjs";
import { isLiveText, isTextCapableModel, markModelBlocked, isAuthErrorStatus, isChannelLevelError, pickFallbackDefault, pickFallbackExcluding, pickBudgetDowngrade, routeProCandidate, routeForAuto, isAutoModel } from "./model/router.mjs";
import { classifyAnomaly, recordReply, lastAssistantReply } from "./output-guard.mjs";
import { settleTurnMemory } from "./memory/autostore.mjs";
import { clampOutputTokens, escalateOutputTokens, maxTokensFieldOf, declaredContextWindow, OUTPUT_TOKEN_FALLBACK } from "./output-budget.mjs";
import { budgetWithinWindow, estimateHistoryTokens } from "./context-headroom.mjs";
import { continuationLimits, truncationRecoveryPrompt, toolTurnLimitResult, providerRoundTokens } from "./task-continuation.mjs";
import { shrinkToolResult, NEEDS_PRO_RE, scavengeToolCalls, projectToolResult } from "./reasonix-tools.mjs";
import { normalizeToolArgs } from "./tool-args.mjs";
import { extractMessages, extractText, attachmentLines } from "./session/utils.mjs";
import { createSseWriter } from "./sse.mjs";
import { slimToolDefs } from "./tool-payload.mjs";
import { httpJsonFetch, httpRawFetch, httpHedgedFetch, sessionAffinityHeaders, describeHttpError } from "./http.mjs";
import { logModelFailure } from "./model/diagnostics.mjs";
import { PRODUCT_VERSION } from "./version.mjs";
import { buildCreativeIntentPrompt } from "./creative-intent.mjs";
// 2026-11-10 P1：收轮异步队列的模式开关（YUANSHU_CLOSEOUT）沿用项目统一的环境变量入口（新旧名都认）。
import { env } from "./env.mjs";
// 收尾观测：写盘次数/空写跳过次数从原子写层取（内容没变的那次不落盘）。
import { jsonWriteStats } from "./atomic-io.mjs";
import { createGateway } from "./gateway.mjs";
import { loadPromptPlugins } from "./prompt-plugins.mjs";
import { CodeRuntime } from "../code-mode/code-runtime.mjs";
import { createCodeMode } from "../code-mode/code-mode.mjs";
import { directMediaMode } from "./media/mode.mjs";
import { imageModelRequests } from "./media/banana.mjs";
import { requestsMultipleModels, claimsImageWork, imageCallReceipt, imageTurnReport, mediaWithReport } from "./media/image-turn.mjs";
import { detectMediaIntents, extractMediaPrompt, generateMediaAsync, mediaAwarePrompt, explainMediaError, assistantContentWithMedia, isPureImageRequest } from "./media/api.mjs";
import { explicitToolMedia, mediaDeliveryKey, mediaDedupeKey, gateIncomingMedia, imageUnlocalizedNote, deliveredImagesFromText } from "./media/embed.mjs";
import { localizeMarkdownImagesCached } from "./media/markdown-images.mjs";
import { readOpenAIChatStream } from "./openai-stream.mjs";
import { buildMessagesRequest, messagesEndpoint, messagesHeaders } from "./anthropic-messages.mjs";
import { readMessagesStream } from "./anthropic-stream.mjs";
import { saveArtifact } from "./workspace-api.mjs";
import { directChat, maybeCompactHistory, needsMidLoopCompact } from "./model/client.mjs";
import { bindTodoSession, formatTodoPrompt } from "./yuanshu-todo.mjs";
import { readEntriesFromFile } from "./session/files.mjs";
import { loadProjectRules, loadMemory, shouldInjectFullMemory, setLastUserQuery, loadSkillIndex, loadExperienceIndex } from "./context-loader.mjs";
import { compactKeepArchive } from "./yuanshu-compact.mjs";
import { prependAssembledSystem } from "./yuanshu-prompt.mjs";
import { assembleYuanshuSystem, registerPromptSection, promptTimeText, promptPersonaText } from "./yuanshu-seams.mjs";
import { toolAvailabilityPrompt } from './tool-availability.mjs';
// 2026-11-07：后台子代理跑完的回执（父会话下一轮能看到【系统】子代理 … 已完成）
import { deliverSubagentReceipts } from './subagent-receipts.mjs';
import { bindWorkmemSession, formatPlanPrompt } from "./yuanshu-workmem.mjs";
import { persistYuanshuUser, persistYuanshuAssistant, persistYuanshuAssistantLocalized, localizeAssistantMarkdown, persistYuanshuToolTrace, resumePersistenceState, abortedAssistantText } from "./yuanshu-session.mjs";
import { beginYuanshuEmotion, endYuanshuEmotion, lastTalkAt } from "./yuanshu-emotion.mjs";
// 2026-11-09 事件驱动情绪 + 关系层：工具成败是事件、一轮结束是关系增量，都是旁路信号
// 2026-11-10 P1-3：工具事件的潮汐先攒内存，收尾队列里一次 flush（不再每个工具同步写一次盘）。
import { applyEvent, flushTideBuffer } from "./emotion.mjs";
import { recordInteraction, judgeTurnKind } from "./relationship.mjs";
import { recordSkillCandidate } from "./learning/skill-candidates.mjs";
// 2026-11-09 GRN 基因网络：轮末按"关系 + 工具失败 + 距上次对话"推进一次；不做定时器。
import { advanceTurn as advanceGenomeTurn } from "./genome.mjs";
// 2026-11-09 GRN 最后一层：5 维成长跟着同一次收轮推进；满级只生成换代提案，等人批准。
import { advance as advanceGrowthTurn } from "./genome-growth.mjs";
// 2026-11-09 反模式台账：轮末把本轮工具事件过一遍三类机械检测，命中只落 jsonl（不改回复、不拦动作）。
import { detectViolations, recordViolation } from "./anti-patterns.mjs";
// 2026-11-10 正向账本：收轮把客观信号（交付门 GREEN / 失败后重试成功 / 用户原话）记一条。
// 旁路信号：任何异常都吞掉，绝不影响收轮；每轮硬上限 1 条由账本 recordFromTurn 把门。
import { recordFromTurn, retryFromToolEvents } from "./praise-ledger.mjs";
// 交付门里"什么算改动"的同一份定义：本轮写类工具碰过的路径才当客观证据。
import { CHANGE_TOOLS } from "./delivery-gate.mjs";
import { readActivityRhythm } from "./activity-rhythm.mjs";
import { chatContext } from "./proactive-journal.mjs";
import { followupPromptText } from "./followups.mjs";
import { dayDigestNote } from "./day-digest.mjs";
import { stripWechatPreamble, wechatRulesNote } from "./wechat/rules.mjs";

// 旧微信消息正文里存着整份规矩：读历史时剥掉，只留对方的话（会话文件不改）
function stripStoredWechatRules(m) {
  if (m?.role !== "user") return m;
  if (typeof m.content === "string") return { ...m, content: stripWechatPreamble(m.content) };
  if (!Array.isArray(m.content)) return m;
  return { ...m, content: m.content.map((p) => (p?.type === "text" ? { ...p, text: stripWechatPreamble(p.text) } : p)) };
}
import { goalPrompt } from "./goals.mjs";
import { effectiveSandboxMode } from "./sandbox-session.mjs";
import { resolveAuth } from "./dsh-keys.mjs";
import { runYuanshuToolRound, attachYuanshuCodeTool, toolCallLoopKey } from "./yuanshu-loop.mjs";
import { expandToolImages, modelSupportsVision, makeImageReader } from "./tool-vision.mjs";
import { createTaskStageExecution } from "./task-stage-execution.mjs";
import { taskStageToolDefs } from "./task-stage-plan.mjs";
import { withTeamToolContext } from "./team-tool-context.mjs";
import { readRegions, maxToolTurns, planBatchFactor, filterToolsByTier, PROTOCOL_KEEP_TOOLS } from "./brain-regions.mjs";
import { recordUse, applyToolHeat, rankSkills } from "./usage-heat.mjs";
import { composeTools, unlockedFor } from "./tool-unlock.mjs";
// 2026-11-14：每轮工具表快照（诊断盲区：这一轮到底下发了哪些工具）+ 工具硬失败落失败台账。
import { recordToolSurface, recordToolFailure, TOOL_FAILURE_TURN_CAP } from "./tool-surface-log.mjs";

// 2026-10-31：工具执行器（尤其 cultivation）从 team-tool-context 取母体身份；
// 统一引擎原先没设置这个上下文，培养工具因此永远"没身份"，她只能理解成不可用。
// 2026-11-01：脑区旋钮——分析=回合上限，规划=批次大小，工具=工具档
let _brainCache = { at: 0, weights: null };
const brainNow = () => {
  const t = Date.now();
  if (_brainCache.weights && t - _brainCache.at < 2000) return _brainCache.weights;
  const r = readRegions(_cwd || ".");
  _brainCache = { at: t, weights: r.weights };
  return r.weights;
};

const withToolIdentity = (executionContext, work) => withTeamToolContext({
  executionIdentity: executionContext?.executionIdentity,
  sessionId: executionContext?.sessionId,
  runId: executionContext?.runId,
}, work);

import { restorePendingToolPlan } from "./resume-tool-plan.mjs";
import { canonicalStepKey, hashArgs } from "./run-effects.mjs";
import { compatibleRoutes, requestRound } from "./model/round-retry.mjs";
import { toolSandboxNeed } from "./yuanshu-sandbox.mjs";
import {
  EMPTY_TURN_ERROR,
  TRUNCATED_TOOL_ERROR,
  isEmptyAssistantTurn,
  emptyTurnDecision,
  inspectToolCalls,
} from "./yuanshu-stability.mjs";
export { toolCallLoopKey };

let _executeUnifiedTool = null, _findKeyByEntry = null, _readJsonFile = null, _getModelList = () => [], _getDefaultModel = () => null, _authPath = "", _modelsPath = "", _cwd = "", _sessionDir = "", _piPackage = "", _unifiedTools = [], _getAgentDir = null, _createSandboxAsk = null, _THINK_TOOL = null;
// 2026-11-07：后台子代理回执要从工作区的留言板里取（记忆/运行时/agent消息.json）
let _wsRoot = "";
export function initUnifiedChat({ executeUnifiedTool = null, findKeyByEntry = null, readJsonFile = null, getModelList = null, getDefaultModel = null, authPath = "", modelsPath = "", cwd = "", sessionDir = "", piPackage = "", UNIFIED_TOOLS = [], getAgentDir = null, createSandboxAsk = null, THINK_TOOL = null, wsRoot = "" } = {}) {
  _executeUnifiedTool = executeUnifiedTool; _findKeyByEntry = findKeyByEntry; _readJsonFile = readJsonFile;
  if (getModelList) _getModelList = getModelList; if (getDefaultModel) _getDefaultModel = getDefaultModel;
  _authPath = authPath; _modelsPath = modelsPath; _cwd = cwd; _sessionDir = sessionDir; _piPackage = piPackage; _unifiedTools = UNIFIED_TOOLS;
  if (getAgentDir) _getAgentDir = getAgentDir;
  // 无条件赋值：init 的语义是"整套替换"，别让上一次 init 的工作区残留下来
  _wsRoot = String(wsRoot || "");
  _createSandboxAsk = createSandboxAsk;
  if (THINK_TOOL) _THINK_TOOL = THINK_TOOL;
}

// ══ prompt cache 复用（省钱，2026-11-13）══════════════════════════════════════
// pi 1.5 的做法：给支持缓存的 provider 发一个稳定的 prompt_cache_key，服务端按前缀复用，
// 系统提示 + 工具定义（约 2.2 万 token 固定开销）不再每轮全价重算。
// 元枢原来一个缓存键都不发，每轮从零算——这是账单里最贵的那部分。
//
// 开关：<工作区>/记忆/运行时/缓存.json  { "mode": "auto" | "enabled" | "disabled" }
//   auto     —— 只给明确声明支持缓存的通道发（默认；未知网关不乱发，避免 400）
//   enabled  —— 除 Anthropic 原生 Messages 外全发
//   disabled —— 全不发
// 键 = sessionId + 模型 + 系统提示哈希 的 sha256 前 32 位：同会话同提示稳定命中，提示一改就换键。
const PROMPT_CACHE_REL = path.join("记忆", "运行时", "缓存.json");

export function promptCacheMode(wsRoot = _cwd) {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(String(wsRoot || "."), PROMPT_CACHE_REL), "utf8"));
    const mode = String(raw?.mode || "").trim().toLowerCase();
    return mode === "enabled" || mode === "disabled" ? mode : "auto";
  } catch { return "auto"; }
}

// 只取**开头连续的** system/developer 块：那才是常驻系统提示。
// 中途插话（【伙伴中途插话】）也是 role:system，但它落在历史尾部；跟着它换键等于每句话都换缓存。
export function leadingSystemPrompt(messages = []) {
  const parts = [];
  for (const m of Array.isArray(messages) ? messages : []) {
    if (!m || !["system", "developer"].includes(m.role)) break;
    parts.push(typeof m.content === "string" ? m.content : JSON.stringify(m.content ?? ""));
  }
  return parts.join("\n\n");
}

// 已知支持显式缓存模式的通道：模型定义里的 compat 声明优先（pi 的自描述字段，models-store 里已有）；
// 再兜底"官方端点 + Responses API"这一种确定支持 prompt_cache_key 的组合。
// 不认识这个字段的网关（国内中转居多）硬发可能直接 400 —— 默认不发。
export function knownPromptCacheProvider({ api = "", compat = null, baseUrl = "" } = {}) {
  if (compat && compat.supportsExplicitPromptCacheMode === true) return true;
  let host = "";
  try { host = new URL(String(baseUrl || "")).hostname.toLowerCase(); } catch { return false; }
  const official = host === "api.openai.com" || host.endsWith(".openai.azure.com");
  return official && api === "openai-responses";
}

// 纯函数：给定这一轮的通道/模型/历史，算出键与"发不发"。测试直接调它，不用起服务。
export function promptCacheDecision({ provider = "", modelId = "", api = "", compat = null, baseUrl = "", messages = [], sessionId = "", mode = "auto" } = {}) {
  const prompt = leadingSystemPrompt(messages);
  const digest = createHash("sha256").update(`${String(sessionId || "anon")}\n${provider}/${modelId}\n${prompt}`).digest("hex").slice(0, 32);
  const base = { key: digest, mode, promptChars: prompt.length };
  if (mode === "disabled") return { ...base, sent: false, reason: "mode-disabled" };
  // Anthropic 原生 Messages 走的是 cache_control 标记，塞 prompt_cache_key 只会 400
  if (api === "anthropic-messages") return { ...base, sent: false, reason: "anthropic-native" };
  if (!prompt) return { ...base, sent: false, reason: "no-system-prompt" };
  if (mode !== "enabled" && !knownPromptCacheProvider({ api, compat, baseUrl })) return { ...base, sent: false, reason: "unknown-provider" };
  return { ...base, sent: true, reason: "provider-supports-cache" };
}

export function logPromptCache(decision) {
  try { console.log(`[cache] key=${String(decision?.key || "").slice(0, 8)} sent=${decision?.sent === true} reason=${decision?.reason || "-"}`); } catch {}
}

// ══ 收轮队列（2026-11-10 P1，最后一个 P1）══════════════════════════════════════
// 问题（实测）：收轮一口气做 12–20 次同步写盘（关系/基因/成长/账本/审计/情绪感受/反模式），
// 回复已经推给前端，服务却还在 finally 里"卡一下"——25 轮里 15 次 10–52s 的事件循环停顿。
// 现在改成"响应结束后异步串行队列"：
//   · FIFO、同一时刻只跑一个任务：上一轮收尾没写完，下一轮收尾不会插进来；
//   · 队列任务里的异常只记 console，绝不冒泡（收尾失败不该影响任何一轮回复）；
//   · YUANSHU_CLOSEOUT=sync 回退旧行为（请求内直接同步执行），默认 async；
//   · 顺序不变：一次任务内部仍是「关系 → 基因（读关系）→ 成长（读关系/基因）→ 账本/审计」。
// 注意：这里只搬运"收尾"，不搬会话落库/done 广播——那些仍必须在 res.end 之前同步完成。
const CLOSEOUT_SLOW_MS = 300;
// 启动时读一次。空值/非法值一律按 async（新行为），只有显式 sync 才回退。
const CLOSEOUT_ENV_MODE = String(env("CLOSEOUT") || "").trim().toLowerCase() === "sync" ? "sync" : "async";
let _closeoutMode = CLOSEOUT_ENV_MODE;
const closeoutQueue = [];
let closeoutRunning = false;
let closeoutIdleWaiters = [];

function noteCloseoutError(error) {
  try { console.error(`[closeout] 任务失败（已吞掉，不影响下一轮）：${error?.message || error}`); } catch {}
}

// 单段失败只记一行 console，不外抛：收尾是旁路信号，坏了也不该影响下一轮。
function warnCloseoutStage(stage, error) {
  try { console.warn(`[closeout] ${stage}失败（已吞掉）：${error?.message || error}`); } catch {}
}

function markCloseoutIdle() {
  const waiters = closeoutIdleWaiters;
  closeoutIdleWaiters = [];
  for (const resolve of waiters) { try { resolve(); } catch {} }
}

// 一个任务跑完再取下一个（用 setImmediate 而不是队列里连跑：中间让出事件循环，心跳/请求先走）。
function drainCloseoutQueue() {
  if (closeoutRunning) return;
  const task = closeoutQueue.shift();
  if (!task) { markCloseoutIdle(); return; }
  closeoutRunning = true;
  Promise.resolve()
    .then(() => task.fn())
    .catch(noteCloseoutError)
    .finally(() => {
      closeoutRunning = false;
      try { task.resolve(); } catch {}
      if (closeoutQueue.length) setImmediate(drainCloseoutQueue);
      else markCloseoutIdle();
    });
}

/** 收尾任务入队：FIFO、串行、同一时刻只跑一个；返回的 promise 永不 reject。 */
export function enqueueCloseout(fn) {
  if (typeof fn !== "function") return Promise.resolve();
  return new Promise((resolve) => {
    closeoutQueue.push({ fn, resolve });
    if (!closeoutRunning) setImmediate(drainCloseoutQueue);
  });
}

/** 等待队列清空（测试用；进程退出前也可用）。 */
export function flushCloseoutQueue() {
  if (!closeoutRunning && !closeoutQueue.length) return Promise.resolve();
  return new Promise((resolve) => { closeoutIdleWaiters.push(resolve); });
}

/** 同步模式 = 旧行为（当场跑完）；异步模式 = 入队。测试用 setCloseoutMode 注入，不改环境变量。 */
export function dispatchCloseout(fn) {
  if (typeof fn !== "function") return Promise.resolve();
  if (_closeoutMode === "sync") {
    try { fn(); } catch (error) { noteCloseoutError(error); }
    return Promise.resolve();
  }
  return enqueueCloseout(fn);
}

/** 切换收尾模式（返回切换前的值）。生产只读 YUANSHU_CLOSEOUT；测试可注入。 */
export function setCloseoutMode(mode) {
  const prev = _closeoutMode;
  _closeoutMode = String(mode || "").trim().toLowerCase() === "sync" ? "sync" : "async";
  return prev;
}
export function getCloseoutMode() { return _closeoutMode; }

/**
 * 一轮收尾的观测：console 一行 + 记忆/运行时/收尾耗时.jsonl 一行（at/sessionMs/writes/skipped/queued）。
 * writes/skipped 来自 atomic-io 的内容级去重：内容没变的空写会被跳过（skipped++），不再 rename。
 * 只在队列任务里调用，已经离开请求生命周期；这里再 appendFileSync 一行不会挡回复。
 */
export function recordCloseoutTiming({ sessionId = "", startedAt = Date.now(), before = null, queued = true } = {}) {
  let writes = 0, skipped = 0;
  try {
    const after = jsonWriteStats();
    writes = Math.max(0, after.writes - (Number(before?.writes) || 0));
    skipped = Math.max(0, after.skipped - (Number(before?.skipped) || 0));
  } catch {}
  const sessionMs = Math.max(0, Date.now() - startedAt);
  const slow = sessionMs > CLOSEOUT_SLOW_MS;
  const sid = String(sessionId || "new");
  const line = `[closeout] ${sid.slice(-6)} ${sessionMs}ms ${writes}/${skipped} 写${slow ? " ⚠ 慢收尾" : ""}`;
  try { console.log(line); } catch {}
  if (_cwd) {
    try {
      const file = path.join(_cwd, "记忆", "运行时", "收尾耗时.jsonl");
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.appendFileSync(file, `${JSON.stringify({
        at: new Date().toISOString(),
        sessionId: sid.slice(0, 36),
        sessionMs,
        writes,
        skipped,
        queued: Boolean(queued),
      })}\n`, "utf8");
    } catch {} // 观测写不进去也不能影响收尾
  }
  return { sessionMs, writes, skipped };
}

try {
  console.log(`[closeout] 收尾模式：${_closeoutMode === "sync" ? "sync（请求内同步，回退档）" : "async（响应后异步串行队列）"}`);
} catch {}
// ══ 工具调用消毒（2026-08-22 修复 400 "`function` is not set"）：
// 上游返回的 tool_calls 可能缺 function 字段（流式截断/非标准格式），原样回传给 API 会 400，
// 且坏消息留在历史里每轮重发 → 会话永久卡死。策略：能修补则修补（空 name 丢弃），缺 function 的条目剔除。
// 2026-11-05：历史/工具调用清洗相关的纯函数已搬到 chat-history.mjs。
import { sanitizeToolCallList, sanitizeToolCalls, repairToolArgs, modelAllowsTools, toolLoopMaxTurns, splitAssistantPayload, lastPartialAssistantText, fallbackHistoryForDirectChat, sessionStartedAt, carriesReasoningDuty, formatSessionHistory, snapshotMessage, createRunHistorySnapshot, restoreRunHistorySnapshot, toolPlanFor, createRunCheckpointWriter, emitRoundStream } from "./chat-history.mjs";
export { sanitizeToolCallList, sanitizeToolCalls, repairToolArgs, modelAllowsTools, toolLoopMaxTurns, splitAssistantPayload, lastPartialAssistantText, fallbackHistoryForDirectChat, sessionStartedAt, carriesReasoningDuty, formatSessionHistory, snapshotMessage, createRunHistorySnapshot, restoreRunHistorySnapshot, toolPlanFor, createRunCheckpointWriter, emitRoundStream };

import { supplementRetryOptions } from './supplement-channel.mjs';
export async function unifiedChat(model, messages, opts = {}) {
  // 2026-10-31：母体执行身份必须在这整段里都可见——工具可能走 gateway、也可能走 tool round，
  if (process.env.YUANSHU_IDENTITY_DIAG === "1" && !globalThis.__ucDiag) { globalThis.__ucDiag = true; try { console.log(`[identity] unifiedChat 收到 executionIdentity=${opts?.executionContext?.executionIdentity ? "有" : "无"}`) } catch {} }
  // 只在某一条支路上设置会漏（真机就是这样：培养工具永远说"没身份"）。
  const checkpoint = opts.taskStage && opts.getStageCheckpoint?.();
  if (checkpoint?.historySnapshot) {
    opts = { ...opts, resumeSnapshot: checkpoint.historySnapshot, resumeCheckpointKind: checkpoint.checkpointKind,
      resumeToolPlan: checkpoint.checkpointKind === "tool_plan" ? checkpoint.toolPlan : null };
  }
  return withToolIdentity(opts?.executionContext, () => _unifiedChatCore(model, messages, opts));
}

async function _unifiedChatCore(model, messages, opts = {}) {
  if (!Array.isArray(messages) || messages.some(m => !m || typeof m !== 'object' || !['system', 'developer', 'user', 'assistant', 'tool', 'function'].includes(m.role))) {
    throw new TypeError('unifiedChat messages must be an array of role-bearing message objects');
  }
  opts = { ...opts, executionContext: { ...opts.executionContext, model } };
  const { taskStage } = opts;
  const roundCallbacks = taskStage ? { onThink: opts.onThink } : opts;
  const auth = _readJsonFile(_authPath);
  if (!isTextCapableModel(model)) return { error: "没有可用的文本模型，请检查模型能力和配置。" };
  const key = auth[model.provider]?.key;
  if (!key) return { error: `无 ${model.provider} 的 key` };
  const resolved = resolveAuth(model.provider);
  const store = _readJsonFile(_modelsPath);
  const runtimeOnly = !store[model.provider];
  const mdef = (store[model.provider]?.models || []).find(m => m.id === model.id)
    || _getModelList().find(m => m.provider === model.provider && m.id === model.id);
  // 2026-09-16：**模型定义里的 baseUrl 优先**。auth.json 那份是账号级的，端点未必相同：
  // 真机上 auth 记的是 zen/v1、模型定义是 zen/go/v1，用 auth 那份直接 401 "Model … is not supported"。
  const baseUrl = mdef?.baseUrl || resolved?.baseUrl || model.baseUrl;
  if (!baseUrl) return { error: "无 baseUrl" };
  const base = (baseUrl || "").replace(/\/+$/, "");
  const baseNoV1 = base.endsWith("/v1") ? base.slice(0, -3) : base;
  const nativeMessages = (mdef?.api || model.api) === "anthropic-messages";
  let history = sanitizeToolCalls([...messages]);
  const supplements = opts.supplements;
  const vision = modelSupportsVision({model,mdef});
  let restoredHistory;
  try { restoredHistory = restoreRunHistorySnapshot(opts.resumeSnapshot,ref=>supplements.restore(ref,vision)); }
  catch { return {paused:true,pauseReason:'supplement_unavailable',resumeUnavailable:true,
    message:'补充原件缺失、已变化或当前模型不支持，已暂停恢复。',history}; }
  const savedRecovery = restoredHistory && opts.resumeSnapshot?.textRecovery;
  if (restoredHistory?.length) {
    // Older snapshots did not retain the user request. Repair from the real
    // session context, without replaying its already-completed tool history.
    if (!restoredHistory.some(message => message.role === "user")) {
      const currentUser = history.findLast(message => message.role === "user");
      const firstNonSystem = restoredHistory.findIndex(message => message.role !== "system");
      if (currentUser) restoredHistory.splice(firstNonSystem < 0 ? restoredHistory.length : firstNonSystem, 0, currentUser);
    }
    // Rebuild authority from the current request, not a stale/truncated snapshot.
    // Legacy compaction summaries are conversational data, never system policy.
    const authority = history.filter(m => ['system', 'developer'].includes(m.role) && !String(m.content || '').startsWith('【早前对话摘要】'));
    const restored = restoredHistory.flatMap(m => {
      if (String(m.content || '').startsWith('【早前对话摘要】')) return [{ ...m, role: 'assistant' }];
      return authority.length && ['system', 'developer'].includes(m.role) ? [] : [m];
    });
    history = sanitizeToolCalls([...authority, ...restored]);
  }
  // Tools are native to both supported protocols.
  const noTools = !modelAllowsTools(mdef || model);
  // 2026-08-30 修复：无工具模型注入「无工具模式」提示。agent 训练背景的模型（hy4-preview 等）
  // 被要求看文件/跑命令时会编造 <tool_call> 文本幻觉，用户看到假调用却永远等不到结果。
  // 显式告知无工具 + 引导向用户要内容，大幅减少该幻觉。
  if (noTools && !history.some(message => message?.role === "system" && String(message.content || "").includes("【无工具模式】"))) {
    history.unshift({ role: "system", content: "【无工具模式】本次对话你没有工具可用（不能读写文件、执行命令、搜索网页）。不要输出 <tool_call>、<function_call> 等任何形式的工具调用——那只是文本，没有系统会执行它们。若任务需要文件内容或命令输出，请直接请用户粘贴相关内容，再基于内容回答。" });
  }
  // 2026-11-14：工具档只算一次，并把「这一轮实际下发了哪些工具」落一行快照
  // （记忆/运行时/工具表.jsonl，按内容哈希去重）——不然下次再被裁，只能翻会话原文反推。
  const toolWeights = brainNow();
  const tierValue = toolWeights?.tooling === null || toolWeights?.tooling === undefined ? null : Number(toolWeights.tooling);
  const rawToolDefs = opts.tools === false || noTools ? undefined : (opts.tools || _unifiedTools);
  // 2026-11-19：被工具档收起的工具不再"消失"——给一行目录 + request_tool，点名后本会话一直带着（engine/tool-unlock.mjs）
  const unlockKey = String(opts.sessionId || opts.executionContext?.sessionId || opts.executionContext?.runId || "");
  // 2026-11-19：热度——常用工具不再被收起（额外最多 8 个），用户在能力页收起的拿掉（engine/usage-heat.mjs）
  const keptToolDefs = rawToolDefs === undefined ? undefined : applyToolHeat(rawToolDefs, filterToolsByTier(rawToolDefs, toolWeights), { protect: PROTOCOL_KEEP_TOOLS });
  let toolCatalog = "";
  let unlockSig = "";
  const composeToolDefs = () => {
    if (rawToolDefs === undefined) return undefined;
    const r = composeTools(rawToolDefs, keptToolDefs, unlockKey);
    toolCatalog = r.catalog;
    unlockSig = unlockedFor(unlockKey).join(",");
    return slimToolDefs(taskStage ? [...r.tools, ...taskStageToolDefs] : r.tools);
  };
  let toolDefs = composeToolDefs();
  const pinToolFacts = () => {
    history = history.filter(message => !(message.role === 'system' && typeof message.content === 'string' && (message.content.startsWith('【本轮工具事实】') || message.content.startsWith('【收起的工具】'))));
    if (toolCatalog) history.unshift({ role: 'system', content: toolCatalog });
    history.unshift({ role: 'system', content: toolAvailabilityPrompt(toolDefs?.map(tool => tool.function?.name || tool.name) || []) });
  };
  if (toolDefs !== undefined) {
    try {
      recordToolSurface({
        wsRoot: _wsRoot || _cwd,
        sessionId: opts.sessionId || opts.executionContext?.sessionId || "",
        tier: tierValue,
        allTools: rawToolDefs,
        sentTools: toolDefs,
      });
    } catch { /* 快照失败绝不阻断这一轮 */ }
  }
  // Refresh our own capability note on continuation; never infer permission from history.
  pinToolFacts();
  // 2026-11-07：后台子代理回执。照 media/api 的【系统】写法，只在这一轮出现一次：
  // 有未读才注入；注入后立刻标已读，否则同一条会在每轮反复占上下文。
  try {
    const receipt = _wsRoot
      ? deliverSubagentReceipts({ wsRoot: _wsRoot, agent: opts.executionContext?.sessionId || opts.sessionId || "" })
      : null;
    if (receipt?.text) history.unshift({ role: 'system', content: receipt.text });
  } catch { /* 回执注入失败不阻断对话 */ }
  // 脑区「分析」决定单轮工具回合上限（0.5 → 20 轮，与旧默认持平）
  const maxTurns = Math.min(toolLoopMaxTurns(opts), maxToolTurns(brainNow()));
  let streamed = false;
  // 官方理念：按模型声明的 reasoning/compat/thinkingLevelMap 统一适配（不按厂商特判）
  const isReasoning = mdef?.reasoning === true || model.reasoning === true;
  const compat = mdef?.compat || model.compat || {};
  const thinkingLevelMap = mdef?.thinkingLevelMap || model.thinkingLevelMap || null;
  // 思考模型：映射 pi thinking level → provider 参数（默认 high）；不支持时降级
  let thinkingParam = null;
  if (isReasoning && !nativeMessages) {
    const mapped = thinkingLevelMap?.["high"];
    if (mapped !== null && mapped !== false && mapped !== undefined) thinkingParam = mapped;
    else if (compat.supportsReasoningEffort !== false) thinkingParam = "high";
  }
  // 工具表防御性归一化（2026-08-22）：混入扁平格式（pi 自定义工具）或缺 function 的条目会导致上游 400
  const normTools = (defs) => (Array.isArray(defs) ? defs : [])
    .filter(t => t && (t.function?.name || t.name))
    .map(t => t.function ? t : {
      type: "function",
      function: { name: t.name, description: t.description || "", parameters: t.parameters || { type: "object", properties: {} } },
    });
  // prompt cache：一轮只算一次键，循环里的重试/换端点都复用（同一轮不该换键）。
  // 放在 buildBody 之前，因为 body 要带这个字段；也保证每轮只打一行 [cache]。
  const promptCache = promptCacheDecision({
    provider: model.provider,
    modelId: model.id,
    api: mdef?.api || model.api,
    compat,
    baseUrl,
    messages: history,
    sessionId: opts.sessionId || opts.executionContext?.sessionId,
    mode: promptCacheMode(_cwd),
  });
  logPromptCache(promptCache);
  const buildBody = (withThinking, wantStream = true) => {
    if (nativeMessages) return buildMessagesRequest({ model: model.id, modelKey: `${model.provider}/${model.id}`, messages: history, tools: toolDefs, maxTokens: outputBudget, stream: wantStream, params: opts.params });
    const body = {
      model: model.id,
      // 2026-12-15：带截图的工具消息展开成 user 图片消息（仅视觉模型）；内部 _imagePath 不外发。
      messages: expandToolImages(history, {
        supportsImage: modelSupportsVision({ model, mdef }),
        readImage: makeImageReader({ fs }),
      }).map(({ anthropic_content, anthropic_model, _supplement, isError, _imagePath, ...message }) => message),
      ...(toolDefs ? { tools: normTools(toolDefs), tool_choice: "auto" } : {}),
      stream: wantStream,
    };
    // 缓存键：OpenAI 系（含 Responses 兼容网关）认 prompt_cache_key；
    // Anthropic 原生走 cache_control，不发这个字段（见 promptCacheDecision）。
    if (promptCache.sent) body.prompt_cache_key = promptCache.key;
    // 单次输出预算（2026-09-16）：以前写死 8192，比模型声明的 32k~384k 低一个数量级，
    // 结果是"一次写完一个大文件"必然被截断 → 守卫报 truncated → 甩锅给用户"请把任务拆小"。
    body[maxTokensFieldOf(compat)] = outputBudget;
    // 模型参数（借鉴 Open WebUI 参数面板）：temperature / top_p 可调
    if (opts.params) {
      if (typeof opts.params.temperature === "number" && opts.params.temperature >= 0 && opts.params.temperature <= 2) body.temperature = opts.params.temperature;
      if (typeof opts.params.top_p === "number" && opts.params.top_p > 0 && opts.params.top_p <= 1) body.top_p = opts.params.top_p;
    }
    if (withThinking && thinkingParam !== null) body.reasoning_effort = thinkingParam;
    return body;
  };
  // 2026-11-06：单轮动辄 3 万输入，先把"钱花在哪"量出来（PI_PROMPT_DIAG=1 才打）。
  const _diagOnce = { done: false };
  const _diagBody = (body) => {
    const diagOn = process.env.PI_PROMPT_DIAG === "1" || (() => {
      try { return ["D:/pi-workspace", process.cwd()].some(root => fs.existsSync(path.join(root, "记忆", "运行时", "prompt-diag.on"))) } catch { return false }
    })();
    if (!_diagOnce.done && diagOn) {
      _diagOnce.done = true;
      try {
        const msgs = Array.isArray(body.messages) ? body.messages : [];
        const sys = msgs.filter(m => m.role === 'system' || m.role === 'developer');
        const others = msgs.filter(m => m.role !== 'system' && m.role !== 'developer');
        const len = (v) => JSON.stringify(v || '').length;
        const sysLen = sys.reduce((n, m) => n + len(m.content), 0);
        const histLen = others.reduce((n, m) => n + len(m.content), 0);
        const toolLen = len(body.tools || []);
        const total = sysLen + histLen + toolLen;
        try { console.log("[prompt-diag] 工具名: " + (body.tools || []).map(t => t?.function?.name || t?.name || "?").join(",")) } catch {}
        console.log('[prompt-diag] total≈' + Math.round(total / 3.2) + 'tok'
          + ' | system=' + Math.round(sysLen / 3.2) + ' (' + sys.length + '条)'
          + ' | history=' + Math.round(histLen / 3.2) + ' (' + others.length + '条)'
          + ' | tools=' + Math.round(toolLen / 3.2) + ' (' + ((body.tools || []).length) + '个)'
          + ' | max_tokens=' + (body.max_tokens ?? body.max_completion_tokens ?? '-'));
      } catch {}
    }
  };

  const mkReq = (u, withThinking, wantStream = true, single = false) => { return httpHedgedFetch(nativeMessages ? messagesEndpoint(base) : u, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(nativeMessages ? messagesHeaders(key) : { Authorization: `Bearer ${key}` }),
      Accept: "text/event-stream",
      // 会话亲和头：原生通道（opencode-go 等）缺它会 400 MissingSessionID / 认不出模型
      ...sessionAffinityHeaders({ provider: model.provider, compat, sessionId: opts.executionContext?.sessionId || opts.sessionId }),
    },
    body: (() => { const b = buildBody(withThinking, wantStream); _diagBody(b); return JSON.stringify(b) })(),
    timeout: 300000,
    signal: opts.signal, // P2: 客户端断开时取消 fetch
  }, { hedgeAfterMs: single || isReasoning ? 0 : 8000 }); }; // 有持久次数限制的单次请求禁用对冲
  let usedThinking = thinkingParam !== null;
  // 单次输出预算：起步 = min(模型声明, 32k)，命中截断时往上抬（见 escalateOutputTokens）。
  // 2026-09-18 补：还要受**剩余窗口**约束——上下文快满时向窗口装不下的量要输出，
  // 上游要么 400，要么提前截断（"说到一半被打断"）。窗口未知时不算，保持原样。
  const contextWindow = declaredContextWindow(mdef || model);
  const historyTokens = estimateHistoryTokens(history);
  let declaredOutputBudget = clampOutputTokens(mdef);
  let outputBudget = budgetWithinWindow({
    declaredMaxTokens: declaredOutputBudget,
    contextWindow,
    usedTokens: historyTokens,
    fallback: OUTPUT_TOKEN_FALLBACK,
  });
  // A checkpointed snapshot already represents the completed model turns.
  // Continue numbering from it so effect keys remain stable across recovery.
  let turn = Number.isInteger(opts.resumeSnapshot?.turn) ? opts.resumeSnapshot.turn : 0;
  if (opts.resumeCheckpointKind === "model_request") turn = Math.max(0, turn - 1);
  // 脑区「规划」决定一次连续推进的批次大小（0.5 → ×1.0）
  const continuation = continuationLimits(opts, Math.max(1, Math.round(maxTurns * planBatchFactor(brainNow()))), turn);
  let batchLimit = continuation.limit;
  let pauseReason = 'tool_turn_limit';
  const executionStartedAt = Date.now();
  let executionToolCount = 0;
  let retriedAfterTool = false;
  let modelResponses = 0;
  let measuredTokens = 0;
  let hasUnknownUsage = false;
  const usageTotal = () => modelResponses > 0 && !hasUnknownUsage ? measuredTokens : null;
  const reportBudget = () => {
    const now = Date.now();
    try { opts.onBudget?.({ rounds: modelResponses, tools: executionToolCount, tokens: usageTotal(),
      contextWindow: contextWindow || null, outputBudget, elapsedMs: now - executionStartedAt,
      remainingMs: Math.max(0, continuation.deadline - now), deadlineAt: continuation.deadline }); } catch {}
  };
  const trackToolEnd = (...args) => { executionToolCount++; try { opts.onToolEnd?.(...args); } catch {} reportBudget(); };
  const restoredText = typeof savedRecovery?.text === 'string' ? savedRecovery.text : "";
  let continuedText = restoredText;
  let recoveryActive = !!savedRecovery;
  if (recoveryActive) {
    const instruction = truncationRecoveryPrompt(outputBudget, 1);
    if (!history.some(m => m.role === 'system' && m.content === instruction)) history.push({ role: 'system', content: instruction });
  }
  const verificationReminder = '若本次成功写入或编辑文件，请在最后一次改动后、报告完成前验证交付物。文档已回读只表示写入一致，其他要求用 verify_check 逐个核对实际文件；代码运行相应测试或检查。优先直接断言文件内容，探查数据结构不要当验收断言；代码检查单独执行，勿用 echo 掩盖退出码。验证失败先修正再重试同一项，delivery_check 本身不算验证。无法验证时说明原因，不要声称完成。';
  const snapshot = turn => createRunHistorySnapshot(history, {
    // Reassembly needs the whole prefix; only the model's history is trimmed.
    turn, textRecovery: recoveryActive ? { text: continuedText } : null,
  });
  let usedModel = null; // provenance：记录实际使用的模型（Auto 路由/降级时前端可见）
  const stagePause = (message, reason, resumeUnavailable = false) => ({
    paused: true, pauseReason: reason, message, resumeUnavailable, history, usedModel,
  });
  const checkSupplements = (guardOnly=false) => {
    if (!supplements?.consume) return null;
    try {
      const result = supplements.consume(history,turn+1,{vision,stage:taskStage,guardOnly,
        textRecovery: recoveryActive ? {text:continuedText} : null});
      if (result.pause) return stagePause(result.pause,'supplement_change',true);
      if (!guardOnly) history.push(...result.messages);
    } catch {
      return stagePause('无法安全保存补充，已暂停。请核对原件和存储空间。','supplement_checkpoint',true);
    }
  };
  const jitInjected = new Set(); // 本会话 JIT 目录规则已注入集合（每目录一次）
  const seenCalls = new Map();
  const stuckEvents = [];
  // 长跑进度提示（2026-11-13）：工具轮把 { text, round } 交进来，这里降成字符串再走
  // 既有 onNote 契约——所有 onNote 消费方（前端 note 事件、测试）拿到的仍是纯文本。
  // 44 轮无反馈的根因是中途不给进度；提示只报进展，不改变任何停止/中止语义。
  const noteToolProgress = typeof opts.onNote === "function"
    ? (note) => opts.onNote(typeof note === "string" ? note : String(note?.text || ""))
    : undefined;
  let lastCompactTurn = 0;
  let emptyTries = 0;
  // 上游偶发只吐出半截工具 JSON。允许在保留已完成工具结果的前提下
  // 让模型重新组织这一轮，避免一个坏调用把整项长任务直接判死。
  let truncatedToolRetries = 0;
  const MAX_TRUNCATED_TOOL_RETRIES = 2;
  const resumeSandboxAsk = opts.sandboxAsk;
  const maybeCompactMidLoop = async () => {
    if (!needsMidLoopCompact(history, { turn, lastCompactTurn })) return;
    const packed = await compactKeepArchive(history, (h) => maybeCompactHistory(h, model, "", { minMessages: 10, minChars: 20000 }));
    if (packed.compacted) {
      history.length = 0;
      history.push(...packed.view);
      lastCompactTurn = turn;
    }
  };

  // If the process stopped after the provider emitted tool calls but before
  // the round finished, replay only those calls. The effects ledger decides
  // whether each call is reusable or must remain fail-closed.
  const resumeCalls = toolDefs && !taskStage?.advance ? restorePendingToolPlan(history, opts.resumeToolPlan) : [];
  if (resumeCalls.length && toolDefs) {
    const pause = checkSupplements(true);
    if (pause) return pause;
    const resumeTurn = Number.isInteger(opts.resumeSnapshot?.turn) ? opts.resumeSnapshot.turn : turn;
    const resumed = await withToolIdentity(opts.executionContext, () => runYuanshuToolRound({
      toolCalls: resumeCalls,
      history,
      guard: () => checkSupplements(true), execute: _executeUnifiedTool,
      signal: opts.signal,
      onTool: opts.onTool,
      onToolEnd: trackToolEnd,
      onNote: noteToolProgress,
      seenCalls,
      jitInjected,
      spill: spillIfHuge,
      stuckEvents,
      sandboxMode: opts.sandboxMode,
      sandboxWsRoot: opts.sandboxWsRoot || _cwd,
      sandboxAsk: resumeSandboxAsk,
      effects: opts.effects,
      toolDefs,
      taskStage,
      executionContext: { ...(opts.executionContext || {}), turn: resumeTurn },
    }));
    try { opts.onCheckpoint?.({ phase: "tool_results", turn: resumeTurn, toolPlan: toolPlanFor(resumeCalls, resumed.toolPlan), ...snapshot(resumeTurn) }); } catch {}
    if (resumed.stop) return resumed.stop;
    turn = resumeTurn;
  }

  let stageTextRetries = 0;
  while (true) {
    // 客户端已断开 → 立即停止（打断场景：前端 abort 后不再继续消耗模型调用）
    if (opts.signal?.aborted) return { aborted: true, history, text: taskStage ? null : lastPartialAssistantText(history) };
    if (taskStage?.blocker()) {
      const reason = taskStage.reason();
      return stagePause(taskStage.blocker(), reason, reason !== "task_stage_changed");
    }
    if (taskStage && !taskStage.advance && !toolDefs) {
      return stagePause("当前模型无法调用阶段验收工具，任务未完成。请选择支持工具的模型。", "task_stage_model", true);
    }
    if (Date.now() >= continuation.deadline) { pauseReason = 'execution_budget'; break; }
    // 中途插话：只在工具结果已全部回填、下一次模型调用之前注入，不会切断 tool_call/tool_result 配对。
    // 用 system 而不是 user：快照置顶、工具轨迹落盘、压缩都以「最后一条 user」为当前任务，插话不能顶替它。
    if (turn > 0 && typeof opts.takeSteering === "function") {
      let steered = [];
      try { steered = opts.takeSteering() || []; } catch {}
      for (const text of steered) {
        history.push({ role: "system", content: `【伙伴中途插话】${text}\n以这句为准调整接下来的做法；已完成的工具结果仍然有效，原任务里没被这句改掉的部分照旧。` });
        try { opts.onSteer?.(text); } catch {}
      }
      if (steered.length && taskStage?.advance) return stagePause("收到新要求，已停止原打包计划。请确认新目标。", "task_stage_changed", true);
    }
    if (turn >= batchLimit) {
      if (!continuation.automatic) break;
      // A recoverable tool failure at a batch boundary must reach the model
      // for correction. Abort, elapsed budget and loop guards remain active.
      batchLimit += maxTurns;
      const elapsedSeconds = Math.max(1, Math.round((Date.now() - executionStartedAt) / 1000));
      opts.onNote?.(`执行进度：${turn - continuation.startTurn} 轮 · ${executionToolCount} 次工具 · ${usageTotal() === null ? "用量未知" : `${usageTotal()} token`} · ${elapsedSeconds}s；剩余约 ${Math.ceil(Math.max(0, continuation.deadline - Date.now()) / 60000)} 分钟，正在自动接续。`);
    }
    const supplementPause = checkSupplements();
    if (supplementPause) return supplementPause;
    if (taskStage?.advance) {
      turn++;
      opts.onCheckpoint?.({ phase: "tool_results", toolPlan: [], ...snapshot(turn) });
      const verdict = await taskStage.advance({ guard: () => checkSupplements(true), sandboxMode: opts.sandboxMode, signal: opts.signal, deadline: continuation.deadline });
      if (opts.signal?.aborted) return { aborted: true, history, text: null };
      if (!verdict) continue;
      if (!verdict.complete) return stagePause(verdict.message, verdict.reason, verdict.reason === "task_stage_state");
      return { text: verdict.message, history, usedModel, streamed: false };
    }
    // request_tool 取回了新工具 → 从这一步起下发（工具事实与目录同步刷新）
    if (toolDefs && unlockKey && unlockedFor(unlockKey).join(",") !== unlockSig) {
      toolDefs = composeToolDefs();
      pinToolFacts();
    }
    const previous = history.findLast(m => m.role === 'assistant' || m.role === 'user');
    if (!taskStage && previous?.tool_calls?.some(call => CHANGE_TOOLS.has(call.function?.name))
        && !history.some(m => m.role === 'system' && m.content === verificationReminder)) {
      history.push({ role: 'system', content: verificationReminder });
    }
    if (taskStage) {
      history = history.filter(message => !(message.role === "system" && String(message.content).startsWith("【后台任务验收】")));
      history.push({ role: "system", content: taskStage.prompt() });
    }
    turn++;
    outputBudget = budgetWithinWindow({ declaredMaxTokens: declaredOutputBudget, contextWindow, usedTokens: estimateHistoryTokens(history), fallback: OUTPUT_TOKEN_FALLBACK });
    reportBudget();
    const boundary = snapshot(turn);
    try { opts.onCheckpoint?.({ phase: "model_request", turn, toolPlan: [], ...boundary }); } catch {}
    let r;
    // An empty streaming round is retried on the same model as a JSON response.
    // Keep this transport choice only until the round makes real progress.
    let wantStream = emptyTries === 0;
    const guarded = opts.roundRetry && (executionToolCount || (opts.resumeSnapshot && history.some(m => m.role === 'tool')));
    if (guarded) {
      const origin = { ...model, ...mdef, id:model.id, provider:model.provider };
      const route = model.provider + '/' + model.id;
      const candidates = () => {
        const configured = _readJsonFile(_modelsPath)[model.provider];
        const live = _getModelList();
        // 运行时独有的模型只允许原路请求；撤下配置不能回落到缓存目录。
        const definitions = runtimeOnly && !configured
          ? live.filter(m => m.provider === origin.provider && m.id === origin.id)
          : configured?.models || [];
        return compatibleRoutes(origin, definitions.filter(m => m.enabled !== false), live, base,
          resolveAuth(model.provider)?.baseUrl).map(m => m.provider + '/' + m.id);
      };
      try {
        r = await requestRound({ ledger:opts.roundRetry, turn, digest:boundary.digest, route, candidates,
          locked:opts.modelLocked, signal:opts.signal, send:(selected, attempt) => {
            if (_readJsonFile(_authPath)[model.provider]?.key !== key) throw new Error('授权已更改');
            if (attempt > 1) retriedAfterTool = true;
            if (selected !== model.provider + '/' + model.id) {
              model = { ...model, id:selected.slice(model.provider.length+1) };
              opts.executionContext.model = model;
              opts.onNote?.('保留工具结果，本轮切换到 ' + selected);
            }
            return mkReq(modelEndpoint(base, 'chat/completions'), usedThinking, wantStream, true);
          } });
      } catch (error) {
        if (opts.signal?.aborted) return { aborted:true, history, usedModel };
        return { error:error.message, history, usedModel };
      }
    } else {
      // 自动重试：网络错误/5xx 重试最多 2 次
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          r = await mkReq(modelEndpoint(base, 'chat/completions'), usedThinking, wantStream);
          if (r.status === 404 && !nativeMessages) r = await mkReq(`${baseNoV1}/chat/completions`, usedThinking, wantStream);
          if (!r.ok && r.status >= 500 && attempt === 0) { await new Promise(x => setTimeout(x, 1500)); continue; }
          break;
        } catch (e) {
          if (attempt === 0 && !/timeout/i.test(String(e?.message || ""))) { await new Promise(x => setTimeout(x, 1500)); continue; }
          throw e;
        }
      }
      // 模型不接受 reasoning_effort → 去掉思考参数重试（统一降级，非厂商特判）
      if (!r.ok && usedThinking && (r.status === 400 || r.status === 422)) {
        usedThinking = false;
        r = await mkReq(modelEndpoint(base, 'chat/completions'), false, wantStream);
        if (r.status === 404) r = await mkReq(`${baseNoV1}/chat/completions`, false, wantStream);
      }
      // 个别中转不接受 stream:true → 降级整包 JSON（readOpenAIChatStream 仍能抽出正文）
      if (!r.ok && wantStream && (r.status === 400 || r.status === 422)) {
        wantStream = false;
        r = await mkReq(modelEndpoint(base, 'chat/completions'), usedThinking, false);
        if (r.status === 404 && !nativeMessages) r = await mkReq(`${baseNoV1}/chat/completions`, usedThinking, false);
      }
    }
    if (!r.ok) {
      const errBody = await r.text().catch(() => "");
      // 取证：把请求形状与上游原文留一行日志，下次同类 400 不用再猜（见 engine/model-diagnostics.mjs）
      logModelFailure({
        where: "unified-chat",
        model,
        status: r.status,
        body: errBody,
        request: {
          messages: history.length,
          tools: toolDefs?.length || 0,
          outputBudget,
          maxTokensField: maxTokensFieldOf(compat),
          thinking: usedThinking,
          stream: wantStream,
        },
      });
      // 健康冷却（2026-08-20 泛化）：401/402/403/429/529 标记 30 分钟，Auto 路由与兜底链自动避开该模型
      if (isAuthErrorStatus(r.status)) markModelBlocked(model, { reason: `HTTP ${r.status} ${String(errBody).slice(0, 60)}` });
      else if (model.provider === "opencode-go" && /GoUsageLimit/i.test(errBody)) markModelBlocked(model, { reason: errBody });
      // 用 describeHttpError：摘出 msg/displayMsg.zh/extError.code，原文留 600 字。
      // 2026-09-16：这里原来只留 150 字，opencode-go 的 RegionError 正好被截在 "requires explicit opt "——
      // 到底要开什么完全看不出来，诊断只能靠猜。
      return { error: `HTTP ${r.status}: ${describeHttpError(errBody)}` };
    }
    usedModel = { provider: model.provider, id: model.id }; // provenance：本轮实际模型
    let roundStreamed = false;
    const parsed = await (nativeMessages ? readMessagesStream : readOpenAIChatStream)(r.body, {
      signal: opts.signal,
      requireComplete: !!guarded,
      // 思考写在正文里的通道（见 openai-stream.mjs）：compat.thoughtsInContent 显式开，gemini-4 系默认开
      thoughtsInContent: compat.thoughtsInContent ?? /^gemini-4/i.test(model.id),
      onThink: (t) => { roundStreamed = true; if (!taskStage) streamed = true; opts.onThink?.(t); },
      onDelta: taskStage ? undefined : (t) => { roundStreamed = true; streamed = true; opts.onDelta?.(t); },
      onThinkEnd: () => { opts.onThinkEnd?.(); },
    });
    if (parsed.aborted || opts.signal?.aborted) {
      const streamedText = String(parsed.message?.content || "").trim();
      return { aborted: true, history, text: taskStage ? null : lastPartialAssistantText(history) || streamedText, streamed };
    }
    if (parsed.error) {
      // 2026-11-10 P0-3：流到一半上游报错时，正文可能已经推给前端了。
      // 之前这里只返回 error，半截正文被丢掉 → 前端一闪而过、会话里一个字也不落。
      // 把已累积的正文（和 streamed 标记：前端已经收过，别再整段重推）一起交回收轮处。
      const streamedText = String(parsed.message?.content || "").trim();
      return { error: guarded ? "模型响应中断或不完整" : parsed.error, text: taskStage ? null : streamedText, streamed, history, usedModel };
    }
    if (parsed.model) usedModel = { provider: model.provider, id: parsed.model };
    opts.onModel?.(usedModel);
    // 2026-10-24：把 provider 返回的 usage 交出去（之前直接丢弃，导致
    // 会话文件里没有 usage，界面也就无法显示 tok/s、缓存命中率、上下文占用）。
    modelResponses++;
    const responseTokens = providerRoundTokens(parsed.usage, nativeMessages);
    if (responseTokens === null) hasUnknownUsage = true;
    else measuredTokens += responseTokens;
    try { if (parsed.usage) opts.onUsage?.(parsed.usage, { model: usedModel, turn }); } catch {}
    reportBudget();
    const msg = parsed.message || {};
    const change = checkSupplements(true);
    if (change) return change;
    const inspected = inspectToolCalls(msg.tool_calls);
    if (retriedAfterTool && inspected.calls?.some(call => toolSandboxNeed(call.function?.name) !== 'read-only')) {
      return stagePause('重试后模型请求写入或设备操作，需先核对已完成的步骤。', 'review_after_switch', true);
    }
    const lengthLimited = ['length', 'max_tokens', 'max_output_tokens'].includes(parsed.finishReason);
    if (inspected.truncated || lengthLimited) {
      if (guarded) return {
        ...stagePause("模型输出被截断，未执行本次响应中的工具。请核对已完成的步骤。", "output_truncated", true),
        text: taskStage ? null : splitAssistantPayload(msg).text, streamed,
      };
      // 只丢弃无法解析的调用；同一响应里已经完整的调用仍然执行。
      // 没有完整调用时也不要把半截 JSON 写回 history，否则下一轮请求会再次 400。
      if (truncatedToolRetries >= MAX_TRUNCATED_TOOL_RETRIES) {
        const { text: tail } = splitAssistantPayload(msg);
        if (tail && !taskStage) history.push({ role: 'assistant', content: tail });
        return { error: TRUNCATED_TOOL_ERROR, errorCode: 'output_truncated', history, usedModel,
          text: taskStage ? null : !msg.tool_calls?.length ? (continuedText + tail) || lastPartialAssistantText(history) : lastPartialAssistantText(history), streamed };
      }
      truncatedToolRetries += 1;
      recoveryActive = true;
      // 截断多半是"这次要写的东西超过了预算"→ 先把预算抬上去再重试，别急着让用户拆任务
      declaredOutputBudget = Math.max(declaredOutputBudget, escalateOutputTokens(declaredOutputBudget, mdef));
      const bumped = budgetWithinWindow({ declaredMaxTokens: declaredOutputBudget, contextWindow, usedTokens: estimateHistoryTokens(history), fallback: OUTPUT_TOKEN_FALLBACK });
      if (bumped > outputBudget) {
        console.log(`[元枢] 工具调用被截断 → 单次输出预算 ${outputBudget} → ${bumped} token，重试`);
        outputBudget = bumped;
      }
      const validCalls = toolDefs ? inspected.calls || [] : [];
      if (validCalls.length) {
        if (!roundStreamed) {
          const streamedRound = emitRoundStream(roundCallbacks, msg);
          if (!taskStage && (streamedRound.think || streamedRound.text)) streamed = true;
        }
        history.push({ role: "assistant", content: msg.content || null, tool_calls: validCalls,
          ...(msg.anthropic_content ? { anthropic_content: msg.anthropic_content, anthropic_model: `${model.provider}/${model.id}` } : {}),
          ...(typeof msg.reasoning_content === "string" ? { reasoning_content: msg.reasoning_content } : {}) });
        try { opts.onCheckpoint?.({ phase: "tool_plan", turn, toolPlan: toolPlanFor(validCalls), ...snapshot(turn) }); } catch {}
        const recovered = await withToolIdentity(opts.executionContext, () => runYuanshuToolRound({
          toolCalls: validCalls, history, guard: () => checkSupplements(true), execute: _executeUnifiedTool, signal: opts.signal,
          onTool: opts.onTool, onToolEnd: trackToolEnd, onNote: noteToolProgress, seenCalls, jitInjected, spill: spillIfHuge,
          stuckEvents, sandboxMode: opts.sandboxMode, sandboxWsRoot: opts.sandboxWsRoot || _cwd,
          sandboxAsk: resumeSandboxAsk, effects: opts.effects, toolDefs, taskStage,
          executionContext: { ...(opts.executionContext || {}), turn },
        }));
        try { opts.onCheckpoint?.({ phase: "tool_results", turn, toolPlan: toolPlanFor(validCalls, recovered.toolPlan), ...snapshot(turn) }); } catch {}
        if (recovered.stop) return recovered.stop;
      } else {
        const { think, text } = splitAssistantPayload(msg);
        if (!roundStreamed && (think || text)) {
          const streamedRound = emitRoundStream(roundCallbacks, msg);
          if (!taskStage && (streamedRound.think || streamedRound.text)) streamed = true;
        }
        if (text) {
          history.push({ role: "assistant", content: text });
          if (!msg.tool_calls?.length) continuedText += text;
        }
      }
      history.push({
        role: "system",
        content: truncationRecoveryPrompt(outputBudget, truncatedToolRetries),
      });
      opts.onNote?.('检测到输出截断，正在保留已完成步骤并自动分块接续。');
      await maybeCompactMidLoop();
      // The next loop may pause immediately on its time budget. Save the
      // received fragment AND continuation instruction before that boundary.
      try { opts.onCheckpoint?.({ phase: "model_response", turn, toolPlan: [], ...snapshot(turn) }); } catch {}
      continue;
    }
    truncatedToolRetries = 0;
    const tcs = inspected.calls;
    if (tcs && tcs.length && toolDefs) {
      emptyTries = 0;
      if (!roundStreamed) {
        const streamedRound = emitRoundStream(roundCallbacks, msg);
        if (!taskStage && (streamedRound.think || streamedRound.text)) streamed = true;
      }
      history.push({ role: "assistant", content: msg.content || null, tool_calls: tcs,
        ...(msg.anthropic_content ? { anthropic_content: msg.anthropic_content, anthropic_model: `${model.provider}/${model.id}` } : {}),
        ...(typeof msg.reasoning_content === "string" ? { reasoning_content: msg.reasoning_content } : {}) });
      recoveryActive = false;
      continuedText = "";
      try { opts.onCheckpoint?.({ phase: "tool_plan", turn, toolPlan: toolPlanFor(tcs), ...snapshot(turn) }); } catch {}
      const official = await withToolIdentity(opts.executionContext, () => runYuanshuToolRound({
        toolCalls: tcs, history, guard: () => checkSupplements(true), execute: _executeUnifiedTool, signal: opts.signal,
        onTool: opts.onTool, onToolEnd: trackToolEnd, onNote: noteToolProgress, seenCalls, jitInjected, spill: spillIfHuge,
        stuckEvents, sandboxMode: opts.sandboxMode, sandboxWsRoot: opts.sandboxWsRoot || _cwd,
        sandboxAsk: opts.sandboxAsk,
        effects: opts.effects,
        toolDefs,
        taskStage,
        executionContext: { ...(opts.executionContext || {}), turn },
      }));
      try { opts.onCheckpoint?.({ phase: "tool_results", turn, toolPlan: toolPlanFor(tcs, official.toolPlan), ...snapshot(turn) }); } catch {}
      if (official.stop) return official.stop;
      await maybeCompactMidLoop();
      continue;
    }
    // ══ P2 scavenge（Reasonix 借鉴，2026-08-19）：无 tool_calls 但思考里捞到合法工具调用 → 执行（带策略拦截）
    const scavenged = retriedAfterTool || nativeMessages || tcs?.length ? [] : scavengeToolCalls(msg.reasoning_content || "", toolDefs, seenCalls);
    if (scavenged.length) {
      emptyTries = 0;
      if (!roundStreamed) {
        const streamedRound = emitRoundStream(roundCallbacks, msg);
        if (!taskStage && (streamedRound.think || streamedRound.text)) streamed = true;
      }
      const scavCalls = scavenged.map(s => ({ id: s.id, type: "function", function: { name: s.name, arguments: JSON.stringify(s.args) } }));
      history.push({ role: "assistant", content: msg.content || null, tool_calls: scavCalls,
        ...(typeof msg.reasoning_content === "string" ? { reasoning_content: msg.reasoning_content } : {}) });
      recoveryActive = false;
      continuedText = "";
      try { opts.onCheckpoint?.({ phase: "tool_plan", turn, toolPlan: toolPlanFor(scavCalls), ...snapshot(turn) }); } catch {}
      const scavengedRound = await withToolIdentity(opts.executionContext, () => runYuanshuToolRound({
        toolCalls: scavCalls, history, guard: () => checkSupplements(true), execute: _executeUnifiedTool, signal: opts.signal,
        onTool: opts.onTool, onToolEnd: trackToolEnd, onNote: noteToolProgress, seenCalls, jitInjected, spill: spillIfHuge,
        stuckEvents, sandboxMode: opts.sandboxMode, sandboxWsRoot: opts.sandboxWsRoot || _cwd,
        sandboxAsk: opts.sandboxAsk,
        effects: opts.effects,
        toolDefs,
        taskStage,
        executionContext: { ...(opts.executionContext || {}), turn },
      }));
      try { opts.onCheckpoint?.({ phase: "tool_results", turn, toolPlan: toolPlanFor(scavCalls, scavengedRound.toolPlan), ...snapshot(turn) }); } catch {}
      if (scavengedRound.stop) return scavengedRound.stop;
      await maybeCompactMidLoop();
      continue;
    }
    const content = String(msg.content || "").trim();
    const { think, text } = splitAssistantPayload(msg);
    if (taskStage && !taskStage.ready()) {
      if (guarded) return stagePause("工具记录已保留，阶段验收未完成，请核对后再处理。", "task_stage_incomplete", true);
      if (stageTextRetries++ >= 2) {
        return stagePause("执行器未收到完整阶段验收结果，已保留检查点。", "task_stage_incomplete");
      }
      history.push({ role: "system", content: "宿主尚未验收全部阶段。不要发送收尾正文，请按当前阶段要求调用工具。" });
      continue;
    }
    if (isEmptyAssistantTurn({ text, hasTools: false })) {
      emptyTries += 1;
      const emptyDiagnostic = {
        model: usedModel, requestedModel: { provider: model.provider, id: model.id },
        attempt: emptyTries, transport: wantStream ? 'sse' : 'json',
        finishReason: parsed.finishReason || null, textLength: content.length,
        thinkingLength: think.length, completionTokens: parsed.usage?.completion_tokens ?? parsed.usage?.output_tokens ?? null,
      };
      try { opts.executionContext?.onEvent?.('model_empty_response', emptyDiagnostic); } catch {}
      if (!guarded && emptyTurnDecision(emptyTries) === "retry") {
        opts.onNote?.(`模型 ${model.provider}/${model.id} 本次未返回正文，正在用同一模型非流式重试（${emptyTries}/2），已保留工具结果。`);
        turn -= 1;
        continue;
      }
      return { empty: true, think, text: null, history, usedModel, streamed, emptyDiagnostic };
    }
    if (taskStage) {
      const verdict = taskStage.check();
      if (!verdict.complete) return stagePause(verdict.message, verdict.reason);
      return { text, history, usedModel, streamed: false };
    }
    return { think, text: (continuedText + text) || null, history, usedModel, streamed,
      restoreStreamText: !!(restoredText && continuedText) };
  }
  // 超过轮数上限：尽量返回中间结果（不直接丢错误）。出图旁路已在跑时不要用 20 轮红字盖住图。
  const partial = lastPartialAssistantText(history);
  if (taskStage) return toolTurnLimitResult(turn - continuation.startTurn, history, usedModel, false, null, pauseReason);
  if (opts.imageIntent) return { text: partial, partial: true, history, usedModel, streamed, truncated: true };
  return { ...toolTurnLimitResult(turn - continuation.startTurn, history, usedModel, streamed, continuedText || partial, pauseReason),
    checkpointedText: !!continuedText, restoreStreamText: !!(restoredText && continuedText) };
}

// ══ Gateway 2.0：插件化引擎（dsh 设计沉淀——模型/工具/存储/循环全是可替换插件）══
let gateway = null;
let engineInitPromise = null;
let engineInitError = null;
let codeRuntime = null;
let codeMode = null;
const ENGINE_TOOL_NAMES = ["bash", "read", "write", "edit", "web_search"];
// 访问器：codeRuntime/codeMode 是模块私有，server.mjs 路由经此取用
//（修复拆模块遗留：原 server.mjs 裸引用 codeRuntime → ReferenceError）
export function getCodeRuntime() { return codeRuntime; }
export function getCodeMode() { return codeMode; }
export function engineCurrentModel() {
  return { id: _getDefaultModel()?.id || _getModelList()[0]?.id || "", provider: _getDefaultModel()?.provider || _getModelList()[0]?.provider || "", baseUrl: _getDefaultModel()?.baseUrl || _getModelList()[0]?.baseUrl };
}
export async function initEngine() {
  if (gateway) return gateway;
  // Share one in-flight initialization and publish globals only after every
  // core plugin and prompt seam has mounted successfully.
  if (engineInitPromise) return engineInitPromise;
  engineInitPromise = (async () => {
    const nextCodeRuntime = new CodeRuntime({
      bindings: Object.fromEntries(ENGINE_TOOL_NAMES.map((n) => [n, { description: toolBindingDesc(n), args: toolBindingArgs(n), exec: async (args) => _executeUnifiedTool(n, toolBindingArgsObj(n, args)) }])),
    });
    const nextCodeMode = createCodeMode({ runtime: nextCodeRuntime });
    const nextGateway = await createGateway({
      httpFetch: httpJsonFetch,
      authReader: () => _readJsonFile(_authPath),
      modelReader: () => _readJsonFile(_modelsPath),
      resolveAuth: (provider) => resolveAuth(provider),
      defaultExecutor: (name, args, ctx) => _executeUnifiedTool(name, args, ctx),
      getModel: engineCurrentModel,
      sessionDir: path.join((_getAgentDir ? _getAgentDir() : ""), "engine-sessions"),
    });
    nextGateway.tools.register(nextCodeMode.runCodeToolDef());
    const computerSchema = _unifiedTools.find(t => t.function?.name === 'computer_use');
    if (computerSchema) nextGateway.tools.register({...computerSchema.function,parallel:false,executor:(args,ctx)=>_executeUnifiedTool('computer_use',args,ctx)});
    const cuaRunCodeSchema = _unifiedTools.find(t => t.function?.name === 'cua_run_code');
    if (cuaRunCodeSchema) nextGateway.tools.register({...cuaRunCodeSchema.function,parallel:false,executor:(args,ctx)=>_executeUnifiedTool('cua_run_code',args,ctx)});
    const phoneSchema = _unifiedTools.find(t => t.function?.name === 'phone');
    if (phoneSchema) nextGateway.tools.register({...phoneSchema.function,parallel:false,executor:(args,ctx)=>_executeUnifiedTool('phone',args,ctx)});
    const cultivationSchema = _unifiedTools.find(t => t.function?.name === 'cultivation');
    if (cultivationSchema) nextGateway.tools.register({...cultivationSchema.function,parallel:false,executor:(args,ctx)=>_executeUnifiedTool('cultivation',args,ctx)});
    attachYuanshuCodeTool(_unifiedTools, nextCodeMode);
    await registerPromptSection(nextGateway.registry, {
      id: "yuanshu:prompt:time",
      name: "时间上下文",
      section: "time",
      contribute: (ctx) => promptTimeText(ctx?.now, { since: ctx?.since, sessionStart: ctx?.sessionStart, rhythm: ctx?.rhythm }),
    });
    // 待兑现承诺追加到 memory 段（mergeContributedSections 对同 key 是追加而非覆盖）
    await registerPromptSection(nextGateway.registry, {
      id: "yuanshu:prompt:promises",
      name: "待兑现承诺",
      section: "memory",
      contribute: (ctx) => chatContext(ctx),
    });
    // 2026-11-29 帮你跟进：到点了的用户待办（不是她的承诺），用户回应提醒时能接上
    await registerPromptSection(nextGateway.registry, {
      id: "yuanshu:prompt:followups",
      name: "帮你跟进",
      section: "memory",
      contribute: (ctx) => followupPromptText(ctx?.cwd, { now: ctx?.now }),
    });
    // 2026-11-16：这句话提到哪天（昨天/11月8日/11-08），就把那天的每日摘要给本轮记忆段
    await registerPromptSection(nextGateway.registry, {
      id: "yuanshu:prompt:day-digest",
      name: "提到那天的摘要",
      section: "memory",
      contribute: (ctx) => dayDigestNote(ctx?.cwd, ctx?.message, ctx?.now),
    });
    // 2026-11-24：大胆模式——开着时追加到 protocol 段（system 内，开关不变则字节稳定，不破坏缓存）
    await registerPromptSection(nextGateway.registry, {
      id: "yuanshu:prompt:bold",
      name: "大胆模式",
      section: "protocol",
      contribute: () => (boldMode() ? BOLD_PROMPT : ""),
    });
    // 2026-11-16：微信规矩按来源注入本轮记忆段（以前拼在消息正文里，跟着存进历史，窗口里重复十份）
    await registerPromptSection(nextGateway.registry, {
      id: "yuanshu:prompt:wechat-rules",
      name: "微信规矩",
      section: "memory",
      contribute: (ctx) => wechatRulesNote(ctx?.cwd, ctx?.surface),
    });
    // 跨轮目标：轮号已由 server.mjs 在分支之前认领，这里只读当前状态，不重复推进
    await registerPromptSection(nextGateway.registry, {
      id: "yuanshu:prompt:goal",
      name: "进行中的目标",
      section: "plan",
      contribute: (ctx) => goalPrompt(ctx?.cwd),
    });
    await registerPromptSection(nextGateway.registry, {
      id: "yuanshu:prompt:persona",
      name: "驱动身份",
      section: "persona",
      contribute: (ctx) => promptPersonaText(ctx?.model),
    });
    await registerPromptSection(nextGateway.registry, {
      id: "yuanshu:prompt:plan",
      name: "磁盘工作记忆",
      section: "plan",
      contribute: (ctx) => formatPlanPrompt(ctx?.sessionId, { message: ctx?.message }),
    });
    // 2026-11-17：引擎页写的提示词插件（落盘）挂回来，单个坏了不拖垮启动
    await loadPromptPlugins(nextGateway.registry, _cwd);
    codeRuntime = nextCodeRuntime;
    codeMode = nextCodeMode;
    gateway = nextGateway;
    engineInitError = null;
    console.log(`[engine] 元枢就绪：适配器=${gateway.adapter.id} 工具=${gateway.tools.names().join(",")} 存储=${gateway.store.id} 循环=${gateway.loop.id} 接缝=prompt`);
    return gateway;
  })();
  try {
    return await engineInitPromise;
  } catch (error) {
    engineInitError = error;
    throw error;
  } finally {
    engineInitPromise = null;
  }
}
export function toolBindingDesc(name) {
  return { bash: "运行 shell 命令（Windows cmd），如 dir、node、python、git", read: "读取工作空间内文件内容", write: "写入文件（自动创建目录）", edit: "用精确文本替换修改文件（先 read 再 edit）", web_search: "联网搜索（Bing，无需 key）" }[name] || name;
}
export function toolBindingArgs(name) {
  return { bash: "command", read: "path", write: "path, content", edit: "path, oldText, newText", web_search: "query" }[name] || "...";
}
export function toolBindingArgsObj(name, args) {
  // 兼容三种调用形态：
  // ① 位置式 $tools.bash("echo hi") → args=["echo hi"]
  // ② 对象式 $tools.bash({ command }) → args=[{ command }]
  // ③ 宿主直传对象（无 worker 包装）→ args={ command }
  const first = Array.isArray(args) ? args[0] : args;
  if (first !== null && typeof first === "object") {
    if (name === "web_search" && !first.query && first.q) return { ...first, query: first.q };
    return first;
  }
  return { bash: { command: first }, read: { path: first }, write: { path: args?.[0], content: args?.[1] }, edit: { path: args?.[0], oldText: args?.[1], newText: args?.[2] }, web_search: { query: first } }[name] || {};
}

// Keep the call-site explicit: unified chat may continue in a degraded mode,
// while the shared init transaction remains observable and retryable.
async function ensureEngineInit() {
  try {
    await initEngine();
    engineInitError = null;
  } catch (error) {
    engineInitError = error || new Error("engine_init_failed");
    throw engineInitError;
  }
}

// ══ 消息看板：pi 更新 + 能力看板 ══
// 产品版本从唯一来源派生（仓库根 version.json），不再手写常量——
// 手写的那一版实际停在 2.7.1 长达两天，期间发了一整批功能都没动过。
// 发版用 `npm run version:bump <major|minor|patch>`，它会同改所有声明并收 CHANGELOG。
const APP_VERSION = PRODUCT_VERSION;
const CAPABILITIES = [
  { icon: "💬", name: "多模型对话", desc: "deepseek / 小米 mimo / Agnes，思考 + 工具调用" },
  { icon: "🛠", name: "编程工具", desc: "读文件 / 写文件 / 编辑 / 跑命令（与 TUI 同一引擎）" },
  { icon: "🧠", name: "思考块", desc: "reasoning 思考过程内联显示" },
  { icon: "🖼", name: "媒体生成", desc: "配图 / 配音 / 视频，自动落盘到工作空间" },
  { icon: "📦", name: "工作空间", desc: "分类视图（工程/文档/生成物/交付）+ 全屏浏览 + 树状连接线" },
  { icon: "📤", name: "一键交付", desc: "智能文件交付：关键词匹配 + 类型过滤 + 去重，钉钉式文件组" },
  { icon: "📎", name: "文件传输", desc: "断点续传 / 签名下载 / 图片缩略图 / 拖放文件" },
  { icon: "🧠", name: "记忆系统", desc: "固定记忆 + 记忆日志自动沉淀 + 经验库（跨会话长期有效）" },
  { icon: "❤️", name: "情绪引擎", desc: "VAD 三维情绪感知，对话自适应语气与节奏" },
  { icon: "🧬", name: "进化系统", desc: "经验自动归纳加载，越用越懂你的习惯" },
  { icon: "📡", name: "外网分享", desc: "share_project 一键分享，稳定域名 + 自动复制目录" },
  { icon: "🔍", name: "文件搜索", desc: "search_files 按关键词/类型精准定位" },
  { icon: "🌳", name: "会话分支", desc: "分支切换、模板、项目分组、导出" },
  { icon: "🎨", name: "主题系统", desc: "霓虹主题 + 全屏壁纸 + 侧边栏透明" },
  { icon: "👤", name: "人格小语", desc: "直接、有条理、有审美、讨厌机器人味" },
];
// 更新看板缓存：GitHub API 无 token 限流 60 次/时，缓存 6h 缓解 403（限流期不再反复拉取）
const NOTICES_TTL = 6 * 3600 * 1000;
let noticesCacheAt = 0;
// 2026-11-05：公告拉取搬到 chat-notices.mjs
export { handleNotices } from "./chat-notices.mjs";

// ── 聊天媒体交付（2026-11-08）────────────────────────────────────────
// 放在 handleUnifiedChat 外面：出图/出片/工具直传三条入口共用同一条
// "本地存档才算交付"的规矩，函数本身也不用继续膨胀。
// 图片尤其硬：厂商地址随时可能被关，没落盘就不发图（只写一行说明），
// unlocalized 只是排查/统计标记，**不是**可显示状态。
async function localizeChatMediaForDelivery(mr, { writer, effects, runId }) {
  const saved = await saveArtifact(mr);
  if (!saved.local && mr.type === "image") {
    mr.localizeError = saved.reason;
    mr.unlocalized = true;
    console.log(`[元枢] 聊天图片未落盘，不交付: ${saved.reason || ""}`);
    try { writer.push("note", { text: `有一张图没能存到本地（${saved.reason || "下载失败"}），已不展示；原图在厂商侧可能随时失效。` }); } catch {}
    if (mr.__effectKey && effects && runId) {
      try { effects.complete(runId, mr.__effectKey, { ...mr, artifactUrl: "" }); } catch {}
    }
    return false;
  }
  mr.url = saved.url;
  mr.localized = saved.local;
  if (!saved.local) {
    mr.localizeError = saved.reason;
    const kind = mr.type === "video" ? "视频" : mr.type === "audio" ? "配音" : "图片";
    try { writer.push("note", { text: `⚠️ ${kind}已生成，但没能存到本地（${saved.reason}）。当前显示的是外站临时链接，过期后会失效，请尽快下载保存。` }); } catch {}
  }
  if (mr.__effectKey && effects && runId) {
    try { effects.complete(runId, mr.__effectKey, { ...mr, artifactUrl: mr.url }); } catch {}
  }
  return true;
}

// 工具/扩展直传的 media 统一过闸门：视频不是本地就不发播放器（一行说明 + 原链接）；
// 图片远端先 saveArtifact 落盘，落不下来这一条就不进聊天（图片没有远端退路）。
//
// 2026-11-10 P1-4：这里原来是 `void (async () => …)()` 的 fire-and-forget。
// 闸门对远端图片要**下载**；下载一旦晚于 done，图既不显示也不落库——前端
// ChatArea 在 streamRef 已清空时直接 return（finalize 已把它置 null），而落库路径
// 只认 mediaItems（工具直传的图从来没进过这个数组）。现在的约定：
//   · 返回 promise，并登记到本轮 sink.pending；deliverUnifiedMedia 在落库/done 之前等它，
//     顺序固定为「先本地化 → 再落库 → 再 done」；
//   · 下载有 10s 上限（可注入，测试用短超时）。超时按**现有"未落盘"路径**处理——
//     只留一行 note，这一条不进聊天也不落库，整轮照常成功；
//   · 超时后即使下载又回来了也不再发布（note 已经说过不显示，不能自相矛盾）。
const GATED_TOOL_MEDIA_TIMEOUT_MS = 4_000; // 2026-11-11: 10s -> 4s，单张图下载最多拖 4s，别再让 done 干等
let _toolMediaGate = { timeoutMs: GATED_TOOL_MEDIA_TIMEOUT_MS, saveArtifact: null };

/** 测试/嵌入用：注入落盘实现与超时。生产路径不调用，永远走 workspace-api 的 saveArtifact。 */
export function initToolMediaGate({ timeoutMs = 0, saveArtifact = null } = {}) {
  _toolMediaGate = {
    timeoutMs: Number(timeoutMs) > 0 ? Math.floor(Number(timeoutMs)) : GATED_TOOL_MEDIA_TIMEOUT_MS,
    saveArtifact: typeof saveArtifact === "function" ? saveArtifact : null,
  };
}

/** 本轮工具直传媒体的收集器：只有落盘成功的**图片**才进 items（落库用），pending 用来在收尾时等待。 */
export function createToolMediaSink({ wsRoot = "", isDelivered = null, markDelivered = null } = {}) {
  const sink = {
    pending: new Set(),
    items: [],
    keys: new Set(),
    // 返回值只表示"这条没重复、可以直播"。落库只收图片：视频/音频的闸门是同步的
    // （本地才发、远端只留一行说明），不存在"晚到"问题，落库行为保持原样，不扩大改动面。
    // 2026-11-13：去重键换成内容级（同一张图下载成不同文件名也算同一张），见 mediaDedupeKey；
    // isDelivered/markDelivered 让"媒体意图早跑"那条路径和工具直传共用同一份已交付集合。
    accept(m) {
      const key = mediaDedupeKey(m?.url, { wsRoot }) || mediaDeliveryKey(m?.url);
      if (!key || sink.keys.has(key)) return false;
      if (typeof isDelivered === "function" && isDelivered(m?.url)) return false;
      sink.keys.add(key);
      if (typeof markDelivered === "function") markDelivered(m?.url);
      if (String(m?.type || "").toLowerCase() === "image") sink.items.push({ ...m });
      return true;
    },
  };
  return sink;
}

function gateIncomingToolMedia(media, saveArtifact) {
  return gateIncomingMedia(media, { saveArtifact });
}

function gateTimeoutNote(media) {
  const kind = String(media?.type || "").toLowerCase();
  if (kind === "image") return imageUnlocalizedNote("下载超时");
  const label = kind === "video" ? "视频" : kind === "audio" ? "配音" : "文件";
  return `有一条${label}没能及时存到本地（下载超时），已不展示。`;
}

function deliverGatedToolMedia(media, { writer, sink = null } = {}) {
  if (!media?.url) return Promise.resolve(null);
  const saveArtifactImpl = _toolMediaGate.saveArtifact || saveArtifact;
  let timedOut = false;
  const task = (async () => {
    try {
      const gated = await gateIncomingToolMedia(media, saveArtifactImpl);
      if (timedOut) return null;   // 已经按"未落盘"报过了，迟到的图不能再冒出来
      if (gated.media) {
        const accepted = sink ? sink.accept(gated.media) : true;
        if (accepted) try { writer.push("media", gated.media); } catch {}
        return gated.media;
      }
      if (gated.note) try { writer.push("note", { text: gated.note }); } catch {}
      return null;
    } catch { return null; }
  })();
  const guarded = new Promise((resolve) => {
    let timer = null;
    const settle = (value) => { if (timer) { clearTimeout(timer); timer = null; } resolve(value); };
    timer = setTimeout(() => {
      timedOut = true;
      try { writer.push("note", { text: gateTimeoutNote(media) }); } catch {}
      settle(null);
    }, _toolMediaGate.timeoutMs);
    // 不让这个上限把进程吊着（测试/脚本退出时尤其重要）
    if (typeof timer.unref === "function") timer.unref();
    task.then(settle, () => settle(null));
  });
  if (sink) {
    sink.pending.add(guarded);
    guarded.finally(() => sink.pending.delete(guarded));
  }
  return guarded;
}

/** 收尾等待：本轮所有工具直传下载落定（超时的那条由定时器兜底，绝不会无限等）。 */
// 2026-11-11：工具直传媒体**不能无限期拖住 done**。
// 手机端反馈"字都出完了，状态还转好久"——根因是收尾在 done 前 await 媒体落盘（单张最多 10s）。
// 现在给 drain 一个硬上限：到点就放 done 先走，媒体晚到最多不显示（有 note），不让用户干等。
const TOOL_MEDIA_DRAIN_MS = 1500;
async function drainToolMediaSink(sink, ms = TOOL_MEDIA_DRAIN_MS) {
  if (!sink || !sink.pending?.size) return { drained: true, waited: 0 };
  const started = Date.now();
  let timer = null;
  const all = (async () => { while (sink.pending.size) await Promise.all([...sink.pending]); return { drained: true }; })();
  const capped = await Promise.race([
    all,
    new Promise((resolve) => { timer = setTimeout(() => resolve({ drained: false }), ms); }),
  ]);
  if (timer) clearTimeout(timer);
  const waited = Date.now() - started;
  if (!capped.drained) console.warn(`[media] 工具直传媒体 ${ms}ms 内没落盘，done 先走（图可能不显示）`);
  return { ...capped, waited };
}

export async function handleUnifiedChat(res, entry, message, sessionId, params, signal, writer, thinkOn, taskKey, modelOverride = null, sandboxAskFactory = null, runContext = null) {
  const emotionInput = runContext?.emotionInput || { turnId: crypto.randomUUID(), message };
  const creativeClarification = runContext?.creativeClarification === true;
  const promptMessage = creativeClarification ? buildCreativeIntentPrompt(message) : message;
  let engineInitError = null;
  try { await ensureEngineInit(); } catch (e) { engineInitError = e || new Error("engine_init_failed"); }
  const taskId = taskKey || sessionId;
  // 复读基准必须在**开跑前**取（2026-09-16 修首轮误判）：本轮回复可能中途就落盘，
  // 事后读文件会拿自己跟自己比 → 全新会话首轮必判复读 → 静默换模型重写。
  const replyBaseline = (() => {
    try { return lastAssistantReply({ sessionFile: entry?.sm?.sessionFile, tree: entry?.sm?.getTree?.() }); } catch { return null; }
  })();
  // 兕底通道用安全模型（opencode-go 429 标记期间避开）；用户显式选中的非原生模型优先（2026-08-29 修复：
  // 之前无论选什么都用 pickFallbackDefault，导致选中 hy4-preview/claude-relay 等被静默换成商汤）
  let chatModel = pickFallbackDefault();
  try {
    const _auth = _readJsonFile(_authPath);
    const requested = modelOverride && (_getModelList().find(m => m.provider === modelOverride.provider && m.id === modelOverride.id) || modelOverride);
    if (isLiveText(requested) && _auth[requested.provider]?.key) chatModel = requested;
    else {
      const auto = routeForAuto(message, sessionId, { forceAuto: isAutoModel(entry?.modelKey) });
      if (auto?.model) chatModel = auto.model;
    }
  } catch {}
  writer = writer || createSseWriter(res);
  if (!chatModel) throw new Error("没有可用的文本模型，请检查模型能力、额度或冷却状态。");
  const requestedModel = entry.modelKey?.id && entry.modelKey.id !== 'auto' ? { provider: entry.modelKey.provider, id: entry.modelKey.id } : (modelOverride ? { provider: modelOverride.provider, id: modelOverride.id } : null);
  let switchedModel = null;
  // 2026-10-25：每日 token 预算的**执行点**。此前只有 GET /api/budget/today 在算数，
  // 没有任何一处据此改行为——记忆里那句"硬超 2 倍直接 429、x-yuanshu-skip-budget 绕过"
  // 在代码里根本不存在。这里按过预算的档位换到更便宜的文本模型，并当场说明换成了谁：
  // 不静默、不硬停（用户要的是"花钱有度"，不是被拦住干不了活）。
  try {
    const { checkBudget } = await import("./token-budget.mjs");
    const bud = checkBudget(_cwd);
    const userPicked = !!(entry.modelKey?.id && entry.modelKey.id !== "auto");
    if (bud.budget?.downgrade !== false && bud.level !== "ok" && !userPicked && !engineInitError && chatModel) {
      const alt = pickBudgetDowngrade(chatModel);
      const pct = Math.round((Number(bud.ratio) || 0) * 100);
      if (alt) {
        switchedModel = { provider: alt.provider, id: alt.id, sameModel: false, reason: `今日 token 已用 ${pct}%，自动换更便宜的模型` };
        chatModel = alt;
        try { writer.push("note", { code: "budget_downgrade", text: `今日 token 已用 ${pct}%（预算 ${bud.budget.dailyTokens.toLocaleString()}），本轮自动换到更便宜的 ${alt.provider}/${alt.id}。` }); } catch {}
      } else {
        try { writer.push("note", { code: "budget_no_cheaper", text: `今日 token 已用 ${pct}%，但没有更便宜且可用的文本模型，继续用当前模型。` }); } catch {}
      }
    }
  } catch {}
  try { writer.push("model_selected", { model: { provider: chatModel?.provider, id: chatModel?.id }, requestedModel }); } catch {}
  if (engineInitError) {
    try { writer.push("note", { code: "engine_init_failed", text: `engine_init_failed：引擎初始化失败，本次降级运行（${engineInitError.message}）。` }); } catch {}
  }
  // The server may provide a UI-backed approval seam. Without one, sandbox
  // escalation remains fail-closed and is explicitly observable.
  let approvalAsk = sandboxAskFactory
    ? await sandboxAskFactory({ writer, sessionId, taskId })
    : (_createSandboxAsk ? await _createSandboxAsk({ writer, sessionId, taskId }) : null);
  if (typeof approvalAsk !== "function") approvalAsk = async (name, args, note) => {
    console.log(`[sandbox-approval] 兑底通道升级请求拒绝(fail-closed): ${name} ${JSON.stringify(args || {}).slice(0, 120)} ${note || ""}`);
    return "rejected";
  };
  let collected = "", turnToolFailures = 0; // 本轮工具失败数：工具事件与收轮关系共用
  let turnFailuresLedgered = 0;              // 本轮已进失败台账的条数（只数真正落账的，封顶用）
  let genomeAdvanced = false;               // 收轮可能走多个 return 分支，基因只推进一次
  // 反模式自动检测（2026-11-09）：本轮工具事件攒在这里，收轮时判三类可机械判定的坑。
  // 只写 记忆/运行时/反模式命中.jsonl；不改回复、不拦动作，任何异常都吞掉。
  const antiPatternEvents = [];
  let antiPatternScanned = false;
  // 正向账本（2026-11-10）：本轮客观信号攒在这里，收轮统一记一条。
  //   turnGate        = 本轮最后一次 delivery_check 工具自己返回的判定（judgeRun 的结果，只认 GREEN）；
  //   turnChangedFiles= 本轮写类工具真的碰过的路径（交付门同一份 CHANGE_TOOLS 定义）；
  //   *Seq            = 事件顺序，只认"最后一次改动之后"的交付门判定（防止早判 GREEN、后面又改）；
  //   praiseLedgerDone= 收轮可能走多个 return 分支，账本每轮只记一次（账本内部还有硬上限兜底）。
  let turnGate = null;
  const turnChangedFiles = [];
  let turnSeq = 0, turnGateSeq = 0, lastChangeSeq = 0;
  let praiseLedgerDone = false;
  const scanTurnAntiPatterns = () => {
    if (antiPatternScanned) return;
    antiPatternScanned = true;
    if (!_cwd) return;
    const hits = detectViolations(antiPatternEvents);
    // 空头承诺只在"整轮一个工具都没调"时判：这里拿不到本轮分段的 assistant 文本，
    // 硬判会把"先说、后做"的真执行误伤成空头承诺——宁可漏，不可误。
    if (!antiPatternEvents.length && collected) {
      for (const h of detectViolations([{ at: new Date().toISOString(), type: "assistant", text: collected }])) {
        if (h.id === "AP-006") hits.push(h);
      }
    }
    for (const hit of hits) {
      try { recordViolation(_cwd, hit); } catch {}
    }
  };
  // 2026-11-10 P0-3：收轮收尾只跑一次。收轮可能走多个 return 分支，外面还包了 try/finally 兜底，
  // 没有这个标记时 endYuanshuEmotion / 关系记账会跟着重复跑（情绪事件与关系次数都会翻倍）。
  let emotionFinished = false;
  const finishEmotion = () => {
    if (emotionFinished) return;
    emotionFinished = true;
    // 2026-11-10 P1：整段收尾投进队列（调用方不再 await）；关系→基因→成长→账本/审计顺序由任务内部+FIFO 保证。
    // sync 回退由 dispatchCloseout 直接执行（旧行为），async 默认入队。缩进保持原样，减少 diff。
    const queued = getCloseoutMode() !== "sync";
    const runCloseout = () => {
      const closeoutStartedAt = Date.now();
      const writeBefore = jsonWriteStats();
    try { endYuanshuEmotion(sessionId || "new", emotionInput.message, collected, writer); } catch (e) { warnCloseoutStage("情绪/感受", e); }
    // 2026-11-10 P1-3：本轮工具事件攒在内存里的潮汐，收尾一次落盘（进程退出钩子里还有一次兜底）。
    try { flushTideBuffer(); } catch (e) { warnCloseoutStage("情绪潮汐", e); }
    try { scanTurnAntiPatterns(); } catch {}
    // turn_end → 关系层（2026-11-10 P0-1）：不再拿"工具非零退出"当负向——
    // exit≠0 太常见（grep 没命中/探路命令），旧逻辑四次就把 trust 打到 0.0144。
    // 现在只认两类明确证据：用户原话明确不满、或同一命令本轮失败 ≥3 次；其余 neutral（只计次数）。
    try {
      if (collected && !/^eval-/.test(String(sessionId || ""))) {
        // 2026-11-29：以前把 turnToolFailures 当 repeatedFailures 传——那是本轮**所有**工具失败的总数，
        // 不是"同一条命令"的次数，探路失败 3 次就判负，关系分被扣到 0。改按工具事件逐条命令计。
        const verdict = judgeTurnKind({ userText: message, toolEvents: antiPatternEvents });
        recordInteraction({ kind: verdict.kind, note: verdict.note || (verdict.kind === "negative" ? verdict.reason : "") });
        // 2026-12-01：做成一次的多步任务 → 记成「技能候选」（零 token，只落一行 jsonl；起草/安装要用户在面板点）。
        if (_cwd) {
          const sc = recordSkillCandidate(_cwd, { userText: message, toolEvents: antiPatternEvents, reply: collected, sessionId, verdictKind: verdict.kind });
          if (sc.recorded) console.log(`[技能候选] 记一条 ${sc.candidate.id}：${String(message || "").slice(0, 30)}`);
        }
      }
    } catch (e) { warnCloseoutStage("关系", e); }
    // turn_end → 基因层：读刚更新的 relationship（亲密/信任）+ 本轮失败数 + 距上次对话时长。
    // turn_end → 成长层（同一处）：5 维按已有台账推进；本轮红线拦截次数从基因层结算拿。
    // 任何异常都吞掉：基因/成长读错了不该让这一轮回复失败。
    try {
      if (!genomeAdvanced && !/^eval-/.test(String(sessionId || ""))) {
        genomeAdvanced = true;
        let guardBlocks = 0;
        try { guardBlocks = Number(advanceGenomeTurn({ toolFailures: turnToolFailures })?.guardBlocks) || 0; } catch {}
        try { advanceGrowthTurn(null, { reason: "对话轮末", guardBlocks }); } catch {}
      }
    } catch (e) { warnCloseoutStage("基因/成长", e); }
    // turn_end → 正向账本（2026-11-10）：只接本轮客观信号，每轮最多 1 条（recordFromTurn 内部硬上限）。
    // 信号来源：交付门（delivery_check 的 judgeRun 回执，只认 GREEN 且有实际改动）+ 失败后重试成功
    // （同一命令先 fail 后 ok 的工具事件序列）+ 用户原话（judgePraise 保守判定）。
    // 上一轮主动提醒是否被照做拿不到客观证据 → followUp 不传，不猜。
    // 任何异常吞掉：账本读/写失败绝不能影响这一轮回复收尾。
    try {
      if (!praiseLedgerDone && collected && _cwd && !/^eval-/.test(String(sessionId || ""))) {
        praiseLedgerDone = true;
        // 2026-11-10 P1-2：纯聊天轮不碰文件 → scene 只来自 turnChangedFiles 会为空，
        // 账本按「没写清夸的是哪件事」拒记（30 轮实测 0 条）。回落成用户原话前 40 字：
        // 有原话就能锚定；账本侧的「太泛不记 / 没证据不记」门槛一条都不放宽。
        const userSnippet = String(emotionInput.message || "").replace(/\s+/g, " ").trim().slice(0, 40);
        const scene = turnChangedFiles.length
          ? `改动了 ${turnChangedFiles.slice(0, 2).join("、")}`
          : (userSnippet ? `用户原话：${userSnippet}` : "");
        const settled = recordFromTurn({
          wsRoot: _cwd,
          userText: String(emotionInput.message || ""),
          gate: turnGate && turnChangedFiles.length && turnGateSeq > lastChangeSeq
            ? { ...turnGate, files: [...turnChangedFiles] }
            : null,
          retry: retryFromToolEvents(antiPatternEvents),
          followUp: undefined,
          scene,
        });
        for (const rec of settled.recorded || []) {
          console.log(`[正向账本] 记一条 ${rec.entry?.kind || "?"}：${String(rec.entry?.what || "").slice(0, 40)}${rec.merged ? "（合并）" : ""}`);
        }
      }
    } catch (e) { warnCloseoutStage("正向账本", e); }
      // 每轮一条观测：收尾耗时 + 写盘次数/空写跳过数（"卡一下"到底卡在哪，不用再猜）。
      // 每段收尾自带 try/catch，这里不需要再包一层；真有意外的异常由队列兜底记录。
      recordCloseoutTiming({ sessionId, startedAt: closeoutStartedAt, before: writeBefore, queued });
    };
    dispatchCloseout(runCloseout);
  };
  // 收轮 done 只发一次（2026-11-10 P0-3）：媒体/半截/错误三条路径都可能提前收尾，
  // 重复 done 会让前端把同一轮当两次"完成"处理。成功路径仍直写 writer.push("done")，
  // 保证「最终落库之后才广播 done」的源码契约还能被静态测试认出来。
  let donePushed = false;
  // 2026-11-13：最终正文也只推一段。错误/半截/成功三条路径都走这个标记，
  // 已流式推过的内容绝不整段重推（用户端的"文字重复"）。
  let finalDeltaPushed = false;
  const pushDone = (data) => {
    if (donePushed) return;
    donePushed = true;
    try { writer.push("done", data); } catch {}
  };
  // 2026-11-10 P0-3：整段主体收进 try/finally。上游断流、工具/收尾抛错等任何异常路径，
  // 也必须跑到 finishEmotion()——否则这一轮的关系/基因/成长全停更（之前抛错时一次都不跑）。
  // finishEmotion 自带一次性标记：正常 return 的路径已经跑过，finally 再次调用只是 no-op。
  // 为了不制造几百行的缩进 diff，try 内的代码保持原缩进；finally 只做收尾，不改任何 return 语义。
  try {
  // 规划和正常对话共用落库入口；提前初始化，避免规划提前收尾时元数据异常导致正文丢失。
  const turnUsage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  const metadataFor = result => ({ model: result?.usedModel, requestedModel, switchedModel, engine: 'yuanshu', usage: (turnUsage.input || turnUsage.output) ? { ...turnUsage } : null });
  touchTask(taskId, { stage: "处理中" });
  let hist = [];
  let savedEntries = [];
  try {
    const file = entry.sm.sessionFile;
    if (file && fs.existsSync(file)) {
      savedEntries = readEntriesFromFile(file);
      // 2026-11-10 P0-2：主通道此前没传 leafId，分支会话里会拿到"文件最后 20 条"（可能是另一支）。
      // 与 server.mjs 的 pi 臂/消息接口对齐：优先取当前分支叶子。
      const leaf = (() => { try { return entry?.sm?.getLeafId?.() || resolveLeafId(savedEntries) || undefined; } catch { return undefined; } })();
      hist = extractMessages(savedEntries, leaf).slice(-20).map(stripStoredWechatRules);
    }
  } catch {}
  // Paused replies and tool traces follow the user message. Inspect the full
  // saved turn, not just the last projected message or the last 20 entries.
  const persistedTurn = resumePersistenceState(savedEntries, message, runContext?.resume);
  // ══ 2026-11-13 重复问题 P0：一轮只落一条 assistant 正文 ══
  // 收轮有成功/错误/暂停/半截多个 return 分支，每个分支都会写一次正文；而 persistTrace 又会先把
  // "工具轮里的正文"（assistant + toolCall 那一块）写进会话。截断重试、执行预算暂停时，result.text
  // 恰好就是轨迹里那段（lastPartialAssistantText）→ 同一段正文落两条，刷新后屏幕上是"文字重复"。
  // 两道闸：① 本轮只允许一次正文落库；② 轨迹已写过的正文不再整段重写，只保留后加的那截（如暂停说明）。
  let assistantBodyPersisted = false;
  const tracedAssistantBodies = new Set();
  const rememberTraced = (history) => {
    try {
      const list = Array.isArray(history) ? history : [];
      // 只认本轮（最后一条 user 之后）的轨迹，别拿上一轮的回答前缀误吞本轮正文。
      let from = 0;
      for (let i = list.length - 1; i >= 0; i--) if (list[i]?.role === "user" && !list[i]._supplement) { from = i + 1; break; }
      for (const m of list.slice(from)) {
        if (m?.role !== "assistant" || !Array.isArray(m.tool_calls) || !m.tool_calls.length) continue;
        if (typeof m.content === "string" && m.content.trim()) tracedAssistantBodies.add(m.content.trim());
      }
    } catch {}
  };
  /** 返回本次该落盘的正文（可能是去掉重复前缀后的尾巴，也可能空串只落媒体）；null = 本轮已落过。 */
  function claimAssistantBody(text) {
    if (assistantBodyPersisted) return null;
    assistantBodyPersisted = true;
    const raw = String(text ?? "");
    const body = raw.trim();
    if (!body) return raw;
    for (const traced of tracedAssistantBodies) {
      if (body === traced) return "";
      if (body.startsWith(traced) && body.length > traced.length) return body.slice(traced.length).trim();
    }
    return raw;
  }
  const persistTrace = history => {
    // 已暂缓的派发承诺也不能借中间 tool_calls 的正文重新出现在历史中。
    if (deferImageText()) history = history.map(m =>
      m.role === "assistant" && m.tool_calls?.length && claimsImageWork(m.content) ? { ...m, content: null } : m);
    rememberTraced(history);
    return persistYuanshuToolTrace(entry.sm, history, persistedTurn);
  };
  let userPersisted = persistedTurn.userPersisted;
  const persistUser = () => {
    if (userPersisted) return;
    persistYuanshuUser(entry.sm, message);
    userPersisted = true;
  };
  try { persistUser(); } catch {}
  // 新消息的正文 Markdown 外链图：落库/广播前先归档（下载→生成物/图片/…→改本地地址）。
  // 这是与读路径同一个归档器；单条最多 3 张，失败/超限只留一行文字，绝不把厂商地址发出去。
  const localizeAssistantText = async (value) => {
    try {
      return (await localizeAssistantMarkdown(value, { wsRoot: _cwd, saveArtifact })).text;
    } catch {
      // 极端兜底：归档器本身不该抛；万一抛了，也用只读缓存的同步版把远端地址挡住。
      try { return typeof value === "string" ? localizeMarkdownImagesCached(value, { wsRoot: _cwd }) : value; } catch { return value; }
    }
  };
  const steeringTake = typeof runContext?.steering?.take === "function" ? () => runContext.steering.take() : null;
  const steeringNote = text => writer.push("note", { text: `收到插话，下一步按它调整：${String(text).slice(0, 120)}` });
  // 2026-10-28：默认不抢跑——让模型自己调工具；只有 出图.json {"direct":true} 才自动出图
  const wsRootForMedia = String(_cwd || ".");   // handleUnifiedChat 没有 opts 参数；工作区用模块级 _cwd
  const isPlanLock = !!entry.planPending;
  const canGenerate = !creativeClarification && !isPlanLock;
  const selectedImages = canGenerate ? imageModelRequests(message, _getModelList()) : [];
  const multipleModels = canGenerate && (requestsMultipleModels(message) || selectedImages.length > 1);
  const detected = canGenerate ? detectMediaIntents(message, { multiImage: multipleModels }) : [];
  const multiImage = multipleModels && detected.some(i => i.type === "image");
  const pureImage = canGenerate && isPureImageRequest(message, { multiImage });
  const mediaIntents = canGenerate && !multiImage && directMediaMode(wsRootForMedia) ? detected : [];
  const imageIntent = mediaIntents.some(i => i.type === "image");
  const videoIntent = mediaIntents.some(i => i.type === "video");
  // 2026-10-28：只有"宿主抢跑"模式才跳过工具（那时不需要她调）；
  // 她驱动时必须给她工具——否则她只能把工具调用写成 ｜｜DSML｜｜ 文本吐出来（真机见过）。
  const skipTools = creativeClarification || (imageIntent && pureImage);
  const imageCalls = new Map();
  const deferImageText = () => (pureImage && !imageIntent) || imageCalls.size > 1;
  const mediaPrompt = extractMediaPrompt(message, { wsRoot: wsRootForMedia });
  const runMediaEffect = async (intent, index) => {
    const effectStore = runContext?.effects;
    const runId = runContext?.runId;
    const observations = { requestText: emotionInput.message || message };
    if (!effectStore || !runId) return generateMediaAsync(intent, mediaPrompt, observations);
    const key = canonicalStepKey(`media:${intent.type}`, { intent, prompt: mediaPrompt }, { turn: 0, index });
    const reservation = effectStore.begin(runId, key, {
      toolName: `media:${intent.type}`,
      argsHash: hashArgs({ intent, prompt: mediaPrompt }),
      ordinal: index,
      turn: 0,
      attempt: runContext?.attempt,
      replayPolicy: "never",
    });
    if (reservation.action === "reuse") return { ...(reservation.result || {}), __effectReused: true };
    if (reservation.action === "blocked") {
      return { type: intent.type === "tts" ? "audio" : intent.type, error: "上次媒体任务状态不确定，请确认上游任务后再重试", uncertain: true };
    }
    try {
      const result = await generateMediaAsync(intent, mediaPrompt, observations);
      const decorated = result
        ? { ...result, __effectKey: key }
        : { type: intent.type === "tts" ? "audio" : intent.type, error: "媒体模型未返回结果", __effectKey: key };
      effectStore.complete(runId, key, decorated);
      return decorated;
    } catch (error) {
      effectStore.markUncertain(runId, key, String(error?.message || error));
      return { type: intent.type === "tts" ? "audio" : intent.type, error: String(error?.message || error), uncertain: true };
    }
  };
  const mediaPromise = mediaIntents.length
    ? Promise.all(mediaIntents.map((it, index) => runMediaEffect(it, index)))
    : Promise.resolve([]);
  let mediaItems = [];
  let mediaFlushing = null;
  // 2026-11-13：三条投递路径（媒体意图早跑 / 工具直传 / 统一收尾）共用一份"已交付"集合。
  // 键优先用内容级（同一张图下载成不同文件名也是同一张），取不到字节时退回 URL 级。
  const deliveredMediaKeys = new Set(persistedTurn.mediaKeys);
  const mediaKeyOf = (url) => mediaDedupeKey(url, { wsRoot: _cwd }) || mediaDeliveryKey(url);
  const mediaAlreadyDelivered = (url) => {
    const key = mediaKeyOf(url);
    return !!key && deliveredMediaKeys.has(key);
  };
  const markMediaDelivered = (url) => {
    const key = mediaKeyOf(url);
    if (key) deliveredMediaKeys.add(key);
    const urlKey = mediaDeliveryKey(url);
    if (urlKey) deliveredMediaKeys.add(urlKey);
  };
  // P1-4：工具直传的媒体（下载完才算数）也进本轮落库清单，收尾前等它落定。
  const toolMediaSink = createToolMediaSink({
    wsRoot: _cwd,
    isDelivered: mediaAlreadyDelivered,
    markDelivered: markMediaDelivered,
  });
  function mergeToolMediaIntoTurn() {
    if (!toolMediaSink.items.length) return;
    // 2026-11-13：内容级去重。早跑那条用的是"下载后的本地地址"，工具直传又下一次生成新文件名，
    // 只比 URL 会把同一张图当两张 → 这里两边都换算成内容键。
    const seen = new Set(mediaItems.map((m) => mediaKeyOf(m?.url)));
    for (const m of toolMediaSink.items) {
      const key = mediaKeyOf(m?.url);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      mediaItems.push(m);
    }
  }
  async function deliverUnifiedMedia() {
    if (!mediaFlushing) {
      mediaFlushing = (async () => {
        const results = await Promise.resolve(mediaPromise).catch((e) => {
          try { writer.push("note", { text: `出图未成功：${explainMediaError(e)}。思考和工具不受影响。` }); } catch {}
          return [];
        });
        const items = [];
        for (const mr of results || []) {
          if (!mr) continue;
          if (mr.error && !mr.url) {
            const kind = mr.type === "video" ? "视频模型这次没出成片" : mr.type === "audio" ? "配音这次没出成" : "图像模型这次没出成图";
            try { writer.push("note", { text: `${kind}：${mr.error}` }); } catch {}
            continue;
          }
          if (!mr.url) continue;
          if (mr.artifactUrl) { mr.url = mr.artifactUrl; mr.localized = true; }
          else if (!(await localizeChatMediaForDelivery(mr, { writer, effects: runContext?.effects, runId: runContext?.runId }))) {
            continue;   // 图片没落盘：不发图，只留说明（见 localizeChatMediaForDelivery）
          }
          // 同一远程地址、同一已落盘路径、**或同一份内容**只交付一次：
          // 三条投递路径各自下载会生成不同文件名，只比 URL 挡不住重复（见 mediaContentKey）。
          const deliveryKey = mediaDeliveryKey(mr.url);
          const contentKey = mediaDedupeKey(mr.url, { wsRoot: _cwd }) || deliveryKey;
          if ((deliveryKey && deliveredMediaKeys.has(deliveryKey)) || (contentKey && deliveredMediaKeys.has(contentKey))) continue;
          if (deliveryKey) deliveredMediaKeys.add(deliveryKey);
          if (contentKey) deliveredMediaKeys.add(contentKey);
          const clean = { ...mr };
          delete clean.__effectKey;
          delete clean.__effectReused;
          delete clean.artifactUrl;
          try { writer.push("media", clean); } catch {}
          items.push(clean);
        }
        mediaItems = items;
        return items;
      })();
    }
    await mediaFlushing.catch(() => []);
    // P1-4：先本地化（等下载落盘）再落库再 done。这一步放在 memo 之外，
    // 否则媒体意图那条早跑的 flush 已 resolve，收尾时就不会再等晚到的工具直传图。
    await drainToolMediaSink(toolMediaSink);
    mergeToolMediaIntoTurn();
    return mediaItems;
  }
  const mediaDelivered = mediaIntents.length
    ? mediaPromise.then(() => deliverUnifiedMedia())
    : Promise.resolve([]);
  void mediaDelivered;
  if (imageIntent) {
    try { writer.push("note", { text: "图像模型正在出图，完成后会显示在对话里。" }); } catch {}
  }
  if (videoIntent) {
    try { writer.push("note", { text: "视频模型正在出片，完成后会显示在对话里。" }); } catch {}
  }
  const toolStartedAt = new Map();
  let toolStarted = false;
  const onToolStart = (id, name, args, context = {}) => { toolStarted = true; toolStartedAt.set(id, Date.now()); touchTask(taskId, { stage: "执行工具", toolName: name }); writer.push("tool", { name, args, id, effectKey: context.effectKey || null, turn: context.turn ?? null, ordinal: context.ordinal ?? null, argsHash: context.argsHash || null }); };
  const onToolEnd = (id, name, args, out, context = {}) => {
    if (name === "generate_image") imageCalls.set(id, imageCallReceipt(args, out));
    touchTask(taskId, { stage: "工具完成", toolName: name });
    const text = out?.text || "";
    // 反模式检测采样：只留工具名/参数/成败（不落输出正文），收轮统一判定。
    try { antiPatternEvents.push({ at: new Date().toISOString(), type: "tool", name, args, ok: out?.isError !== true, error: out?.isError ? text.slice(0, 200) : "" }); } catch {}
    const startedAt = toolStartedAt.get(id);
    toolStartedAt.delete(id);
    try { recordUse("tool", name, { ok: out?.isError !== true, ms: startedAt ? Date.now() - startedAt : null }); } catch {}
    writer.push("tool_end", { name, id, durationMs: startedAt ? Date.now() - startedAt : null, effectKey: context.effectKey || null, turn: context.turn ?? null, ordinal: context.ordinal ?? null, isError: out?.isError === true, uncertain: out?.uncertain === true, reused: out?.reused === true, output: text.slice(0, 2000) });
    // 事件驱动情绪（2026-11-09）：工具成败必须落在情绪上；旁路信号，异常一律吞掉。
    try {
      const failed = out?.isError === true;
      if (failed) turnToolFailures += 1;
      applyEvent(failed ? "tool_fail" : "success", { sessionId: sessionId || "new", intensity: failed ? 1 : 0.7, note: `${name}${failed ? " 失败" : " 成功"}`, source: "tool" });
      // 2026-11-14：工具硬失败（超时 / verify_check 断言未过 / 执行器异常）也进失败台账。
      // 以前台账只有 patch / gate / manual 三个写入口，工具超时压根没地方落账——
      // 于是 10-28 之后台账看着像"没有新失败"，其实天天在超时。单轮封顶防刷屏。
      if (failed && turnFailuresLedgered < TOOL_FAILURE_TURN_CAP) {
        try {
          const noted = recordToolFailure({ wsRoot: _wsRoot || _cwd, name, out, args, sessionId });
          if (noted?.ok && !noted?.skipped) turnFailuresLedgered += 1;
        } catch {}
      }
    } catch {}
    const media = explicitToolMedia(out, { id, name });
    if (media?.url) deliverGatedToolMedia(media, { writer, sink: toolMediaSink });
    // 正向账本采样（2026-11-10）：交付门回执 + 写类工具碰过的路径，都是工具事件的客观回执。
    // 只留判定/路径，不碰输出正文；解析失败就当没这个信号。
    try {
      const seq = (turnSeq += 1);
      if (name === "delivery_check" && out?.isError !== true) {
        const verdict = JSON.parse(text);
        if (verdict && typeof verdict === "object" && verdict.verdict) {
          turnGate = {
            verdict: String(verdict.verdict).toUpperCase(),
            summary: String(verdict.summary || ""),
            reasons: Array.isArray(verdict.reasons) ? verdict.reasons.slice(0, 5).map(String) : [],
            runId: String(runContext?.runId || ""),
          };
          turnGateSeq = seq;
        }
      }
      if (out?.isError !== true && CHANGE_TOOLS.has(name)) {
        const file = String(args?.path || args?.file || "").trim();
        if (file && !turnChangedFiles.includes(file)) {
          turnChangedFiles.push(file);
          if (turnChangedFiles.length > 8) turnChangedFiles.shift();
        }
        lastChangeSeq = seq;
      }
    } catch {}
  };
  const onCheckpoint = createRunCheckpointWriter(writer, runContext);
  const modelHistory = creativeClarification ? [] : hist;
  const userPrompt = canGenerate ? mediaAwarePrompt(promptMessage, [], { herDriven: !mediaIntents.length, multiImage }) : promptMessage;
  let history = [...formatSessionHistory(modelHistory, { carryReasoning: carriesReasoningDuty(chatModel) }), { role: "user", content: userPrompt }];
  // Untrusted source material stays below system instructions and separate from the user's request.
  if (runContext?.knowledgeContext && !creativeClarification) history.splice(history.length - 1, 0, { role: 'user', content: runContext.knowledgeContext });
  if (!creativeClarification && shouldInjectFullMemory(message)) setLastUserQuery(message);
  bindTodoSession(sessionId);
  bindWorkmemSession(sessionId);
  const sections = assembleYuanshuSystem({
    message: promptMessage,
    skills: rankSkills(loadSkillIndex()),
    experience: loadExperienceIndex(),
    fullMemory: !creativeClarification && shouldInjectFullMemory(message) ? loadMemory() : [],
    todos: creativeClarification ? "" : formatTodoPrompt(sessionId),
    hist: modelHistory,
    rules: loadProjectRules(),
    // AIBody 运行协调：模式策略 + 状态提供者摘要。
    // 之前这份 directive 只传给了子智能体（executionContext.aibodyContext），
    // **主角色根本收不到**——而 directiveFor 里那些话（母体协调身份/记忆/角色治理）
    // 恰恰是写给主角色的。runtime 段本来就存在，只是一直没人往里传。
    runtime: runContext?.aibodyContext?.strategy || "",
    task: thinkOn ? "你可以调用 think 工具，在动手之前写下你的分析过程（理解、步骤、计划、可能的坑）。写完后再执行任务。think 的内容仅供调试，不展示给用户，可以放心写。" : "",
  }, gateway?.registry, { engine: 'yuanshu', wsRoot: _cwd, now: new Date(), model: chatModel, sessionId, message, owner: runContext?.outreachOwner === true, cwd: _cwd, surface: runContext?.surface || "", rhythm: readActivityRhythm(_cwd, { now: new Date(), sessionDir: _sessionDir }), since: lastTalkAt(sessionId), sessionStart: sessionStartedAt(hist) });
  history = prependAssembledSystem(history, sections);
  history = beginYuanshuEmotion(sessionId || "new", emotionInput.message, history, emotionInput);
  history = (await compactKeepArchive(history, (h) => maybeCompactHistory(h, chatModel))).view;
  // Plan 模式（unifiedChat 兕底路径）：工具定义层过滤为只读（read/web_search）——模型只能请求只读工具，无写路径
  // 注意：thinkOn=false 时 toolDefs 为 undefined（unifiedChat 内部才默认 UNIFIED_TOOLS），必须显式构建只读集，否则拦截被短路
  const toolDefs = thinkOn && _THINK_TOOL ? [..._unifiedTools, _THINK_TOOL] : (thinkOn ? _unifiedTools : undefined);
  // 只读规划也可能被插话暂停，必须在进入该分支前初始化共享收尾状态。
  let imageReport = null;
  const mediaForHistory = () => imageReport ? mediaWithReport(imageCalls, mediaItems) : mediaItems;
  if (isPlanLock && !creativeClarification) {
    const base = toolDefs || _unifiedTools;
    const locked = base.filter(t => t.function?.name === "read" || t.function?.name === "web_search");
    writer.push("note", { text: "🔒 规划模式（工具级只读）· 批准后恢复写/执行" });
    console.log(`[plan] unifiedChat 工具级只读生效 → ${locked.map(t => t.function.name).join(", ")}`);
    return await runLockedChat(locked);
  }
  async function runLockedChat(locked) {
    // history 末条已是 handleChat 改写后的规划指令消息（含需求），直接复用；只传只读工具定义
    const result = await unifiedChat(chatModel, history, { executionBudgetMs: runContext?.executionBudgetMs, executionDeadlineAt: runContext?.executionDeadlineAt, onTool: onToolStart, onToolEnd, onCheckpoint, params, signal, supplements: runContext?.steering, takeSteering: steeringTake, onSteer: steeringNote, tools: locked, sandboxMode: "read-only", sandboxWsRoot: _cwd, sandboxAsk: approvalAsk, effects: runContext?.effects, resumeSnapshot: runContext?.resume ? runContext.checkpoint?.historySnapshot : null, resumeCheckpointKind: runContext?.resume ? runContext.checkpoint?.checkpointKind : null, resumeToolPlan: runContext?.resume && runContext.checkpoint?.checkpointKind === "tool_plan" ? runContext.checkpoint?.toolPlan : null, executionContext: { runId: runContext?.runId, executionIdentity: runContext?.executionIdentity, sessionId: runContext?.sessionId, attempt: runContext?.attempt, onEvent: runContext?.onEvent, aibodyContext: runContext?.aibodyContext, history } });
    if (!result || result.error) {
      clearTask(taskId, "error"); writer.push("error", { message: result?.error || "模型未返回内容" }); finishEmotion(); return;
    }
    if (result?.aborted || signal?.aborted) {
      try {
        persistUser();
        const body = claimAssistantBody(abortedAssistantText(result));
        if (body !== null) await persistYuanshuAssistantLocalized(entry.sm, body, [], metadataFor(result), { wsRoot: _cwd, saveArtifact });
      } catch {}
      collected = abortedAssistantText(result);
      clearTask(taskId, "aborted"); finishEmotion(); return;
    }
    if (result?.paused) { await finishPausedChat(result); return; }
    const text = await localizeAssistantText(result.text);
    if (!text) { writer.push("error", { message: "模型未返回内容" }); finishEmotion(); return; }
    try {
      persistTrace(result.history || []);
      const body = claimAssistantBody(text);
      if (body !== null) persistYuanshuAssistant(entry.sm, body, [], metadataFor(result));
    } catch {}
    if (entry.agent) { try { entry.agent.dispose(); } catch {} entry.agent = null; }
    if (result.think) { writer.push("think", { text: result.think }); writer.push("think_end", {}); }
    writer.push("delta", { text });
    writer.push("done", { sessionId, model: result.usedModel, requestedModel });
    collected = text;
    clearTask(taskId, "done");
    settleTurnMemory({ sessionId: sessionId || "new", user: emotionInput.message, assistant: text, executionIdentity: runContext?.executionIdentity, model: result.usedModel }); // 自循环沉淀，fire-and-forget
    finishEmotion();
  }
  async function finishPausedChat(result) {
    await deliverUnifiedMedia();
    persistUser();
    persistTrace(result.history || []);
    const pausedText = await localizeAssistantText(imageReport?.text || result.text || "");
    const text = [pausedText, result.message].filter(Boolean).join('\n\n');
    const body = claimAssistantBody(!imageReport && result.checkpointedText && runContext?.saveCheckpoint ? result.message : text);
    if (body !== null) persistYuanshuAssistant(entry.sm, assistantContentWithMedia(body, mediaForHistory()), [], metadataFor(result));
    if (pausedText && result.restoreStreamText && result.streamed) writer.push('response_replace', { text: pausedText });
    else if (pausedText && !result.streamed) writer.push('delta', { text: pausedText });
    collected = text;
    clearTask(taskId, 'interrupted');
    settleTurnMemory({ sessionId: sessionId || 'new', user: emotionInput.message, assistant: text, executionIdentity: runContext?.executionIdentity, model: result.usedModel }); // 暂停态也沉淀（内容已完成）
    finishEmotion();
    writer.push('interrupted', { reason: result.pauseReason, message: result.message, model: result.usedModel, requestedModel,
      ...(result.resumeUnavailable ? { resumeUnavailable: true } : {}) });
  }
  // 2026-10-24：本轮真实 usage 累加（tok/s 与成本统计都靠它落盘）
  const addTurnUsage = (u = {}) => {
    const n = (v) => Number(v) || 0;
    turnUsage.input += n(u.input ?? u.prompt_tokens ?? u.input_tokens);
    turnUsage.output += n(u.output ?? u.completion_tokens ?? u.output_tokens);
    turnUsage.cacheRead += n(u.cacheRead ?? u.cache_read_input_tokens ?? u.prompt_cache_hit_tokens);
    turnUsage.cacheWrite += n(u.cacheWrite ?? u.cache_creation_input_tokens);
    turnUsage.total = turnUsage.input + turnUsage.output + turnUsage.cacheRead + turnUsage.cacheWrite;
  };

  const sandboxMode = effectiveSandboxMode(_getAgentDir?.() || "", sessionId, { planLock: isPlanLock });
  const taskStage = creativeClarification ? null : (
    runContext?.checkpoint?.taskStages || (!skipTools && !imageIntent && !videoIntent && sandboxMode !== "read-only")
      ? createTaskStageExecution({
        runId: runContext?.runId, wsRoot: _cwd, effects: runContext?.effects, message,
        contract: runContext?.clientContract ?? null,
        restored: runContext?.checkpoint?.taskStages, legacyResume: runContext?.resume === true,
        save: typeof runContext?.saveCheckpoint === "function" ? taskStages => runContext.saveCheckpoint({ taskStages }) : null,
        note: text => writer.push("note", { text }),
      }) : null
  );
  let sentDelta = false, sentThink = false;
  const chatOpts = {
    executionBudgetMs: runContext?.executionBudgetMs,
    executionDeadlineAt: runContext?.executionDeadlineAt,
    roundRetry: runContext?.roundRetry,
    modelLocked: !!requestedModel && !isAutoModel(requestedModel),
    onNote: text => writer.push('note', { text }),
    onBudget: budget => writer.push('execution_budget', budget),
    onModel: model => writer.push('model_used', { model, requestedModel }),
    onTool: onToolStart,
    onToolEnd,
    onCheckpoint,
    onThink: (t) => { sentThink = true; writer.push("think", { text: t }); },
    onThinkEnd: () => { writer.push("think_end", {}); },
    onDelta: (t) => {
      if (deferImageText()) return;
      sentDelta = true;
      writer.push("delta", { text: t });
    },
    // 2026-10-24：provider 真实 usage → 前端状态栏（tok/s、缓存命中率、上下文占用）
    onUsage: (u = {}) => {
      addTurnUsage(u);
      const n = (v) => Number(v) || 0;
      const input = n(u.input ?? u.prompt_tokens ?? u.input_tokens);
      const output = n(u.output ?? u.completion_tokens ?? u.output_tokens);
      const cacheRead = n(u.cacheRead ?? u.cache_read_input_tokens ?? u.prompt_cache_hit_tokens);
      const cacheWrite = n(u.cacheWrite ?? u.cache_creation_input_tokens);
      const cost = u.cost?.total ?? u.cost;
      writer.push('usage', { ...(Number.isFinite(cost) && cost >= 0 ? { cost } : {}), input, output, cacheRead, cacheWrite, total: n(u.totalTokens) || input + output + cacheRead + cacheWrite });
    },
    params,
    signal,
    // prompt cache 的键要绑在会话上（同会话同系统提示才稳定命中）
    sessionId,
    // 纯生图请求由媒体旁路完成，主模型只做一次文本收口；复合生图仍须保留
    // 工具循环，才能在图片完成的同时继续制作 PPT、网页或其它交付文件。
    tools: skipTools ? false : toolDefs,
    maxTurns: skipTools ? 1 : toolLoopMaxTurns({ imageIntent, videoIntent }),
    autoContinueTools: !skipTools && !imageIntent,
    imageIntent,
    videoIntent,
    sandboxMode,
    sandboxWsRoot: _cwd,
    sandboxAsk: approvalAsk,
    effects: runContext?.effects,
    taskStage,
    getStageCheckpoint: () => runContext?.getCheckpoint?.() || runContext?.checkpoint,
    takeSteering: steeringTake,
    supplements: runContext?.steering,
    onSteer: steeringNote,
    resumeSnapshot: !creativeClarification && runContext?.resume ? runContext.checkpoint?.historySnapshot : null,
    resumeCheckpointKind: !creativeClarification && runContext?.resume ? runContext.checkpoint?.checkpointKind : null,
    resumeToolPlan: !creativeClarification && runContext?.resume && runContext.checkpoint?.checkpointKind === "tool_plan" ? runContext.checkpoint?.toolPlan : null,
    executionContext: { runId: runContext?.runId, executionIdentity: runContext?.executionIdentity, sessionId: runContext?.sessionId, attempt: runContext?.attempt, onEvent: runContext?.onEvent, aibodyContext: runContext?.aibodyContext, history,
      imageRequestText: emotionInput.message || message,
      enqueueImage: taskStage || multiImage ? undefined : runContext?.enqueueImage },
  };
  // 2026-11-04：主对话也要能换通道。
  // 只在"一个字还没吐出去"时重试，避免流式输出重复或工具结果丢失。
  const _emitted = { any: false };
  if (typeof chatOpts.onDelta === "function") {
    const _od = chatOpts.onDelta;
    chatOpts.onDelta = (...a) => { _emitted.any = true; return _od(...a) };
  }
  // channelRetryWrapped: 标记已接线（幂等）
  let result;
  const channelFallback = () => {
    let next = null;
    // 2026-11-30 用户定：没手动指定模型时，默认模型 402/限流 → 交给智能路由接班（失败的模型
    // 此时已被 markModelBlocked 冷却，路由会自动绕开），路由不出来再走固定备用链。
    if (!requestedModel) {
      try {
        const r = routeForAuto(message, sessionId, { forceAuto: true })?.model;
        if (r && !(r.provider === chatModel.provider && r.id === chatModel.id)) next = r;
      } catch {}
    }
    if (!next) { try { next = pickFallbackExcluding(chatModel) } catch {} }
    if (!next) { try { next = pickFallbackDefault() } catch {} }
    return next && !(next.provider === chatModel.provider && next.id === chatModel.id) ? next : null;
  };
  try {
    result = await unifiedChat(chatModel, history, chatOpts);
  } catch (err) {
    const msg = String(err?.message || err || "");
    if (chatOpts.roundRetry?.started || toolStarted || signal?.aborted || _emitted.any || !isChannelLevelError(msg)) throw err;
    const next = channelFallback();
    if (!next) throw err;
    console.log(`[model-failover] 主对话换通道：${chatModel.provider}/${chatModel.id} → ${next.provider}/${next.id}（${msg.slice(0, 60)}）`);
    writer.push('note', { text: `⚠️ ${chatModel.provider}/${chatModel.id} 不可用（${msg.slice(0, 60)}），本轮改用 ${next.provider}/${next.id}` });
    result = await unifiedChat(next, history, supplementRetryOptions(chatOpts,runContext));
    chatModel = next;
  }
  // 2026-11-17：上游 HTTP 错误是 *返回* { error } 的（不抛），上面的 catch 接不到。
  // deepseek 欠费 402 时微信端每条都回「出了点问题」，就是因为这里从没换过通道。
  if (!chatOpts.roundRetry?.started && result?.error && !toolStarted && !result.text && !_emitted.any && !signal?.aborted && isChannelLevelError(result.error)) {
    const next = channelFallback();
    if (next) {
      console.log(`[model-failover] 主对话换通道：${chatModel.provider}/${chatModel.id} → ${next.provider}/${next.id}（${String(result.error).slice(0, 60)}）`);
      const failed = chatModel;
      // 2026-11-18：备用模型要把整轮工具循环跑完才返回（实测 30 分钟），model_switched 那时才发——
      // 用户全程以为在用自己选的模型。换之前先说一声。
      writer.push('note', { text: `⚠️ ${failed.provider}/${failed.id} 不可用（${String(result.error).slice(0, 60)}），本轮改用 ${next.provider}/${next.id}` });
      const fb = await unifiedChat(next, history, supplementRetryOptions(chatOpts,runContext));
      if (fb?.error && chatOpts.roundRetry?.started) result = fb;
      if (!fb?.error) {
        chatModel = next;
        switchedModel = { provider: next.provider, id: next.id, sameModel: false, reason: `主模型 ${failed.provider}/${failed.id} 不可用（${String(result.error).slice(0, 40)}），备用模型回答` };
        writer.push('model_switched', { ...switchedModel, requestedModel });
        result = fb;
      }
    }
  }
  const adoptReplacement = async (replacement, selected, reason) => {
    result = { ...replacement, streamed: true, usedModel: replacement.usedModel || { provider: selected.provider, id: selected.id } };
    switchedModel = { ...result.usedModel, sameModel: result.usedModel.provider === chatModel.provider && result.usedModel.id === chatModel.id, reason };
    // 替换给前端的文本也要先归档外链图：response_replace 会直接覆盖界面上那条消息。
    const replacedText = await localizeAssistantText(result.text || "");
    result = { ...result, text: replacedText };
    writer.push('model_switched', { ...switchedModel, requestedModel });
    writer.push('response_replace', { text: replacedText, think: result.think || '' });
  };
  // The resumed tool plan is consumed before the first model request. Do not
  // replay it again if output quality later triggers a fallback/pro model.
  chatOpts.resumeToolPlan = null;
  chatOpts.resumeSnapshot = null;
  chatOpts.resumeCheckpointKind = null;
  if (result?.aborted || signal?.aborted) {
    try {
      persistUser();
      const aborted = await localizeAssistantText(abortedAssistantText(result));
      const body = claimAssistantBody(aborted);
      if (body !== null) persistYuanshuAssistant(entry.sm, assistantContentWithMedia(body, mediaItems), [], metadataFor(result));
    } catch {}
    collected = abortedAssistantText(result);
    clearTask(taskId, "aborted"); finishEmotion(); return;
  }
  // 纯绘图暂缓口头承诺，工具/图片仍实时推送。追问未必包含“画图”，也要按实际回执收口。
  let verifiedImageText = false;
  if (result && deferImageText() && !taskStage) {
    result = { ...result, streamed: sentDelta, restoreStreamText: sentDelta };
    const queued = imageCalls.size === 1 && imageCalls.values().next().value.pending;
    if (imageCalls.size && !queued) {
      await deliverUnifiedMedia();
      imageReport = imageTurnReport(imageCalls, mediaItems, selectedImages, multiImage);
      const mixed = !pureImage && /ppt|幻灯|网页|代码|svg|html|文件|脚本|视频|小说/i.test(message);
      const text = mixed && result.text ? result.text + "\n\n" + imageReport.text : imageReport.text;
      result = { ...result, text, empty: false };
      verifiedImageText = !mixed;
      if (result.reason === "tool_loop_stuck") return await finishPausedChat({
        ...result, pauseReason: result.reason, resumeUnavailable: true,
        message: "检测到重复调用，已停止继续尝试。请核对以上绘图结果，未自动重发。",
      });
      if (result.error) return await finishPausedChat({
        ...result, pauseReason: "model_request_failed", resumeUnavailable: true,
        message: "文字回复中断。以上绘图结果已保留，未自动重发。",
      });
    } else if (!queued && !result.error && !result.paused && claimsImageWork(result.text)) {
      result.text = "本轮没有收到绘图工具的受理或出图回执，不能确认已开始绘制。";
      verifiedImageText = true;
    }
  }
  // 工具后只允许在请求发出点重试。收尾不得重放原问题，也不能把异常正文存成成功答复。
  const pauseInvalidReply = reason => finishPausedChat({
    history: result.history, usedModel: result.usedModel,
    pauseReason: "invalid_model_reply", resumeUnavailable: true,
    message: `${reason}。已保留工具记录，未自动重答，请先核对已完成的步骤。`,
  });
  if (result?.empty && !result.text) {
    if (chatOpts.roundRetry?.started) return await pauseInvalidReply("模型未返回正文");
    // 同下方截断：用户指定的模型空回复也不静默换弱模型重答
    const fbModel = requestedModel ? null : pickFallbackExcluding(chatModel);
    if (fbModel) {
      writer.push("note", { text: `⚠️ 模型空回复，切换 ${fbModel.provider}/${fbModel.id} 兑底…` });
      switchedModel = { provider: fbModel.provider, id: fbModel.id, sameModel: false, reason: '主模型连续空回复，备用模型接续已完成步骤' };
      writer.push('model_switched', { ...switchedModel, requestedModel });
      const fb = await unifiedChat(fbModel, result.history || history, { ...chatOpts, onDelta: undefined, onThink: undefined, onThinkEnd: undefined });
      if (fb?.aborted || signal?.aborted) {
        try {
          persistUser();
          const aborted = await localizeAssistantText(abortedAssistantText(fb));
          const body = claimAssistantBody(aborted);
          if (body !== null) persistYuanshuAssistant(entry.sm, assistantContentWithMedia(body, mediaItems), [], metadataFor(fb));
        } catch {}
        collected = abortedAssistantText(fb);
        clearTask(taskId, "aborted"); finishEmotion(); return;
      }
      if (fb?.paused) { await finishPausedChat(fb); return; }
      if (fb?.text && !fb.error && !fb.empty) await adoptReplacement(fb, fbModel, '主模型空回复，备用模型重新回答');
      else result = { ...result, history: fb?.history || result.history, usedModel: fb?.usedModel || result.usedModel,
        error: fb?.error || `${EMPTY_TURN_ERROR}（主模型 ${chatModel.provider}/${chatModel.id}；备用 ${fbModel.provider}/${fbModel.id} 亦未完成）` };
    } else {
      result = { ...result, error: EMPTY_TURN_ERROR };
    }
  }
  // 截断恢复仍耗尽时，把已经写入的工具历史交给备用模型续跑一次。
  // 这样单个模型的输出边界不会让长任务停在“已完成一半”的状态。
  // 2026-11-29 用户定：用户指定了模型（如 gemini-4-neon 做系统升级）时，截断不许静默换成弱模型接班——
  // 弱模型接手改代码、清账本、写汇报，结果还挂着强模型的名义。停下来如实说，让用户决定继续还是换。
  if (result?.error === TRUNCATED_TOOL_ERROR && requestedModel) {
    writer.push("note", { text: `⚠️ ${chatModel.provider}/${chatModel.id} 输出连续截断。你指定了这个模型，不自动换备用模型接班；已完成的步骤都保留了，回「继续」会接着做。` });
  } else if (!chatOpts.roundRetry?.started && result?.error === TRUNCATED_TOOL_ERROR) {
    const fbModel = pickFallbackExcluding(chatModel);
    if (fbModel && Array.isArray(result.history)) {
      writer.push("note", { text: `⚠️ ${TRUNCATED_TOOL_ERROR}，正在切换 ${fbModel.provider}/${fbModel.id} 接续已完成步骤…` });
      const fb = await unifiedChat(fbModel, result.history, { ...chatOpts, onDelta: undefined, onThink: undefined, onThinkEnd: undefined, resumeSnapshot: null, resumeCheckpointKind: null, resumeToolPlan: null });
      if (fb?.aborted || signal?.aborted) {
        try {
          persistUser(); persistTrace(fb?.history || result.history);
          const aborted = await localizeAssistantText(abortedAssistantText(fb));
          const body = claimAssistantBody(aborted);
          if (body !== null) persistYuanshuAssistant(entry.sm, assistantContentWithMedia(body, mediaItems), [], metadataFor(fb));
        } catch {}
        collected = abortedAssistantText(fb);
        clearTask(taskId, "aborted"); finishEmotion(); return;
      }
      if (fb?.paused) { await finishPausedChat(fb); return; }
      if (fb?.text && !fb.error) await adoptReplacement(fb, fbModel, '输出截断，备用模型接续已完成步骤');
      else if (fb?.history) result = { ...result, history: fb.history };
    }
  }
  if (result?.paused) { await finishPausedChat(result); return; }
  if (!result || result.error) {
    if (chatOpts.roundRetry?.started) return await finishPausedChat({
      ...result, pauseReason: "model_request_failed", resumeUnavailable: true,
      message: `${result?.error || "模型请求未完成"}。请先核对已完成的步骤，未自动重答。`,
    });
    await deliverUnifiedMedia();
    if (mediaItems.length) {
      try { persistTrace(result?.history || []); } catch {}
      const errorText = await localizeAssistantText(result?.text || "");
      const body = claimAssistantBody(errorText);
      if (body !== null && body !== "" && !result.streamed && !finalDeltaPushed) {
        finalDeltaPushed = true;
        writer.push("delta", { text: body });
      }
      try {
        if (body !== null) persistYuanshuAssistant(entry.sm, assistantContentWithMedia(body, mediaItems), [], metadataFor(result));
      } catch {}
      pushDone({ sessionId, model: result?.usedModel || null, requestedModel });
      collected = result?.text || "";
      clearTask(taskId, "done");
      finishEmotion();
      return;
    }
    try {
      persistTrace(result?.history || []);
      const body = claimAssistantBody(result?.text || "");
      if (body) await persistYuanshuAssistantLocalized(entry.sm, body, [], metadataFor(result), { wsRoot: _cwd, saveArtifact });
    } catch {}
    clearTask(taskId, "error");
    writer.push("error", { message: result?.error || "模型未返回内容，请稍后重试" });
    // 2026-11-10 P0-3：半截正文已经流给前端了，必须补一次 done 收尾，
    // 否则界面一直等一个永远不会来的完成；全空失败不补（不把错误伪报成完成）。
    if (result?.text) pushDone({ sessionId, model: result?.usedModel || null, requestedModel });
    finishEmotion();
    return;
  }
  let text = result.text;
  if (!text) {
    await deliverUnifiedMedia();
    if (mediaItems.length || result.partial || result.truncated) {
      try {
        persistTrace(result.history || []);
        const partialText = await localizeAssistantText(result.partial ? lastPartialAssistantText(result.history || []) : "");
        const body = claimAssistantBody(partialText);
        if (body !== null) persistYuanshuAssistant(entry.sm, assistantContentWithMedia(body, mediaItems), [], metadataFor(result));
      } catch {}
      pushDone({ sessionId, model: result.usedModel || null, requestedModel });
      clearTask(taskId, "done");
      finishEmotion();
      return;
    }
    writer.push("error", { message: "模型未返回内容，请稍后重试" });
    finishEmotion();
    return;
  }
  // ══ NEEDS_PRO 自报升级（Reasonix P3，2026-08-19）：模型认为任务超纲 → 用 pro 模型重试一次（纯自报、无静默升级）
  const proMatch = NEEDS_PRO_RE.exec(text || "");
  if (proMatch) {
    if (chatOpts.roundRetry?.started) return await pauseInvalidReply("模型请求升级，未返回最终答复");
    const proModel = routeProCandidate();
    if (proModel && (proModel.provider !== chatModel.provider || proModel.id !== chatModel.id)) {
      writer.push("note", { text: `🚀 模型自报任务超纲，升级 ${proModel.provider}/${proModel.id} 重试${proMatch[1] ? `（原因：${proMatch[1].trim()}）` : ""}…` });
      const proResult = await unifiedChat(proModel, result.history || history, {
        ...chatOpts, onDelta: undefined, onThink: undefined, onThinkEnd: undefined,
        resumeSnapshot: null, resumeCheckpointKind: null, resumeToolPlan: null,
      });
      if (proResult?.paused) { await finishPausedChat(proResult); return; }
      if (proResult?.text && !proResult.error) {
        const proTxt = String(proResult.text).trim();
        if (!NEEDS_PRO_RE.test(proTxt)) {
          text = proTxt;
          await adoptReplacement(proResult, proModel, '模型自报任务超纲，升级模型回答');
          console.log(`[元枢] NEEDS_PRO 升级成功: ${proModel.provider}/${proModel.id}`);
        }
      }
    }
  }
  // 输出质量守卫（2026-08-19 机制化）：兑底通道统一检测 空回复/纯思考/复读 → 自动切 fallback 重试
  const rkU = sessionId || _findKeyByEntry(entry) || "new";
  const anomaly = taskStage?.advance || verifiedImageText ? { type: "none" } : classifyAnomaly({ sessionKey: rkU, text, think: result.think || "", sessionFile: entry.sm?.sessionFile, baseline: replyBaseline });
  // 2026-08-31 修复重复回话：守卫检测到异常（复读/空/纯思考/marker/amnesia）后，若备用模型也失败
  //    （fallback 无文本 / 无可用备用通道），text 仍是异常原文——此时绝不能把它写入会话，否则
  //    重复/空文本落盘，下次被当历史喂回模型 → 复读死循环。标记异常未解决，跳过 assistant 落盘。
  let anomalyUnresolved = false;
  if (anomaly.type !== "none") {
    if (chatOpts.roundRetry?.started) return await pauseInvalidReply(anomaly.reason);
    console.log(`[元枢] 输出守卫(${anomaly.type}): ${chatModel.provider}/${chatModel.id} ${anomaly.reason} → 自动切换重试`);
    const fbModel = pickFallbackExcluding(chatModel);
    if (fbModel) {
      writer.push("note", { text: `⚠️ ${anomaly.reason}，自动切换 ${fbModel.provider}/${fbModel.id} 重试…` });
      const fb = await directChat(fbModel, message, fallbackHistoryForDirectChat(history), { signal });
      if (fb?.text) {
        // 落盘时要带标记（2026-09-16）：只推事件不落盘的话，刷新/换设备就变回"静默换模型"了
        text = `（已切换 ${fbModel.provider}/${fbModel.id} 重新生成的回复）\n${fb.text}`;
        await adoptReplacement({ ...fb, text, history: result.history }, fbModel, `${anomaly.reason} → 自动切换重试`);
        text = (await localizeAssistantText(text));
        recordReply(rkU, text);
        // 静默换模型是用户最直接的"乱做"体感（原话："静默换成 agnes 3.0"）：显式推事件，界面标出兜底模型
      } else {
        anomalyUnresolved = true;
        writer.push("note", { text: "⚠️ 输出守卫触发，但备用模型也无回复（请手动切换模型或重试）" });
      }
    } else {
      anomalyUnresolved = true;
      writer.push("note", { text: `⚠️ ${anomaly.reason}，且无可用备用通道（全链冷却），请稍后重试或手动切换模型` });
    }
  } else {
    recordReply(rkU, text);
  }
  // 最终落库/广播前统一归档正文里的外链图。流式回复可能已经把远端地址发出去过，
  // 这里再推一条 response_replace 把界面上那条消息覆盖成本地地址（前端兜底先挡住裂图）。
  const localizedFinal = await localizeAssistantText(text);
  if (localizedFinal !== text || result.restoreStreamText) {
    text = localizedFinal;
    if (result.streamed) {
      try { writer.push("response_replace", { text, think: result.think || "" }); } catch {}
    }
  }
  // 📎 交付的本地图片（截图/排版产物，不走出图工具）也要进对话，否则用户只看到一行路径。
  if (!anomalyUnresolved) {
    for (const m of deliveredImagesFromText(text, _cwd)) {
      if (toolMediaSink.accept(m)) try { writer.push("media", m); } catch {}
    }
  }
  try {
    await deliverUnifiedMedia();
    // 异常未解决时不写 assistant（避免复读/空/纯思考文本落盘污染会话，防止下轮复读死循环）
    if (!anomalyUnresolved) {
      persistTrace(result.history || history);
      const body = claimAssistantBody(text);
      if (body !== null) persistYuanshuAssistant(entry.sm, assistantContentWithMedia(body, mediaForHistory()), [], metadataFor(result));
    }
  } catch {}
  if (entry.agent) { try { entry.agent.dispose(); } catch {} entry.agent = null; }
  if (!entry.sm.getSessionName()) { try { entry.sm.appendSessionInfo(message.slice(0, 24)); } catch {} }
  if (result.think && !result.streamed && !sentThink) { writer.push("think", { text: result.think }); writer.push("think_end", {}); }
  // 已经流式推过的正文绝不整段再推一遍（2026-11-13 重复问题）；一轮也只推一段最终文本。
  if (!result.streamed && !finalDeltaPushed) { finalDeltaPushed = true; writer.push("delta", { text }); }
  if (!donePushed) {
    donePushed = true; // 与 pushDone 共用同一标记：错误/半截分支已经收过尾，就别再发第二次
    writer.push("done", { sessionId, model: result.usedModel || { provider: chatModel.provider, id: chatModel.id }, requestedModel });
  }
  collected = text;
  clearTask(taskId, "done");
  settleTurnMemory({ sessionId: sessionId || "new", user: message, assistant: text, executionIdentity: runContext?.executionIdentity, model: result.usedModel }); // 自循环沉淀（主聊天路径），fire-and-forget
  finishEmotion();
  console.log(`[元枢] 统一通道: ${(result.usedModel || chatModel).provider}/${(result.usedModel || chatModel).id}`);
  } finally {
    // 收尾绝不能再抛：finally 里抛错会顶掉真正的原始异常，排查时只剩一个假的错误。
    try { finishEmotion(); } catch {}
  }
}

// ============================================================
// 2026-11-05：任务进度 / agent 事件环 / 工具输出落盘搬到 chat-events.mjs，这里只做转发。
export { taskProgress, touchTask, clearTask, handleAgentEventIn, handleAgentEventOut } from "./chat-events.mjs";
import { spillIfHuge, touchTask, clearTask, taskProgress, handleAgentEventIn, handleAgentEventOut } from "./chat-events.mjs";
