// engine/yuanshu-loop.mjs —— 元枢主循环的工具轮（调度器 + Code Mode 挂载）
// Gateway 的 StandardAgentLoop 仍是旁路演示；真正长的是 unifiedChat 这条。
import { scheduleToolCalls, ABORTED_MARKER } from "./tool-scheduler.mjs";
import { policyDecide as defaultPolicy } from "./dsh-keys.mjs";
import { wrapUntrusted } from "./prompt-security.mjs";
import { jitRulesForPath as defaultJit } from "./context-loader.mjs";
import { coachToolFailure } from "./yuanshu-protocol.mjs";
import { recordStuckEvent, detectStuck } from "./yuanshu-stuck.mjs";
import { coachSearchRound } from "./yuanshu-session.mjs";
import { gateSandboxCall } from "./yuanshu-sandbox.mjs";
import { hashArgs } from "./run-effects.mjs";
import { validateToolArgs, toolSchemaIndex, argsErrorText, toolNameList, unknownToolText } from "./tool-schema.mjs";
import { readTodos } from "./yuanshu-todo.mjs";

const handlers = Object.create(null);

// ── 空输出 / 重复调用：给她信息，不拦她（2026-11-13）────────────────────────
// 那次 4xx 分钟的空转里，60 多次 bash 每条都不一样、每条都 ok=true，旧的两道闸
//（同参数 3 次停、结果指纹 4 次停）全都没响；而真正缺的是"这次调用到底有没有生效"。
// 用户原话：「哪怕是熔断，就是发现自己错了，立马分析重新补上正确的路，而不是不干了。」
// 所以这里只做两件事，都不中止、不弹给用户：
//   ① 工具跑完却是空输出 → 补一句"执行完成但没有输出（不是失败）"，别留白让她以为没拿到结果；
//   ② 同一调用连续 3 次、或连续 3 次空返回 → 塞一条内部自查（system，只给模型看）：
//      重复了几次、上次返回是什么、可能是什么原因、换哪条路继续。
const SELF_CHECK_AT = 3;      // 第 3 次开始自查
const SELF_CHECK_EVERY = 3;   // 之后每 3 次再自查一次（6、9…）
const BLANK_RESULT_TEXTS = new Set(["", "（无输出）", "(无输出)", "无输出", "null", "undefined", "{}", "[]"]);
const loopStates = new WeakMap();

/** 工具结果是不是"空转"：没有输出、或只有空占位。 */
export function isEmptyToolText(text) {
  return BLANK_RESULT_TEXTS.has(String(text ?? "").trim());
}

/** 空输出的标准说法：说清"跑过了、没东西、别原样重跑"。 */
export function emptyResultText(name) {
  return `（工具 ${name} 执行完成，但没有输出。这不是失败：命令跑过了，只是没打印东西——grep/find 没匹配到、命令只改了文件、或者参数给错了。别原样重跑：换关键词、换路径或换工具继续。）`;
}

// ── 长跑进度提示（2026-11-13）────────────────────────────────────────────────
// 用户原话：「最新的对话，执行了 44 轮了，没有反馈，究竟在干啥。」
// 那 44 轮是真实只读考古，不是死循环；错在**中途不给任何进度**——持久化和进度都只在
// 收尾发生，人在 29 分钟里什么也看不到。所以每 10 个工具轮，经 opts.onNote 给用户一条
// 人话：还在干活、最近在动哪个文件/命令。只说进展，不说"卡住/重试/中断"；不返回 stop，
// 不碰任何停止或中止语义。
const PROGRESS_EVERY = 10;        // 每 10 轮报一次（10、20、30…）
const PROGRESS_MAX_NOTES = 5;     // 一次对话最多 5 条（50 轮封顶），长跑也不刷屏
const PROGRESS_RECENT_TOOLS = 3;  // 摘要取最近 3 次工具调用
const PROGRESS_SUMMARY_MAX = 40;  // 摘要整行 ≤40 字
const PROGRESS_ITEM_MAX = 20;     // 单条「工具名 + 目标」≤20 字

function clipText(text, max) {
  const line = String(text ?? "").replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  return `${line.slice(0, max - 1).trimEnd()}…`;
}

