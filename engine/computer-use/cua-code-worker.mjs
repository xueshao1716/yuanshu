// cua-code-worker.mjs —— cua_run_code 的持久 REPL worker（2026-12-25，借鉴 DSH @deepseek-ai/dsh-cua 的 cua_run_code）
//
// 每个元枢会话一个 worker 线程，里面跑 Node REPL：
//   · const/let/function 声明跨调用保留；顶层 await 可用（Node REPL 的 top-level await）；
//   · 最后一条表达式的值作为本轮 return 值；顶层 return 不合法；
//   · 全局 cua 对象只通过 parentPort 请求宿主执行——授权、风险确认、审计都复用元枢现有 ComputerUseService；
//   · inspect(...) / console.* 只收集成日志，不直接写宿主 stdout。
// 说明：这不是强安全沙箱；不要在程序里碰宿主进程对象，模型指令也只应调用 cua。
import repl from 'node:repl';
import { PassThrough } from 'node:stream';
import util from 'node:util';
import { parentPort } from 'node:worker_threads';
import { stripTypeScriptTypes } from 'node:module';

const PROMPT_MAIN = '\u0001CUA_MAIN\u0001';
const MAX_LOGS = 200;
const MAX_VALUE_CHARS = 12000;

const input = new PassThrough();
const output = new PassThrough();
let outBuf = '';
let promptWaiter = null;
let results = [];
let errors = [];
let logs = [];