/** 一次工具调用 → 「工具名 + 参数首行/目标路径」，压缩到 PROGRESS_ITEM_MAX 字。 */
export function toolCallSummary(name, args) {
  const n = String(name || "").trim() || "工具";
  const a = args && typeof args === "object" ? args : {};
  const pathBase = (value) => {
    const parts = String(value ?? "").trim().split(/[\\/]+/).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : "";
  };
  // 读写类只留文件名：全路径又长又占地方，用户只需要知道在动哪个文件。
  const raw = ["read", "write", "edit"].includes(n)
    ? pathBase(a.path || a.file_path || a.filePath)
    : String(a.command || a.cmd || a.query || a.q || a.path || a.pattern || a.url || a.target || a.prompt || a.task || "");
  // 摘要是给人看的一行提示，不是可复跑的命令：去掉引号，别在截断后留半个引号。
  const cleaned = raw.replace(/["']/g, "").replace(/\s+/g, " ").trim();
  if (n.length >= PROGRESS_ITEM_MAX) return clipText(n, PROGRESS_ITEM_MAX);
  const target = clipText(cleaned, PROGRESS_ITEM_MAX - n.length - 1);
  return target ? `${n} ${target}` : n;
}

/** 最近几次工具压成一行：从最近一次往前拼，旧的按剩余预算截短，拼不下就停。 */
export function compactToolTrail(list, max = PROGRESS_SUMMARY_MAX) {
  const items = (Array.isArray(list) ? list : []).map((value) => String(value ?? "").trim()).filter(Boolean);
  if (!items.length) return "";
  const recent = items.slice(-PROGRESS_RECENT_TOOLS).map((value) => clipText(value, PROGRESS_ITEM_MAX));
  let line = recent[recent.length - 1];
  for (let i = recent.length - 2; i >= 0; i--) {
    const room = max - line.length - " / ".length;
    if (room < 6) break;
    line = `${clipText(recent[i], room)} / ${line}`;
  }
  return clipText(line, max);
}

/** 给用户看的进度文案：拿得到摘要就带上，拿不到就只写轮数。 */
export function progressNoteText(round, trail) {
  const recent = compactToolTrail(trail);
  return recent
    ? `已执行 ${round} 轮工具，仍在处理（最近：${recent}）`
    : `已执行 ${round} 轮工具，仍在处理`;
}

/**
 * 记录一轮工具执行，并在跨过 10 的整数倍时发一条进度。
 * @returns {{text:string, round:number}|null} 发出的那条；没发就是 null（永远不返回 stop）。
 */
export function noteToolRoundProgress(state, onNote, results) {
  const executed = (Array.isArray(results) ? results : [])
    .filter((item) => item && item.name && item.out?.text !== ABORTED_MARKER);
  if (!executed.length) return null;
  state.rounds = (Number(state.rounds) || 0) + 1;
  for (const item of executed) state.recentTools.push(toolCallSummary(item.name, item.args));
  if (state.recentTools.length > PROGRESS_RECENT_TOOLS) state.recentTools = state.recentTools.slice(-PROGRESS_RECENT_TOOLS);
  if (typeof onNote !== "function") return null;
  if (state.progressNotes >= PROGRESS_MAX_NOTES) return null;
  if (state.rounds % PROGRESS_EVERY !== 0) return null;
  const payload = { text: progressNoteText(state.rounds, state.recentTools), round: state.rounds };
  state.progressNotes += 1;
  try { onNote(payload); } catch {}
  return payload;
}

// ── 待办陈旧提醒（2026-12-13）────────────────────────────────────────────────
// 借鉴 DSH 0.3.0 的"待办提醒"：清单仍有未完成项、却连续多条消息没更新过它，
// 说明她可能把清单落下了（方向早变了、或做事没回写状态）。这时插一条**只给模型看**的
// 内部 system 自查，让她自己核对：还没做完就更新状态；已经不适用就勾掉/删掉。
// 与自查/进度提示同一口径：只插提示，不中止、不追问用户、不改变任何 stop 语义。
// 默认开；YUANSHU_TODO_STALE_REMIND=0 关闭；时钟阈值 YUANSHU_TODO_STALE_ROUNDS（默认 6 轮）。
const TODO_STALE_ROUNDS = 6;       // 连续这么多轮没 todo_write 才提醒
const TODO_STALE_SUBJECTS = 3;     // 文案里最多点名前 3 条
const TODO_STALE_SUBJECT_MAX = 40; // 单条 subject 截断，提示别写小作文

/** 读开关与阈值（每轮现读，测试可注入 env）。 */
export function todoStaleConfig(env = process.env) {
  const raw = Number.parseInt(String(env?.YUANSHU_TODO_STALE_ROUNDS ?? ""), 10);
  return {
    enabled: String(env?.YUANSHU_TODO_STALE_REMIND ?? "").trim() !== "0",
    rounds: Number.isFinite(raw) && raw > 0 ? raw : TODO_STALE_ROUNDS,
  };
}

/** 陈旧提醒文案：列出未完成项条数与前 3 条 subject，并给出两条处理路径。 */
export function todoStaleReminder(pending, rounds) {
  const items = (Array.isArray(pending) ? pending : []).filter((t) => t && t.status !== "completed");
  if (!items.length) return "";
  const named = items
    .slice(0, TODO_STALE_SUBJECTS)
    .map((t) => clipText(t.content, TODO_STALE_SUBJECT_MAX))
    .filter(Boolean);
  return [
    `〔进度自查〕你的任务清单还有 ${items.length} 项未完成（${named.join("；")}），已经 ${rounds} 轮没有更新它。`,
    "如果这些确实还没做完：先更新清单状态再继续。",
    "如果已经不适用（方向变了/任务取消）：把过期的项标记完成或删掉，不要让清单和实际脱节。",
  ].join("\n");
}

/**
 * 每轮工具执行后的陈旧判定：该提醒就返回文案，并记下"这段陈旧已经提醒过"。
 * 同一段陈旧状态最多提醒 1 次；只有再次 todo_write（lastTodoWriteRound 变化）才重新计。
 * 只读清单、只返回字符串——不中止、不追问、不碰 stop。
 */
export function checkTodoStale(state, { env = process.env, read = readTodos } = {}) {
  const cfg = todoStaleConfig(env);
  if (!cfg.enabled) return "";
  let list = [];
  try { list = read() || []; } catch { return ""; }
  const pending = list.filter((t) => t && t.status !== "completed");
  if (!pending.length) return "";
  const rounds = Number(state?.rounds) || 0;
  const lastWrite = Number(state?.lastTodoWriteRound) || 0;
  if (rounds - lastWrite < cfg.rounds) return "";
  if (state.todoRemindedAtWriteRound === lastWrite) return "";
  state.todoRemindedAtWriteRound = lastWrite;
  try { console.log(`[todo] stale reminder round=${rounds} pending=${pending.length}`); } catch {}
  return todoStaleReminder(pending, cfg.rounds);
}

function selfCheckState(history) {
  let state = loopStates.get(history);
  if (!state) {
    state = {
      sig: null, same: 0, blank: 0, lastText: "",
      rounds: 0, progressNotes: 0, recentTools: [],
      lastTodoWriteRound: 0, todoRemindedAtWriteRound: null,
    };
    loopStates.set(history, state);
  }
  return state;
}

/**
 * 同一调用反复出现时给模型的自查文案。不返回 stop，只返回要挂上去的提示。
 * @returns {{count:number, line:string, message:string}|null}
 */
function selfCheckNote(state, name, prevText) {
  const same = state.same;
  const blank = state.blank;
  const count = blank >= SELF_CHECK_AT ? blank : same;
  if (count < SELF_CHECK_AT) return null;
  if (!(count === SELF_CHECK_AT || count % SELF_CHECK_EVERY === 0)) return null;
  const what = blank >= SELF_CHECK_AT ? `连续 ${blank} 次空返回` : `同一个调用已连续 ${same} 次`;
  const excerpt = prevText ? `上次返回：${String(prevText).replace(/\s+/g, " ").slice(0, 160)}` : "上次返回为空。";
  return {
    count,
    line: `[自查] ${what}（${name}）：换参数、换工具或换目标继续，别原样重跑。`,
    message: [
      `【内部自查 · 不用告诉用户】${what}（工具 ${name}，参数一致）。${excerpt}`,
      "常见原因：① 参数没变，返回当然不变；② 命令成功但没有输出（grep 没匹配/路径不对/只改了文件）；③ 这个工具不适合这一步；④ 目标文件或接口根本不存在。",
      "处理方式：换一条路把事做完——改参数、换工具、换目标，或者基于已经读到的内容直接给结论。不要原样重跑，也不要停下来等用户确认。",
    ].join("\n"),
  };
}

export function registerYuanshuExecutor(name, fn) {
  if (name && typeof fn === "function") handlers[name] = fn;
}

export function yuanshuExecutor(name) {
  return handlers[name] || null;
}

export function toolCallLoopKey(name, args) {
  const n = String(name || "");
  const a = args && typeof args === "object" ? args : {};
  const cmd = String(a.command || a.cmd || "");
  // SVG is ordinary file content: different chunks/edits are progress, not a
  // repeated drawing attempt. Preserve path, content and append in the key.
  if ((n === "bash" || n === "dsh") && /images\/generations|\/v3\/images|绘图模型|generateImage/i.test(cmd)) return `${n}:draw`;
  return `${n}:${JSON.stringify(a)}`;
}

export function attachYuanshuCodeTool(tools, codeMode) {
  if (!Array.isArray(tools) || !codeMode?.runCodeToolDef) return tools;
  const def = codeMode.runCodeToolDef();
  if (def?.handler) registerYuanshuExecutor("run_code", (args) => def.handler(args));
  if (tools.some((t) => (t.function?.name || t.name) === "run_code")) return tools;
  tools.push({
    type: "function",
    function: {
      name: def.name || "run_code",
      description: def.description || "",
      parameters: def.parameters || { type: "object", properties: {} },
    },
  });
  return tools;
}

function exclusiveDef(name) {
  // delegate_task 现在是只读研究员（不写不跑命令），同一轮多个可并行；写类工具仍是屏障
  if (name === "write" || name === "edit" || name === "bash" || name === "run_code" || name === "dsh_task" || name === "delegate_external") {
    return { parallel: false };
  }
  return { parallel: true };
}

export function toolReplayPolicy(name) {
  if (["read", "web_search", "list_channels", "activate_skill", "todo_read"].includes(name)) return "safe"
  if (["write", "edit", "plan_files", "todo_write"].includes(name)) return "state-checked"
  return "never"
}

// Rebuild OpenAI tool-call messages from a durable checkpoint. Completed
// entries are already represented in history/effects and must not be replayed;
// pending/uncertain entries are handed to the effects ledger for its normal
// reuse or fail-closed decision.
export function toolCallsFromPlan(plan) {
  if (!Array.isArray(plan)) return [];
  return plan
    .filter(item => item && item.args && typeof item.args === "object" && item.status !== "completed" && item.status !== "error" && item.status !== "failed")
    .map((item, index) => {
      const args = item.args && typeof item.args === "object" ? item.args : {};
      const call = {
        id: String(item.id || `resume-${index}`),
        type: "function",
        function: {
          name: String(item.name || ""),
          arguments: JSON.stringify(args),
        },
      };
      // Keep the original ordinal out of provider payloads while letting the
      // scheduler derive the same durable effect key after completed entries
      // have been filtered from the replay list.
      Object.defineProperty(call, "__ordinal", {
        value: Number.isInteger(item.ordinal) ? item.ordinal : index,
        enumerable: false,
      });
      return call;
    })
    .filter(item => item.function.name);
}

export async function runYuanshuToolRound({
  toolCalls = [],
  history = [],
  execute,
  guard,
  signal,
  onTool,
  onToolEnd,
  onNote, // 长跑进度：每 10 轮收到一条 { text, round }（可选，不发也不影响任何语义）
  seenCalls = new Map(),
  jitInjected = new Set(),
  spill = (_n, t) => t,
  policyDecide = defaultPolicy,
  jitForPath = defaultJit,
  stuckEvents = [],
  sandboxMode = "workspace-write",
  sandboxWsRoot = "",
  sandboxAsk,
  effects = null,
  executionContext = null,
  toolDefs = null,
  taskStage = null,
} = {}) {
  const schemas = toolSchemaIndex(toolDefs);
  const { enqueueImage, imageRequestText, ...executorContext } = executionContext || {};
  const knownNames = toolNameList(toolDefs);
  // 2026-12-13：参数非法不是"整轮失败"，而是"带着具体原因让它重发这一个调用"。
  // 每个工具一轮最多重试 1 次；第二次仍非法就明确告诉它"别再重发同一调用"，
  // 避免把整轮预算耗在一个改不对的参数上（也顺带防死循环）。
  const argRetries = new Map();
  let pause;
  const tools = {
    getDef: exclusiveDef,
    execute: async (name, args, toolContext) => {
      // 未知工具名：给出可用清单，不算失败（历史里必须以 tool 结果回应，否则协议不合法）
      if (knownNames.length && !knownNames.includes(name) && !schemas.has(name)) {
        return { text: unknownToolText(name, knownNames), isError: true };
      }
      const schema = schemas.get(name);
      const checked = validateToolArgs(schema, args);
      if (!checked.ok) {
        const tried = (argRetries.get(name) || 0) + 1;
        argRetries.set(name, tried);
        try { console.log(`[tool-retry] tool=${name} reason=invalid_args attempt=${tried}`); } catch {}
        const base = argsErrorText(name, checked.errors, schema);
        return {
          text: tried <= 1 ? base : `${base}\n（该工具本轮已重试过 1 次仍不合法：不要再重发同一调用，改用合法参数或换工具继续。）`,
          isError: true,
        };
      }
      const pd = policyDecide(name, args);
      if (pd?.decision === "deny") return { text: `[系统拦截] ${pd.note}`, isError: true, denied: true };
      const sb = await gateSandboxCall({ mode: sandboxMode, name, args, wsRoot: sandboxWsRoot, ask: sandboxAsk });
      if (!sb.ok) {
        return { text: `${sb.tag}\n${sb.note}`, isError: true, denied: true };
      }
      const blocked = () => {
        pause ||= guard?.();
        return pause && { text: pause.message, isError: true, denied: true };
      };
      const denial = blocked();
      if (denial) return denial;
      const dispatch = (toolName, params, context) => blocked() || execute(toolName, params, {
        ...executorContext, ...context, signal, ...(toolName === 'generate_image' ? { imageRequestText } : {}),
      });
      const raw = taskStage
        ? taskStage.isControl(name)
          ? taskStage.control(name, args, toolContext.effectKey)
          : await taskStage.execute(name, args, dispatch, toolContext)
        : await execute(name, args, { signal, ...executorContext, ...(name === 'generate_image' ? { imageRequestText, enqueueImage } : {}) });
      const out = raw && typeof raw === "object" ? raw : { text: String(raw || ""), isError: true };
      if ((name === "read" || name === "write" || name === "edit") && args?.path) {
        try {
          const jits = jitForPath(args.path) || [];
          if (jits.length) {
            const key = String(jits[0]).slice(0, 30);
            if (!jitInjected.has(key)) {
              jitInjected.add(key);
              out.text = `[该目录约定 GEMINI.md]\n${jits.join("\n")}\n\n---\n${out.text}`;
            }
          }
        } catch {}
      }
      const searchCount = 1 + (stuckEvents || []).filter((e) => e.name === "web_search").length;
      return coachSearchRound(name, searchCount, coachToolFailure(name, args, out));
    },
  };

  const results = await scheduleToolCalls({
    toolCalls,
    tools,
    onTool,
    onToolEnd,
    signal,
    maxParallel: 4,
    effects,
    executionContext,
    replayPolicy: toolReplayPolicy,
    taskStage,
  });

  const toolPlan = results.map(({ id, name, args, out, effectKey, ordinal: resultOrdinal }, ordinal) => ({
    id,
    name,
    args,
    argsHash: hashArgs(args),
    ordinal: Number.isInteger(resultOrdinal) ? resultOrdinal : ordinal,
    effectKey: effectKey || null,
    status: out?.uncertain ? "uncertain" : out?.isError === true ? "error" : "completed",
    isError: out?.isError === true,
  }));

  const searches = results.filter((r) => r.name === "web_search");
  if (searches.length >= 2) {
    const last = searches[searches.length - 1];
    last.out = coachSearchRound("web_search", searches.length, last.out || { text: "" });
  }

  const loopState = selfCheckState(history);
  // 长跑进度：每 10 轮给用户报一次"还在干什么"。只发提示，不改 stop。
  const roundsBefore = Number(loopState.rounds) || 0;
  noteToolRoundProgress(loopState, onNote, results);
  const roundAdvanced = (Number(loopState.rounds) || 0) > roundsBefore;
  const hints = [];
  let hardStop;
  for (const item of results) {
    const { id, name, args } = item;
    // onToolEnd 已收到原始回执；纠偏文案只写入模型历史。
    const out = { ...item.out };
    const text = String(out?.text || "");
    const denied = !!out?.denied || text.startsWith("[系统拦截]");
    const aborted = text === ABORTED_MARKER;
    if (!denied && !aborted) {
      // 只比较工具的原始结果，宿主追加的自查提示不算进展。
      const event = recordStuckEvent(name, args, out);
      // 空输出先补一句人话：留白会让模型以为"没拿到结果"，于是原样再调一次（真机事故）。
      const prevText = loopState.lastText;
      const blank = isEmptyToolText(out?.text);
      if (blank) out.text = emptyResultText(name);
      const sig = toolCallLoopKey(name, args);
      seenCalls.set(sig, (seenCalls.get(sig) || 0) + 1);
      loopState.same = sig === loopState.sig ? loopState.same + 1 : 1;
      loopState.sig = sig;
      loopState.blank = blank ? loopState.blank + 1 : 0;
      const failed = out?.isError === true;
      // 绘图只用下方的连续失败判定，不能用累计调用次数覆盖实际回执。
      if (name !== "generate_image" && failed && seenCalls.get(sig) >= 5) {
        out.text = `[系统提示] 工具 ${name} 已连续失败 5 次（最近错误：${String(out?.text || text).slice(0, 100)}）。换一种方式完成任务，不要重复相同的失败操作。`;
      }
      // 自查：不中止、不报给用户，只把"你已经做过、上次返回是什么"摆到模型面前。
      const check = selfCheckNote(loopState, name, blank ? "" : prevText);
      if (check) {
        out.text = `${check.line}\n${out?.text || ""}`;
        hints.push(check.message);
      }
      loopState.lastText = String(out?.text || "");
      stuckEvents.push(event);
      const stuck = detectStuck(stuckEvents);
      if (stuck) {
        out.text = `${out?.text || text}\n[宿主纠偏] ${stuck.hint}`;
        // 调度器已执行完整批次。记住首次硬停，仍须回填后续每一个 tool_call。
        if (!stuck.soft && !taskStage) hardStop ||= stuck.hint;
      }
    }
    history.push({
      role: "tool", tool_call_id: id, content: wrapUntrusted(name, spill(name, out.text)),
      ...(out.imagePath ? { _imagePath: String(out.imagePath) } : {}),
      ...(name === "generate_image" && out.isError === true ? { isError: true } : {}),
    });
  }
  // 内部自查放在整批结果之后：tool_calls 与所有 tool 结果必须相邻，中间不能插 system。
  for (const hint of hints) history.push({ role: "system", content: hint });
  if (hardStop) return { history, toolPlan, stop: { error: hardStop, history, reason: "tool_loop_stuck" } };
  if (pause) return { history, toolPlan, stop: pause };
  if (enqueueImage && results.some(({name,out}) => name === 'generate_image' && out?.imageBatchId)) {
    return {history,toolPlan,stop:{history,text:'已受理，正在后台绘制。你可以继续聊，完成后在这里和动态里看图。'}};
  }
  // 待办陈旧提醒：清单还有未完成项、又连着多轮没更新它，就补一条内部 system 自查。
  // 放在整轮工具结果之后（tool_calls 与 tool 结果必须相邻），只插提示、不改 stop。
  if (roundAdvanced) {
    const wroteTodo = results.some((item) => item?.name === "todo_write"
      && item.out?.text !== ABORTED_MARKER && item.out?.isError !== true);
    if (wroteTodo) loopState.lastTodoWriteRound = loopState.rounds;
    const staleReminder = checkTodoStale(loopState);
    if (staleReminder) history.push({ role: "system", content: staleReminder });
  }
  return { history, toolPlan };
}