function pushLog(level, args) {
  if (logs.length >= MAX_LOGS) return;
  let text;
  try {
    text = args.map((v) => typeof v === 'string' ? v : util.inspect(v, { depth: 4, maxStringLength: 4000, breakLength: 120 })).join(' ');
  } catch { text = args.map(String).join(' '); }
  const clean = String(text).slice(0, 4000);
  // Node 25 对 stripTypeScriptTypes 的 ExperimentalWarning 属于运行时噪音，不带给模型。
  if (/ExperimentalWarning: stripTypeScriptTypes|Use `node --trace-warnings/.test(clean)) return;
  logs.push(`[${level}] ${clean}`);
}

// REPL 输出结束在 main 提示符或续行提示符 '| ' 时，说明这一行已经处理完（包括异步 await）。
function onOutput(chunk) {
  outBuf += chunk.toString('utf8');
  const kind = outBuf.endsWith(PROMPT_MAIN) ? 'main' : (outBuf.trimEnd().endsWith('|') ? 'cont' : null);
  if (!kind) return;
  outBuf = '';
  const done = promptWaiter;
  promptWaiter = null;
  done?.(kind);
}

function nextPrompt() {
  return new Promise((resolve) => { promptWaiter = resolve; });
}

output.on('data', onOutput);

// 劫持本 worker 内的 console / inspect，不污染宿主日志。
globalThis.inspect = (...vals) => pushLog('inspect', vals);
for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
  globalThis.console[level] = (...args) => pushLog(level, args);
}

// cua 代理：把方法调用发回宿主，由宿主注入的 computerTool 执行。
const pendingCalls = new Map();
let callSeq = 0;
function callHost(action, payload, hostId) {
  return new Promise((resolve, reject) => {
    const id = ++callSeq;
    pendingCalls.set(id, { resolve, reject, hostId });
    parentPort.postMessage({ type: 'call', id, action, payload: payload && typeof payload === 'object' ? payload : {} });
  });
}
const CUA_ACTIONS = new Set(['windows', 'observe', 'click', 'type', 'scroll', 'stop', 'move', 'drag', 'key', 'drive']);
const currentHostId = () => currentRunId;
let currentRunId = 0;
const cua = {
  status: () => callHost('status', {}, currentHostId()),
  windows: () => callHost('windows', {}, currentHostId()),
  observe: (options = {}) => callHost('observe', options || {}, currentHostId()),
  act: (action, options = {}) => {
    const a = String(action || '');
    if (!CUA_ACTIONS.has(a)) throw new Error(`不支持的电脑操作：${a}（可用：${[...CUA_ACTIONS].join(' / ')}）`);
    return callHost(a, options || {}, currentHostId());
  },
  listApps: () => callHost('windows', {}, currentHostId()),
};
for (const a of ['click', 'type', 'scroll', 'move', 'drag', 'key', 'drive', 'stop']) cua[a] = (options = {}) => cua.act(a, options);
globalThis.cua = cua;
// 说明支持 JS/TS；但程序不应 require/import——只提供 cua 与 inspect 这两个入口。
try { globalThis.require = () => { throw new Error('cua_run_code 不支持 require/import；请用 cua.* 方法或外层普通工具'); }; } catch {}
const nativeImport = globalThis.import;
try { globalThis.import = () => { throw new Error('cua_run_code 不支持 import；请用 cua.* 方法或外层普通工具'); }; } catch {}

// 必须在 repl.start 之前把 inspect/cua/console 挂到 globalThis：
// useGlobal:false 的 REPL 在创建时会复制一份全局环境，之后再改 globalThis 它看不见。
let replServer;
const initialPrompt = nextPrompt();
replServer = repl.start({
  prompt: PROMPT_MAIN,
  input,
  output,
  terminal: false,
  useGlobal: false,
  ignoreUndefined: true,
  writer: (v) => {
    // Node REPL 的错误对象也会进 writer；普通表达式值进 results。
    if (v instanceof Error) errors.push(v);
    else results.push(v);
    return '';
  },
});
replServer.on('error', (e) => errors.push(e instanceof Error ? e : new Error(String(e))));
// REPL 自己建了一个 console 代理；覆盖成我们的日志收集器（useGlobal:false 时 globalThis.console 不生效）。
try { replServer.context.console = globalThis.console; } catch {}

function safeValue(value) {
  if (value === undefined) return undefined;
  try { return JSON.parse(JSON.stringify(value)); } catch {}
  try { const s = util.inspect(value, { depth: 3, maxStringLength: 2000 }); return String(s).slice(0, MAX_VALUE_CHARS); } catch { return String(value).slice(0, MAX_VALUE_CHARS); }
}

async function runProgram(program) {
  let js;
  try {
    try { js = stripTypeScriptTypes(program, { mode: 'strip' }); }
    catch (e) { return { error: { kind: 'parse', message: String(e?.message || e).slice(0, 1200) }, logs: [] }; }
    results = []; errors = []; logs = [];
    const lines = String(js).split(/\r?\n/);
    let lastKind = 'main';
    for (const raw of lines) {
      if (!raw.trim()) continue;
      const before = errors.length;
      const p = nextPrompt();
      input.write(raw + '\n');
      const kind = await p;
      lastKind = kind;
      if (errors.length > before) {
        const e = errors[errors.length - 1];
        try { replServer.clearBufferedCommand(); } catch {}
        return { error: { kind: e?.kind || 'runtime', message: String(e?.message || e).slice(0, 2000) }, logs, results: safeValue(results.at(-1)) };
      }
    }
    if (lastKind === 'cont') {
      try { replServer.clearBufferedCommand(); } catch {}
      return { error: { kind: 'parse', message: '程序不完整（可能缺少右括号/引号，或最后是未完成的多行结构）' }, logs };
    }
    return { value: safeValue(results.at(-1)), logs };
  } catch (e) {
    try { replServer.clearBufferedCommand(); } catch {}
    return { error: { kind: 'runtime', message: String(e?.message || e).slice(0, 2000) }, logs };
  }
}

parentPort.on('message', (msg) => {
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'call-result') {
    const p = pendingCalls.get(msg.id);
    if (!p) return;
    pendingCalls.delete(msg.id);
    if (msg.ok) p.resolve(msg.value);
    else p.reject(new Error(String(msg.text || '电脑操作失败')));
    return;
  }
  if (msg.type === 'run') {
    if (currentRunId) {
      parentPort.postMessage({ type: 'done', id: msg.id, error: { kind: 'busy', message: '已有 cua_run_code 程序在执行' }, logs: [] });
      return;
    }
    currentRunId = msg.id;
    (async () => {
      const r = await runProgram(String(msg.program || ''));
      currentRunId = 0;
      parentPort.postMessage({ type: 'done', id: msg.id, ...r });
    })().catch((e) => {
      currentRunId = 0;
      parentPort.postMessage({ type: 'done', id: msg.id, error: { kind: 'runtime', message: String(e?.message || e).slice(0, 2000) }, logs });
    });
  }
});

initialPrompt.then(() => parentPort.postMessage({ type: 'ready' })).catch(() => parentPort.postMessage({ type: 'ready' }));
