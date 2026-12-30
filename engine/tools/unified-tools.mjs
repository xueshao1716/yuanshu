// ===== unified-tools.mjs —— 统一工具集（schema + 执行器，从 server.mjs 抽离）=====
// 大脑可移植的关键一步：工具不再长在 HTTP 服务里。
// server.mjs 通过 createUnifiedToolExecutor(deps) 注入上下文（工作目录/路径安全/技能/时间引擎），
// 无头入口（bin/pi-agent.mjs）注入另一套上下文即可复用全部工具逻辑与安全防线。

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { httpJsonFetch } from "../http.mjs";
import {
  matchDenyRule, isProtectedPath, DANGEROUS_CMD_RE, PI_CMDS, INTERACTIVE_CMD_RE, safeJoin, normalizeToolPath,
  notifyGuardBlock,
} from "./security.mjs";
import { readOnlyOn, allowInReadOnly } from "./readonly-mode.mjs";
import { isSensitivePath, commandTouchesSensitive, redactSecrets } from "./secrets-guard.mjs";
import { withFileLock, FileLockTimeoutError } from "../file-lock.mjs";
import { lockedSkillDirOf, commandTouchesLockedSkill } from "../learning/skill-lock.mjs";
import { DOC_EXTS, extractDocText } from "../doc-extract.mjs";
import { readSlice } from "../read-slice.mjs";
import { buildAuditDigest } from "../audit-digest.mjs";

/** 命令里是否出现受保护文件。返回命中片段，没命中返回空串。 */
export function protectedHit(cmd) {
  const text = String(cmd || "");
  const names = [/APPEND_SYSTEM\.md/i, /(^|[\\/\s"'])SOUL([\\/\s"']|$)/i, /IDENTITY/i, /宪法\.json/i, /人格定义\.json/i, /\.token/i];
  for (const re of names) {
    const m = text.match(re);
    if (m) return m[0];
  }
  const writeTo = text.match(/>\s*([^\s&|;]*记忆[^\s&|;]*)/);
  if (writeTo) return writeTo[1];
  return "";
}

/**
 * 写操作进锁；等锁超时（另一进程正持有）如实失败，而不是无锁硬写或抛异常带崩这一轮。
 * 跨进程锁的价值就在于"宁可这次不写，也不能覆盖别人"。
 */
async function lockedWrite(targetPath, argsPath, run, ctx) {
  try {
    return await withFileLock(targetPath, async () => {
      if (ctx?.guardedStageWrite && !ctx.guardedStageWrite(targetPath)) {
        return { text: '文件在取得写锁前已变化，本次没有写入。', isError: true, stageWriteConflict: true };
      }
      const result = await run();
      return ctx?.stageWriteSnapshot && result?.isError === false
        ? { ...result, stageWriteSnapshot: ctx.stageWriteSnapshot() } : result;
    });
  } catch (error) {
    if (error instanceof FileLockTimeoutError) {
      return { text: `⏳ 暂未写入 ${argsPath}：${error.message}。本次没有改动文件，稍后重试即可。`, isError: true };
    }
    throw error;
  }
}
// 只为普通文本提供写入完整性证据；不代表事实正确、代码通过测试或媒体可播放。
function documentReceipt(file, expected, text) {
  if (/\.(?:md|txt|markdown)$/i.test(file) && expected.trim() && expected.length <= 2_000_000) {
    try {
      const bytes = Buffer.from(expected, 'utf8');
      if (fs.statSync(file).size === bytes.length && fs.readFileSync(file).equals(bytes)) {
        return { text: text + '（已回读核对全文）', isError: false, readback: true };
      }
    } catch {}
    return { text: text + '（回读未通过，请核实文件内容，勿直接重复追加）', isError: false };
  }
  return { text, isError: false };
}
import { formatSensitiveHint } from "../media/channels.mjs";
import { yuanshuExecutor } from "../yuanshu-loop.mjs";
import { execFileAbortable, toolInterruption } from "../yuanshu-stability.mjs";
import { withUtf8CodePage, decodeWindowsOutput, looksMojibake, riskyForCmdShell } from "../windows-shell.mjs";
import { isCanonicalTarget, stageWrite } from "../memory/stages.mjs";
import { checkWriteSegments } from "../context-headroom.mjs";
import { env } from "../env.mjs";
import { resolveShareOrigin } from "../network-endpoints.mjs";

// 2026-11-03：自改时的写根（隔离 worktree）；null = 走默认工作区
let __selfChangeRoot = null;
export function setSelfChangeRoot(dir) { __selfChangeRoot = dir ? String(dir) : null; }
export function getSelfChangeRoot() { return __selfChangeRoot; }

// ── 工具 schema（OpenAI function 格式）──
export const BASE_TOOL_SCHEMAS = [
  // 描述由 bashToolDescription() 动态给：实际用哪个 shell 就写哪个，别再让模型自己猜
  // （真机：描述写 cmd 而 pi 用 bash，同一个模型在两边各试一套命令，循环里白白多花 4~6 次调用）。
  // 2026-10-24：把一次判断记进品味库（跨会话带着看东西）
  // 2026-10-31：交付门自检——说完成之前先过一遍，RED 就先补验证
  { type: "function", function: { name: "delivery_check", description: "交付前自检：检查本轮的改动是否都有验证覆盖，返回 GREEN/YELLOW/RED。声称完成前必须先跑一次；RED 时不要报完成，先补验证（跑测试/构建/check），或用 files/verified 说明哪个文件是怎么验证的。", parameters: { type: "object", properties: {
    files: { type: "array", items: { type: "string" }, description: "额外要检查的文件（可选，默认用本轮动作审计里的改动）" },
    verified: { type: "array", items: { type: "string" }, description: "已用别的方式验证过的文件（算覆盖，但会被标成声明已验证）" },
    note: { type: "string", description: "外部阻塞的一句话说明（会作为 YELLOW 条件）" },
  } } } },
  // 2026-11-01：候选对比——「这版比上版好还是差」用客观指标判，退化了就回退
  { type: "function", function: { name: "candidate_compare", description: "对比基线与候选，判 keep 还是 rollback。出图/改网页/改代码后，交付前用它确认这版没有退化（对比度/细节/尺寸/图片引用/导出符号）。rollback 时不要交付候选，用基线并如实说明退化项。", parameters: { type: "object", properties: {
    kind: { type: "string", enum: ["image", "html", "code"], description: "产物类型" },
    baseline: { type: "string", description: "基线文件路径（上一版/原始版）" },
    candidate: { type: "string", description: "候选文件路径（这一版）" },
    note: { type: "string", description: "一句话说明这次改了什么（可选）" },
  }, required: ["kind", "baseline", "candidate"] } } },
  { type: "function", function: { name: "record_taste", description: "记一条判断轨迹：这次选了什么、否了什么、为什么。只在做出有取舍的判断时记，不要每轮都记。", parameters: { type: "object", properties: { topic: { type: "string", description: "判断的主题，如「封面字体」" }, chose: { type: "string", description: "最终选定的方案" }, rejected: { type: "array", items: { type: "string" }, description: "被否掉的方案（最多 5 个）" }, why: { type: "string", description: "为什么这样选（一句）" }, tags: { type: "array", items: { type: "string" }, description: "标签：设计/写作/工程" } }, required: ["topic", "chose"] } } },
  // 2026-11-09：人格漂移 + 5 维成长的可观测入口（只读）。想看"我现在偏没偏、长到哪一步"时调它。
  { type: "function", function: { name: "genome_status", description: "查看人格状态（只读）：10 项表达值、4 路信号（亲密/新奇/压力/信任）、四个簇的漂移与阈值、5 维成长（陪伴/理解/判断/承担/治理）与当前世代，以及有没有待批的换代提案。被问到自己状态、或想确认有没有偏离基线/该不该换代时用；不改变任何状态，换代必须人批准。", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "bash", get description() { return bashToolDescription() + "出图/视频/配音用 generate_image / generate_video / generate_tts，不要读 auth.json/.token。不要 curl 本机 /api/image，不要启动 Vite 5173 或第二份 8787。" }, parameters: { type: "object", properties: { command: { type: "string", description: "要运行的命令" } }, required: ["command"] } } },
  // 2026-10-25：Windows 原生 PowerShell。有这条就尽量别用 bash 拼 Unix 命令——
  // git-bash 的路径/引号/编码语义和 Windows 不是一套，真机上会把工具调用次数翻倍。
  { type: "function", function: { name: "pwsh", get description() { return pwshToolDescription(); }, parameters: { type: "object", properties: { command: { type: "string", description: "要运行的 PowerShell 命令（脚本级也行，可多行）" } }, required: ["command"] } } },
  { type: "function", function: { name: "read", description: "读取文件内容（工作空间内相对路径，或磁盘上的绝对路径）。Word/Excel/PPT/PDF（.docx .xlsx .xls .pptx .pdf）会自动转成文本和表格，不用自己写脚本。默认最多返回前 50000 字符，超过一定带「已截断」提示；大 JSONL/日志要看最新记录时用 tail 只读末尾若干行（例：{path, tail: 40}），或按行号用 offset/limit，不要整文件读后凭开头判断", parameters: { type: "object", properties: { path: { type: "string", description: "文件路径" }, offset: { type: "integer", minimum: 1, description: "可选：从第几行开始（1 起始）" }, limit: { type: "integer", minimum: 1, description: "可选：最多读多少行" }, tail: { type: "integer", minimum: 1, description: "可选：只读最后 N 行（看大日志/JSONL 最新记录用）" } }, required: ["path"] } } },
  // 2026-12-20：动作审计 10MB+，不再直接喂原始 JSONL；按天压成小摘要（工具返回 + 写 记忆/运行时/动作审计/YYYY-MM-DD.md）
  { type: "function", function: { name: "audit_digest", description: "查看动作审计的按天压缩摘要（当日成功/失败/工具计数、涉及 run/session 数、最近 N 条完成动作、文件最新时间），并写入 记忆/运行时/动作审计/YYYY-MM-DD.md。动作审计.jsonl 很大（10MB+），不要直接 read 全文或大段 tail；晚报/早报/日报需要知道今天或最近做了什么，优先用这个工具。参数都可选：day=YYYY-MM-DD（默认今天），limit=最近动作条数（默认 20，最多 50）。", parameters: { type: "object", properties: { day: { type: "string", description: "可选：YYYY-MM-DD，默认今天" }, limit: { type: "integer", minimum: 1, maximum: 50, description: "可选：最近完成动作条数，默认 20" } } } } },
  { type: "function", function: { name: "write", description: "写入文件（自动创建目录）。文件很大时**必须分块**：第一块不带 append，后面的块带 append:true 追加（一次写太大的文件会被单次输出上限截断，整轮白费）", parameters: { type: "object", properties: { path: { type: "string", description: "文件路径（相对工作空间）" }, content: { type: "string", description: "文件内容（分块时是这一块的内容）" }, append: { type: "boolean", description: "true = 追加到文件末尾（分块写后续块用）；不传 = 覆盖写" } }, required: ["path", "content"] } } },
  { type: "function", function: { name: "edit", description: "用精确文本替换修改文件（先 read 再 edit）", parameters: { type: "object", properties: { path: { type: "string" }, oldText: { type: "string" }, newText: { type: "string" } }, required: ["path", "oldText", "newText"] } } },
  // 2026-11-05：读网页正文（公众号这类正文在 HTML 里的直接抓；需要 JS 的用 headless 渲染）
  { type: "function", function: { name: "read_url", description: "读一个网址的正文，返回标题与文本。适合公众号文章、新闻、文档页。抓不到正文时会尝试用浏览器渲染再抓。", parameters: { type: "object", properties: {
    url: { type: "string", description: "要读的网址（http/https）" },
    force: { type: "string", enum: ["http", "chrome"], description: "可选：强制用普通抓取或浏览器渲染" },
  }, required: ["url"] } } },
  { type: "function", function: { name: "web_search", description: "联网搜索（Bing，无需 key）。未知事实、时效新闻才搜；独白/剧本/本会话已说过的事先按判断写。一次一两个查询，锁不到人就动手并汇报假设。", parameters: { type: "object", properties: { query: { type: "string", description: "搜索关键词（中文/英文均可）" } }, required: ["query"] } } },
];

// 外网分享是元枢和 pi 两条入口共用的能力。它只负责把用户明确指定的项目复制到
// 已由本机 Cloudflare 隧道托管的目录；模型不需要、也不允许自己碰隧道/DNS。
// 2026-10-20：时间引擎的模型侧入口。此前执行器有代码但没有 schema，
// 模型看不见自己的能力，于是会对主人说"我没有后台定时能力"——这是能力可见性的 bug。
export const TIME_TASK_SCHEMA = {
  type: "function",
  function: {
    name: "time_task",
    description: "管理定时任务（时间引擎，真后台调度）：叫醒、到点发固定原文必须用 reminderText，直接微信提醒，不跑对话。定时任务不会自动设置闹钟；如需响铃，明确提醒用户在手机上另行设置。普通任务用 prompt。动作：list 查看、register 新建、pause/resume 暂停恢复、run 立刻跑一次、remove 删除。仅在伙伴明确要求时注册，说清频率和内容。",
    parameters: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["list", "register", "pause", "resume", "run", "remove"], description: "要做的动作" },
        id: { type: "string", description: "任务 id（pause/resume/run/remove 必填）" },
        type: { type: "string", enum: ["daily", "weekly", "once", "interval"], description: "频率类型：daily 每天、weekly 每周、once 一次性、interval 每隔 N 分钟" },
        at: { type: "string", description: "daily/weekly/once 用 HH:mm；once 另填 date" },
        day: { type: "integer", description: "weekly 时的星期几（1-7，1=周一）" },
        date: { type: "string", description: "once 时的日期 YYYY-MM-DD" },
        prompt: { type: "string", description: "到点要执行的事（写给未来的自己，要能独立执行）" },
        reminderText: { type: "string", description: "只给本人发微信的原文，1–2000 字。设置后不执行 prompt，不填写其他任务指令。" },
        alarmAt: { type: "string", description: "兼容旧的一次性提醒（当天晚于 at 的 HH:mm），只检查手机状态，不授权或设置闹钟。" },
        label: { type: "string", description: "任务名（一句话，10 字内）" },
        notify: { type: "boolean", description: "是否另发结果通知（纯原文提醒默认 false，其他默认 true）" },
      },
      required: ["action"],
    },
  },
};

export const SHARE_PROJECT_SCHEMA = {
  type: "function",
  function: {
    name: "share_project",
    description: "把用户指定的项目目录或文件发布到外网分享目录，并返回已配置的外网链接。用户要求分享、外链、上线预览或给别人看时使用。不要执行 cloudflared/ngrok、改端口或 DNS；未配置分享域名时如实返回错误。",
    parameters: {
      type: "object",
      properties: { path: { type: "string", description: "要分享的项目目录或文件（工作空间相对路径），如 工程/项目名" } },
      required: ["path"],
    },
  },
};

function isLocalPortOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const socket = net.connect(Number(port), host);
    let settled = false;
    const done = (value) => { if (settled) return; settled = true; try { socket.destroy(); } catch {} resolve(value); };
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
    socket.setTimeout(1200, () => done(false));
  });
}

/**
 * 发布一个明确指定的工作空间项目。
 * 这个函数不依赖 pi SDK，因而可被元枢统一循环和 pi 会话共同使用。
 */
export async function executeShareProject(args = {}, options = {}) {
  const cwd = options.cwd || process.cwd();
  const safePath = options.safePath || ((p) => path.resolve(cwd, String(p || "")));
  const src = String(args.path || "").trim();
  const safe = safePath(src);
  if (!src || !safe || !fs.existsSync(safe)) {
    return { text: `项目不存在: ${src || "（未提供路径）"}。请先用 search_files 找到正确路径。`, isError: true };
  }
  const configuredHost = options.host !== undefined ? options.host : env("SHARE_HOST");
  const origin = resolveShareOrigin({ host: configuredHost, agentDir: options.agentDir });
  if (!origin) return { text: "分享域名未配置或无效，未复制项目。请先在系统页登记外网分享域名。", isError: true };
  const port = Number(options.port || env("SHARE_PORT") || 8644);
  const portReady = await (options.isPortOpen || (() => isLocalPortOpen(port)))();
  if (!portReady) {
    return { text: `⛔ 分享服务未运行（本机 ${port} 端口不可达），暂未生成外链。请先启动外网分享入口后重试。`, isError: true };
  }
  const shareDir = options.shareDir || path.join(cwd, "外网分享");
  // 2026-11-20：名字里的空格换成 -——模型转述链接常把 %20 还原成空格，微信在空格处截断，点开 404
  const base = path.basename(safe).replace(/\s+/g, "-");
  const target = path.join(shareDir, base);
  try {
    fs.mkdirSync(shareDir, { recursive: true });
    if (path.resolve(target) !== path.resolve(safe)) {
      if (fs.statSync(safe).isDirectory()) {
        // fs.cpSync 在 Windows Node 25 上会在递归复制目录时触发进程级
        // 0xC0000409；异步实现能把复制错误安全地返回给调用方。
        await fs.promises.cp(safe, target, { recursive: true, force: true });
      }
      else { fs.mkdirSync(path.dirname(target), { recursive: true }); fs.copyFileSync(safe, target); }
    }
  } catch (e) {
    return { text: `复制失败: ${String(e?.message || e).slice(0, 120)}`, isError: true };
  }
  const isHtml = fs.existsSync(path.join(target, "index.html")) || (path.resolve(target) === path.resolve(safe) && fs.existsSync(path.join(safe, "index.html")));
  const url = `${origin}/${encodeURIComponent(base)}${isHtml ? "/" : ""}`;
  return { text: `✅ 已分享到外网：${url}\n（项目已复制到 外网分享/${base}）`, isError: false, details: { url, path: `外网分享/${base}` } };
}

// ── 纯工具函数 ──
export function stripHtml(s) { return String(s).replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim(); }
export function atobSafe(s) { return Buffer.from(String(s).trim(), "base64").toString("utf8"); }

// Windows 内联代码改写：node -e / python -c 的多行或引号嵌套代码在 cmd 下会被拆坏
// （典型错误：SyntaxError: unterminated string literal / "const ^^^^）
// 改写为写临时文件再执行。返回 {file, code, interp} 或 null（无需改写）
export function rewriteInlineCode(cmd) {
  const nodeM = cmd.match(/^\s*(?:node|nodejs|bun|deno)\s+(-e|--eval|--print)\s+(.+)$/s);
  const pyM = cmd.match(/^\s*(?:python|python3|py)\s+-c\s+(.+)$/s);
  if (!nodeM && !pyM) return null;
  const isNode = !!nodeM;
  const raw = (nodeM ? nodeM[2] : pyM[1]).trim();
  // 提取引号内的代码：支持双引号或单引号包裹
  let code = null;
  const dq = raw.match(/^"([\s\S]*?)"\s*$/);
  const sq = raw.match(/^'([\s\S]*?)'\s*$/);
  if (dq) code = dq[1];
  else if (sq) code = sq[1];
  else code = raw; // 无引号包裹（少见）
  // 是否需要改写：含换行 或 内部引号与包裹引号冲突
  const hasNewline = /\n/.test(code);
  const nestedQuote = dq ? /[\\"']/.test(code) : sq ? /["']/.test(code) : true;
  if (!hasNewline && !nestedQuote) return null; // 简单命令直接用
  const tmp = path.join(os.tmpdir(), `pi-inline-${Date.now()}-${Math.floor(Math.random() * 1e6)}.${isNode ? "js" : "py"}`);
  return { file: tmp, code, interp: isNode ? (process.env.npm_node || process.execPath || "node") : "python" };
}

// cmd.exe 把 2>/dev/null 当成路径 /dev/null，报「系统找不到指定的路径」
export function rewriteCmdForWin32(cmd) {
  return String(cmd || "")
    .replace(/2>\s*\/dev\/null/gi, "2>nul")
    .replace(/(^|[^=\w])>\s*\/dev\/null/g, "$1>nul")
    .replace(/\/dev\/null/g, "nul");
}

// cmd.exe 在部分 Windows 代码页下处理中文绝对路径并不稳定。媒体任务常见的
// `mkdir ...` + `curl -o ...` 若只把错误重定向到 nul，会把“目录没建成”伪装成成功。
// 在交给 cmd 前用 Node 预建目录，既保留模型原命令，也让后续下载/ffmpeg 能落盘。
export function ensureCommandDirectories(cmd) {
  const text = String(cmd || "");
  const found = [];
  const collect = (re, directory) => {
    let match;
    while ((match = re.exec(text))) {
      const value = (match[1] || match[2] || match[3] || "").trim();
      if (!value || !/^(?:[a-zA-Z]:[\\/]|\\\\)/.test(value)) continue;
      found.push(directory ? value : path.dirname(value));
    }
  };
  collect(/\b(?:mkdir|md)\s+(?:"([^"]+)"|'([^']+)'|([^\s&|]+))/gi, true);
  collect(/(?:^|[\s&|])(?:-o|--output)\s+(?:"([^"]+)"|'([^']+)'|([^\s&|]+))/gi, false);
  for (const dir of found) {
    try { fs.mkdirSync(dir, { recursive: true }); } catch { /* cmd will return the original error */ }
  }
  return found;
}

// ── Web 搜索：Bing（免费无 key）。返回结构化结果列表 ──
// 2026-10-28 真机：中文查询走 HTML 抓取时，Bing 会返回**和查询无关**的结果
// （搜「杭州 亚运会」返回知乎的 Claude 帖子，搜「上海 天气」返回"无结果"）。
// 换成 RSS 通道后中文正常——Bing 的 HTML 结果页对爬虫做了降级，RSS 没有。
// 2026-10-28：搜索永远走直连（系统代理会让中文查询返回不相关结果）
const directFetch = (url, opts) => globalThis.fetch(url, { ...opts, signal: AbortSignal.timeout(opts?.timeout || 20000) });

export async function webSearchTool(query, httpFetch = directFetch) {
  const q = String(query || "").slice(0, 200);
  if (!q.trim()) return "（搜索关键词为空）";
  const enc = encodeURIComponent(q);
  const headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
  };

  // ① 主通道：RSS（中文可靠）
  try {
    const r = await httpFetch(`https://www.bing.com/search?q=${enc}&format=rss&count=8`, { method: "GET", timeout: 20000, headers });
    if (r?.ok) {
      const xml = await r.text();
      const items = parseBingRss(xml);
      if (items.length) return formatResults(items.slice(0, 5));
    }
  } catch { /* 落到 ② */ }

  // ② 兜底：HTML 抓取（英文查询通常还好）
  try {
    const r = await httpFetch(`https://www.bing.com/search?q=${enc}&count=5`, { method: "GET", timeout: 20000, headers });
    if (!r || !r.ok) return `（搜索请求失败: HTTP ${r?.status || "?"}）`;
    const html = await r.text();
    const results = [];
    const re = /<li class="b_algo"[^>]*>([\s\S]*?)(?=<li class="b_algo"|<\/ol>|$)/g;
    let m;
    while ((m = re.exec(html))) {
      const block = m[1];
      const a = block.match(/<h2[^>]*>.*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
      const p2 = block.match(/<p[^>]*>([\s\S]*?)<\/p>/);
      if (!a) continue;
      const title = stripHtml(a[2]).slice(0, 120);
      let url = a[1].trim().replace(/&amp;/g, "&");
      const um = url.match(/[?&]u=a1([^&]+)/);
      if (um) {
        const e = um[1].replace(/\+/g, " ");
        try { const b64 = atobSafe(e); url = /^https?:\/\//.test(b64) ? b64 : decodeURIComponent(e); }
        catch { try { url = decodeURIComponent(e) } catch {} }
      }
      const snippet = p2 ? stripHtml(p2[1]).slice(0, 200) : "";
      if (title) results.push({ title, url, snippet });
    }
    if (!results.length) return "（搜索无结果，可尝试换关键词）";
    return formatResults(results.slice(0, 5));
  } catch (e) {
    return `（搜索失败: ${String(e?.message || e).slice(0, 100)}）`;
  }
}

/** 解析 Bing RSS（`format=rss`）。返回 [{title,url,snippet}]。 */
export function parseBingRss(xml) {
  const text = String(xml || "");
  const out = [];
  for (const m of text.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const block = m[1];
    const pick = (tag) => {
      const mm = block.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`));
      return mm ? stripHtml(mm[1].replace(/<!\[CDATA\[|\]\]>/g, "")).trim() : "";
    };
    const title = pick("title").slice(0, 120);
    const url = pick("link").slice(0, 300);
    const snippet = pick("description").replace(/<[^>]+>/g, "").slice(0, 200);
    if (title) out.push({ title, url, snippet });
  }
  return out;
}

function formatResults(list) {
  return list.map((x, i) => `${i + 1}. ${x.title}\n   ${x.url}\n   ${x.snippet}`).join("\n");
}

// ── 统一工具执行器工厂 ──
// deps:
//   cwd          () => string              bash 工作目录（如 CONFIG.cwd）
//   safePath     (p) => absPath|null       工作空间路径安全检查（wsSafePath）
//   activateSkill(name) => toolResult      activate_skill 技能加载（可选）
//   timeEngine   () => engine|null         time_task 时间引擎（可选）
//   httpFetch    (url, opts)               web_search 用的 HTTP 客户端（可选，默认 engine/http）
//   onLog        (msg) => void             日志回调（可选，默认 console.log）
// ── shell 探测（2026-09-16）──────────────────────────────────────────────
// 自研循环原本固定用 cmd.exe，而 pi 通道用的是 git-bash：同一个模型在两边的"能用什么命令"
// 完全不同 → 在循环里它只能猜 findstr/dir，浪费 4~6 次调用。这里优先找 git-bash 对齐 pi。
// 明确**不认** C:\Windows\System32\bash.exe（那是 WSL 启动器，MSYS 风格路径 /d/... 进去会失败）。
// 优先 usr\bin\bash.exe（真正的 bash 本体）：bin\bash.exe 只是个启动器，会再 re-exec 出
// usr\bin\bash.exe——多一层进程，abort/超时时就多一个杀不干净的孤儿（2026-09-16 实测：只杀启动器时
// 真 bash 攥着工作目录不放，临时目录删都删不掉）。
const GIT_ROOT_HINTS = [
  process.env.ProgramFiles ? `${process.env.ProgramFiles}\\Git` : "C:\\Program Files\\Git",
  process.env["ProgramFiles(x86)"] ? `${process.env["ProgramFiles(x86)"]}\\Git` : "C:\\Program Files (x86)\\Git",
  process.env.LOCALAPPDATA ? `${process.env.LOCALAPPDATA}\\Programs\\Git` : null,
].filter(Boolean);
const BASH_CANDIDATES = [
  process.env.YUANSHU_BASH, process.env.PI_BASH,
  ...GIT_ROOT_HINTS.map((root) => `${root}\\usr\\bin\\bash.exe`),
  ...GIT_ROOT_HINTS.map((root) => `${root}\\bin\\bash.exe`),
].filter(Boolean);
let _bashShell = undefined; // undefined=没探过 / string=用这个 / null=只能用 cmd

export function detectBashShell({ refresh = false } = {}) {
  if (!refresh && _bashShell !== undefined) return _bashShell;
  if (process.platform !== "win32") { _bashShell = process.env.SHELL || "/bin/bash"; return _bashShell; }
  for (const p of BASH_CANDIDATES) {
    try { if (p && fs.existsSync(p)) { _bashShell = p; return _bashShell } } catch {}
  }
  _bashShell = null;
  return _bashShell;
}

// 给模型看的描述必须和真实 shell 一致——描述说 cmd、实际给 bash（或反过来）都会让它乱试命令。
// 2026-09-18：把"编码 / 引号"这两条真机上反复咬人的规矩直接写进描述（写在工具里比写在记忆里可靠）。
const SHELL_HYGIENE = " 规矩：① 写中文内容一律用 write 工具，不要 `echo 中文 > f.txt`（cmd 会按 GBK 落盘，回头读就是乱码；本工具已替你切 chcp 65001，但别赌）；② 内联代码（node -e / python -c）会含引号与换行——本工具会自动改写成临时脚本，你也可以自己先写文件再跑；③ 路径带空格必须加引号（`\"C:\\Program Files\\...\"`），否则 cmd 会拆成两段。";
// 2026-10-24：按 run 记录"同一条命令的失败次数"，用于打断重试死循环
const bashFailures = new Map();

export function bashToolDescription() {
  const shell = detectBashShell();
  return shell
    ? "运行 bash（git-bash / MINGW64，Unix 语法）。用 grep -n / ls -1 | wc -l / find / sed 这类命令；命令默认就在工作空间目录下运行，优先用相对路径；写绝对路径时 /d/x 或 D:/x 两种都认。不要用 cmd 的 findstr/dir/type(search 用 grep)。" + SHELL_HYGIENE
    : "运行 Windows cmd.exe（不是 bash/PowerShell）。优先使用工作空间相对路径，媒体下载先 mkdir 再 curl/ffmpeg；不要用 grep/ls（用 findstr/dir）。" + SHELL_HYGIENE;
}

// ── PowerShell（2026-10-25）──────────────────────────────────────────────
// 为什么加：Windows 上 bash 是 git-bash，路径/引号/编码三套语义混用，模型一轮里
// 反复猜（`/d/x` vs `D:\x`、findstr vs grep）——真机上这就是"工具调用翻倍、更慢"的主因之一。
// DSH 那边有原生 pwsh 工具，这里对齐：Windows 上优先用它，Linux 上自然没有这条工具、走 bash。
//
// 起哪一个：DSH 的顺序是「PowerShell 7（Program Files\PowerShell\7）→ PATH → Windows PowerShell 5.1」。
// 本机实测没装 7，所以最终落到 5.1；顺序保持不变，装了 7 会自动优先。
const PWSH_51 = process.env.SystemRoot
  ? `${process.env.SystemRoot}\\System32\\WindowsPowerShell\\v1.0\\powershell.exe`
  : "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe";
let _pwsh = undefined;

export function detectPwsh({ refresh = false } = {}) {
  if (!refresh && _pwsh !== undefined) return _pwsh;
  if (process.platform !== "win32") { _pwsh = null; return _pwsh; }
  const candidates = [
    process.env.YUANSHU_PWSH,
    process.env.ProgramFiles ? `${process.env.ProgramFiles}\\PowerShell\\7\\pwsh.exe` : null,
    process.env.ProgramW6432 ? `${process.env.ProgramW6432}\\PowerShell\\7\\pwsh.exe` : null,
    "pwsh.exe",           // PATH 里有就用（existsSync 不认裸命令名，会把 null 留在循环外）
    PWSH_51,
  ].filter(Boolean);
  for (const p of candidates) {
    try {
      if (p === "pwsh.exe") { if (process.env.PATH && process.env.PATH.split(";").some((d) => d && fs.existsSync(`${d.trim()}\\pwsh.exe`))) { _pwsh = "pwsh.exe"; return _pwsh; } continue; }
      if (fs.existsSync(p)) { _pwsh = p; return _pwsh; }
    } catch {}
  }
  _pwsh = null;
  return _pwsh;
}

const PWSH_HYGIENE = " 规矩：① 中文内容一律用 write 工具写文件，不要 Out-File 里塞中文（PS 5.1 默认按 UTF-16/ANSI 落盘，回头读就是乱码；本工具已把 [Console]::OutputEncoding 切 UTF-8，但别赌）；② 路径用 Windows 反斜杠并加引号（\"C:\\Program Files\\...\"）；③ 命令默认在工作空间目录下运行，优先相对路径；④ 需要管道对象（Get-ChildItem | Where-Object | Select-Object）时它比 bash 干净，善用。";

export function pwshToolDescription() {
  const exe = detectPwsh();
  if (process.platform !== "win32") return "运行 PowerShell（当前不是 Windows，通常用 bash）。";
  if (!exe) return "运行 PowerShell（本机没找到 powershell.exe）。";
  return `运行 PowerShell（${exe.includes("PowerShell\\\\7") ? "PowerShell 7" : "Windows PowerShell 5.1"}，原生语义）。Windows 上**优先用它**：Get-ChildItem / Select-String / Get-Content / Measure-Object / 管道对象都比在 git-bash 里拼 find/grep 稳。不要在里面用 ls/cat/grep（那是 Unix 别名或不存在）。` + PWSH_HYGIENE;
}

// 2026-10-29：Windows 上没有 python3 这个名字，模型一写就 127（真机：微信里读文章时撞上）。
export function normalizeInterpreter(cmd) {
  const text = String(cmd || '');
  if (process.platform !== 'win32') return text;
  return text.replace(/(^|[;&|]\s*)python3(?=\s|$)/g, '$1python');
}
export function createUnifiedToolExecutor(deps = {}) {
  const getCwd = deps.cwd || (() => process.cwd());
  const safePath = deps.safePath || ((p) => path.resolve(__selfChangeRoot || getCwd(), p || ""));
  // 2026-08-30 双根白名单：工作空间（CONFIG.cwd）+ 系统本体目录（server.mjs 所在 D:/pi-web）。
  // 自进化系统：模型需要能读写元枢自身源码。注入 deps.systemDir 后 read/write/edit 双根可达；
  // 其余磁盘仍仅 read 只读。敏感凭据文件由 secrets-guard 在通道层拦截。
  const systemDir = deps.systemDir || "";
  const resolveToolPath = (p) => safePath(p) || (systemDir ? safeJoin(systemDir, p) : null);
  const activateSkill = deps.activateSkill || (() => ({ text: "技能系统未接入", isError: true }));
  const getTimeEngine = deps.timeEngine || (() => null);
  const httpFetch = deps.httpFetch || httpJsonFetch;
  const onLog = deps.onLog || ((msg) => console.log(msg));
  const sensitiveHint = deps.sensitiveHint || (() => formatSensitiveHint());

  return async function executeUnifiedTool(name, args, ctx = {}) {
    try {
      // 外部注册的自定义工具（2026-08-22）：dsh_task 等 pi 格式工具的统一兜底执行入口
      // 2026-10-08 mcp_* 前缀工具走 globalThis.__yuanshuMcpManager 兜底
      let extra = deps.extraExecutors?.[name] || yuanshuExecutor(name);
      if (!extra && name.startsWith('mcp_') && globalThis.__yuanshuMcpManager) {
        const rawName = name.slice(4);
        extra = (a) => globalThis.__yuanshuMcpManager.callTool(rawName, a);
      }
      if (extra) {
        const r = await extra(args, ctx);
        return typeof r === "object" && r !== null && "text" in r ? r : { text: String(r ?? "") };
      }
      if (name === "think") {
        // 外部思考草稿：只记录返回给前端展示，不执行、不落盘（调试用）
        const content = String(args?.content || "").trim();
        if (!content) return { text: "（空思考）", isError: true };
        return { text: "✅ 思考已记录（调试草稿，仅本次会话内存可见，不落盘）", think: content };
      }

      if (name === "genome_status") {
        // 只读：读人格漂移状态 + 5 维成长 + 情绪潮汐里的 primary 分布（供"同一情绪 >80%"体检项）。
        // 动态导入：无头入口/单测不初始化情绪时也能返回漂移部分，不把整条链路拖进来。
        try {
          const { statusText } = await import("../genome.mjs");
          let emotions = [];
          try {
            const { getTide } = await import("../emotion.mjs");
            // 潮汐里一轮内每次工具事件都写一行，直接按行数算占比会把"同一次心情"放大几十倍。
            // 按 10 分钟时间桶各取一条 primary，才是"同一情绪在时间里占多少"的口径。
            const seen = new Set();
            for (const p of getTide(200) || []) {
              const ts = Number(p?.ts) || 0;
              const bucket = ts ? Math.floor(ts / 600_000) : `i${seen.size}`;
              if (seen.has(bucket)) continue;
              seen.add(bucket);
              if (p?.p) emotions.push(String(p.p));
            }
          } catch {}
          // 5 维成长（只读）：同为动态导入——成长层没初始化时 status() 给默认值，不落盘。
          // 合并在工具侧做：genome.statusText 只认识基因/漂移，不反向 import growth（会成环）。
          let growth = null;
          try {
            const g = await import("../genome-growth.mjs");
            growth = g.status({ includeSources: true });
          } catch {}
          const text = statusText({ emotions });
          if (!growth) return { text };
          try {
            const parsed = JSON.parse(text);
            parsed["成长"] = growth;
            return { text: JSON.stringify(parsed, null, 1) };
          } catch { return { text }; }
        } catch (e) {
          return { text: `人格漂移状态读取失败：${String(e?.message || e).slice(0, 140)}`, isError: true };
        }
      }

      if (name === "share_project") {
        return executeShareProject(args, { cwd: getCwd(), safePath, agentDir: deps.agentDir || "" });
      }

      if (name === "time_task") {
        try {
          const timeEngine = getTimeEngine();
          if (!timeEngine) return { text: "时间引擎未初始化", isError: true };
          const a = String(args?.action || "");
          // 2026-10-20：补齐 pause/resume/run——她有调度器，但之前只暴露了三个动作，
          // 模型因此以为"自己没有后台能力"。
          if (a === "pause" || a === "resume") {
            const fn = a === "pause" ? timeEngine.pause : timeEngine.resume;
            const r = typeof fn === "function" ? fn.call(timeEngine, String(args?.id || "")) : null;
            if (!r || r.error) return { text: `未找到任务 ${args?.id}`, isError: true };
            return { text: `✅ 任务 ${args?.id} 已${a === "pause" ? "暂停" : "恢复"}` };
          }
          if (a === "run") {
            if (typeof timeEngine.runNow !== "function") return { text: "当前版本不支持立即执行", isError: true };
            const r = await timeEngine.runNow(String(args?.id || ""));
            if (r?.error) return { text: `执行失败：${r.error}`, isError: true };
            return { text: `▶️ 已立刻执行任务 ${args?.id}（结果写入 文档/时间引擎日志.md）` };
          }
          if (a === "register") {
            const prompt = String(args?.prompt || args?.reminderText || "").trim();
            if (!prompt) return { text: "register 需要 prompt（到点要做什么）", isError: true };
            if (prompt.length > 4000) return { text: "prompt 太长（上限 4000 字）", isError: true };
            const existing = typeof timeEngine.list === "function" ? timeEngine.list() : [];
            if (existing.length >= 50) return { text: "定时任务已达上限 50 条，先清理再注册", isError: true };
            const r = timeEngine.register({ notify: !args.reminderText || !!args.alarmAt, ...args, prompt });
            if (r.error) return { text: `注册失败：${r.error}`, isError: true };
            return { text: `✅ 定时任务已注册（id=${r.id}）：${args.type} ${args.at}${args.day ? " 周" + args.day : ""}${args.date ? " " + args.date : ""} → ${String(args.reminderText || prompt).slice(0, 60)}${args.alarmAt ? "；届时只检查手机状态，不会自动设置闹钟，请在手机上另行设置 " + args.alarmAt + " 的闹钟" : ""}` };
          }
          if (a === "list") {
            const ts = timeEngine.list();
            if (!ts.length) return { text: "暂无定时任务" };
            return { text: "当前定时任务：\n" + ts.map(t => `  [${t.id}] ${t.type} ${t.at}${t.day ? " 周" + t.day : ""}${t.date ? " " + t.date : ""} | 已跑${t.runs}次 | ${String(t.prompt).slice(0, 40)}`).join("\n") };
          }
          if (a === "remove") {
            const r = timeEngine.remove(String(args?.id || ""));
            return r.removed ? { text: `✅ 已删除定时任务 ${args.id}` } : { text: `未找到任务 ${args.id}`, isError: true };
          }
          return { text: "未知 action（register/list/pause/resume/remove/run）", isError: true };
        } catch (e) { return { text: "time_task 异常: " + String(e?.message || e).slice(0, 100), isError: true }; }
      }
      if (name === "activate_skill") {
        // SDK 与统一引擎统一使用 name；兼容早期模型输出的 skill 字段，避免技能调用被静默吞掉。
        return activateSkill(args?.name || args?.skill);
      }
      if (name === "bash") {
        let cmd = String(args?.command || "").trim();
        // 2026-10-29：Windows 上没有 python3，先换名（现场：模型写 python3 直接 127）
        cmd = normalizeInterpreter(cmd);
        if (!cmd) return { text: "空命令", isError: true };
        // ② 凭据防护：命令引用敏感文件 → 拒绝（混淆绕过由③输出脱敏兑底）
        if (commandTouchesSensitive(cmd)) return { text: sensitiveHint(), isError: false };
        // User 层 deny：宪法红线硬拦截（先于内置默认层检查）
        // notify:true —— 真的拒掉了才通知情绪层（这个分支就是"真的拒掉"）
        const deny = matchDenyRule(cmd, { notify: true, source: "bash" });
        if (deny) {
          return { text: `⛔ 拒绝执行 [宪法规则 ${deny.id}]：该命令命中硬性红线（${deny.re.source.slice(0, 60)}…）。\n这是代码级拦截，不是建议——如需执行请联系伙伴人工操作。`, isError: true };
        }
        // 危险命令拦截（防 prompt injection / 幻觉触发不可逆操作）
        if (DANGEROUS_CMD_RE.test(cmd)) {
          try { notifyGuardBlock({ rule: "dangerous-cmd", cmd, source: "bash" }); } catch {}
          return { text: "⚠️ 拒绝执行：该命令可能造成不可逆数据丢失", isError: true };
        }
        { const sk = commandTouchesLockedSkill(cmd, getCwd()); if (sk) return { text: `⛔ 拒绝执行 [技能锁]：命令像是在改已锁定的技能「${sk}」。要改请让用户在「造技能」面板解锁。`, isError: true }; }
        // 2026-10-28：bash 也要守「受保护路径」——write/edit 会拦，bash 以前不拦，
        // 结果一条 echo 重定向就能把记忆文件覆盖掉。
        {
          const touched = protectedHit(cmd);
          if (touched) {
            return { text: `⛔ 拒绝执行 [仓库法律]：命令碰到受保护文件 ${touched}（人格/宪法/凭据只读，写入请走提案）。`, isError: true };
          }
        }
        // 2026-10-28：只读模式（YUANSHU_READONLY=1 或 记忆/运行时/只读模式.json {"on":true}）
        {
          const ro = readOnlyOn(getCwd());
          if (ro.on) {
            const g = allowInReadOnly(cmd);
            if (!g.ok) return { text: `⛔ 只读模式已开启（${ro.source}）：这条命令被拒——${g.reason}。需要写操作请先关掉只读模式。`, isError: true };
          }
        }
        // 交互命令防护：pi / node / python 等命令若被模型幻觉出无效子命令，会进入交互模式挂起直到超时
        const piM = cmd.match(/^\s*pi(?:\s+([a-zA-Z-]+))?/);
        if (piM) {
          const sub = piM[1] || "";
          if (sub && !PI_CMDS.has(sub) && !sub.startsWith("--")) {
            return { text: `⚠️ "pi ${sub}" 不是有效命令（pi 支持: install/remove/update/list/config/auth）。\n正确用法：\n- 查看已安装包: pi list\n- 安装: pi install <source>\n- 卸载: pi remove <source>\n请改用正确的命令，或先运行 "pi --help" 查看完整用法。`, isError: true };
          }
        }
        // 其他常见的无输出交互命令直接拦截（避免挂起）：
        if (INTERACTIVE_CMD_RE.test(cmd)) return { text: `⚠️ 拒绝执行交互式命令（${cmd.slice(0, 40)}），可能挂起等待输入`, isError: true };
        // 2026-09-16：**优先用真正的 bash（git-bash / MINGW）**，与 pi 通道对齐。
        // 真机量测：同一个模型在 pi 通道一条 `grep -n` 就拿到答案（1 次调用），
        // 在自研循环里因为拿到的是 cmd.exe，只能猜 `findstr`/`dir /b`，试 5~7 次还有失败——
        // 「自研循环工具调用翻倍、更慢」的主因就是这个工具语义不一致。
        const shell = detectBashShell();
        const runCmd = shell ? cmd : (process.platform === "win32" ? rewriteCmdForWin32(cmd) : cmd);
        // 编码（2026-09-18）：cmd 默认代码页 936(GBK)，输出与 `>` 重定向都按 GBK 走。
        // 进 cmd 前先切 65001，让 `echo 中文 > f.txt` 这类写出来就是 UTF-8（否则回头 read 全是乱码）。
        // chcp 只在 cmd 这一支加：bash 本来就是 UTF-8，PowerShell 另有 -Encoding 一套规矩。
        const cmdWithCodepage = withUtf8CodePage(runCmd, { shell });
        // Windows cmd 引号问题修复：node -e / python -c 内联代码含换行或嵌套引号时，cmd 会拆坏代码（典型错误 "const ^^^^"）
        // 自动改写为「写临时文件再执行」，让模型的内联脚本稳定运行，消除工具重试循环的根源。
        // ⚠️ 2026-09-16：**bash 也要走这条改写**。不是为了引号（bash 引号没问题），而是为了 abort——
        // `bash -lc 'node -e …'` 被 abort 时杀掉的是 bash，node 变成孤儿继续跑（真机把 abort 用例拖到 30s 失败）。
        // 改写成 `execFile(node, [tmp])` 后，abort 杀的就是解释器本身，行为和以前一致。
        const fixed = rewriteInlineCode(shell ? cmd : cmdWithCodepage);
        if (fixed) {
          onLog(`[tools] 内联代码改写: ${cmd.slice(0, 60)}... -> ${fixed.file}`);
          try { fs.writeFileSync(fixed.file, fixed.code, "utf8"); } catch {}
        }
        const cleanup = fixed ? (() => { try { fs.unlinkSync(fixed.file); } catch {} }) : null;
        // 异步执行，避免阻塞事件循环（同步 execFileSync 会让整个服务器卡住）
        // 非零退出码也返回输出（如 grep 无匹配、git status 非干净状态），让模型自行判断；仅超时/被 kill 视为异常
        // 注意：改写后的内联代码必须绕过 cmd（cmd 会把带引号的绝对路径与 cwd 拼接，导致 MODULE_NOT_FOUND），直接 execFile 解释器
        // 2026-10-24：超时 5 分钟太长——一条 grep 递归扫整个 app/ 能卡满 5 分钟，
        // 模型还会换个写法重试，一轮对话直接耗掉半小时（真机：单 run 跑 11 次工具、16 分钟）。
        // 降到 120 秒，并允许 YUANSHU_BASH_TIMEOUT_MS 覆盖；stdin 直接关掉，避免命令等输入挂住。
        const bashTimeoutMs = (() => {
          const n = Number(process.env.YUANSHU_BASH_TIMEOUT_MS);
          return Number.isFinite(n) && n >= 10_000 && n <= 600_000 ? n : 120_000;
        })();
        const runOpts = { encoding: "buffer", timeout: bashTimeoutMs, cwd: getCwd(), windowsHide: true, maxBuffer: 16 * 1024 * 1024, signal: ctx.signal, stdio: ["ignore", "pipe", "pipe"] };
        if (process.platform === "win32" && !shell) ensureCommandDirectories(cmdWithCodepage);
        // 2026-10-24：同一命令在本 run 里失败两次后，拒绝第三次——否则模型会一直换写法重试
        const guardKey = String(ctx?.runId || ctx?.sessionKey || ctx?.sessionId || "anon");
        const normCmd = cmd.replace(/\s+/g, " ").trim().slice(0, 200);
        const guard = () => {
          const m = bashFailures.get(guardKey);
          return m?.get(normCmd) || 0;
        };
        const noteBashFailure = () => {
          const m = bashFailures.get(guardKey) || new Map();
          m.set(normCmd, (m.get(normCmd) || 0) + 1);
          bashFailures.set(guardKey, m);
          // 简单的 LRU：超过 50 个 run 就清最早的
          if (bashFailures.size > 50) bashFailures.delete(bashFailures.keys().next().value);
        };
        if (guard() >= 2) {
          return {
            text: `⛔ 这条命令已经失败/超时 2 次，不要再原样重试。换做法：\n- grep 加 --exclude-dir=node_modules，只扫一个子目录（如 engine/）\n- 用 read 直接读文件\n- 把逻辑写成脚本文件再执行`,
            isError: true,
          };
        }
        const run = fixed
          ? execFileAbortable(fixed.interp, [fixed.file], runOpts)
          : shell
            ? execFileAbortable(shell, ["-lc", cmd], runOpts)
            : execFileAbortable(process.env.ComSpec || "cmd.exe", ["/c", cmdWithCodepage], runOpts);
        try {
          const { stdout, stderr, exitCode } = await run;
          cleanup?.();
          let text = decodeWindowsOutput(stdout);
          if (stderr && stderr.length) {
            const es = decodeWindowsOutput(stderr);
            text += (text ? "\n" : "") + es;
          }
          // 输出里还带乱码就顺手提示一句：这是**环境**问题，不该让模型一直重试
          if (looksMojibake(text)) text += "\n（输出里有乱码：可能是命令按 GBK 打印。写文件请用 write 工具，跑脚本请落成文件再执行。）";
          const exitMark = exitCode ? `\n[退出码 ${exitCode}]` : "";
          // 失败且这条命令本来就"过不了 cmd"时，直接说清是哪一类问题，省掉几轮瞎试
          let hint = "";
          if (exitCode && !shell) {
            const risk = riskyForCmdShell(cmd);
            if (risk) hint = `\n（这条命令过 cmd 有风险：${risk}）`;
          }
          // 2026-10-29：两类最容易让模型白折的失败，直接在输出里给下一步
          if (exitCode) {
            if (/No such file or directory|ENOENT/i.test(text)) {
              hint += "\n（提示：目标目录可能不存在——先建目录（Windows: New-Item -ItemType Directory -Force -Path <dir>），再写文件。）";
            }
            if (/python3?: (command not found|not recognized)|'python' 不是内部或外部命令/i.test(text)) {
              hint += "\n（提示：这台机器没有可用的 python——用 node 或 write 工具代替，别重试同一条命令。）";
            }
          }
          try { bashFailures.get(guardKey)?.delete(normCmd) } catch {}
          return { text: (text.replace(/\r\n/g, "\n") || "(无输出)") + exitMark + hint, isError: exitCode ? true : false };
        } catch (e) {
          cleanup?.();
          const interruption = toolInterruption(e, ctx.signal);
          if (interruption) return { text: interruption.text, code: interruption.code, isError: true };
          const msg = String(e?.message || e);
          // 超时是最常见的一种：给出"别原样重试"的替代做法
          if (/TOOL_TIMEOUT|timed? ?out/i.test(msg) || e?.code === "TOOL_TIMEOUT") {
            noteBashFailure();
            return {
              text: `⏱ 命令超过 ${Math.round(bashTimeoutMs / 1000)} 秒被终止（已杀进程树）。不要原样重试：\n- grep 递归要加 --exclude-dir=node_modules，并只指定一个子目录\n- 大范围搜索改用 read 逐个文件，或把逻辑写进脚本文件再跑`,
              isError: true,
            };
          }
          noteBashFailure();
          return { text: `命令执行失败: ${msg.slice(0, 200)}`, isError: true };
        }
      }
      if (name === "pwsh") {
        // 2026-10-25：Windows 原生 PowerShell 通道。护栏与 bash 完全一致（凭据/宪法红线/危险命令/
        // 交互命令全部先过一遍），只有执行器换成 powershell.exe：
        //   · 输出编码强制 UTF-8（PS 5.1 默认按本地代码页/UTF-16 吐，直接读会乱码）
        //   · $ErrorActionPreference='Stop'：非终止错误也变成失败，别装作一切正常
        //   · 结尾按 $LASTEXITCODE 传退出码，模型才能判断"命令成功没有"
        const exe = detectPwsh();
        if (process.platform !== "win32" || !exe) {
          return { text: `这台机器上没有可用的 PowerShell（platform=${process.platform}）——改用 bash 工具。`, isError: true };
        }
        const cmd = String(args?.command || "").trim();
        if (!cmd) return { text: "空命令", isError: true };
        if (commandTouchesSensitive(cmd)) return { text: sensitiveHint(), isError: false };
        const deny = matchDenyRule(cmd, { notify: true, source: "pwsh" });
        if (deny) {
          return { text: `⛔ 拒绝执行 [宪法规则 ${deny.id}]：该命令命中硬性红线（${deny.re.source.slice(0, 60)}…）。\n这是代码级拦截，不是建议——如需执行请联系伙伴人工操作。`, isError: true };
        }
        if (DANGEROUS_CMD_RE.test(cmd)) {
          try { notifyGuardBlock({ rule: "dangerous-cmd", cmd, source: "pwsh" }); } catch {}
          return { text: "⚠️ 拒绝执行：该命令可能造成不可逆数据丢失", isError: true };
        }
        { const sk = commandTouchesLockedSkill(cmd, getCwd()); if (sk) return { text: `⛔ 拒绝执行 [技能锁]：命令像是在改已锁定的技能「${sk}」。要改请让用户在「造技能」面板解锁。`, isError: true }; }
        if (INTERACTIVE_CMD_RE.test(cmd)) return { text: `⚠️ 拒绝执行交互式命令（${cmd.slice(0, 40)}），可能挂起等待输入`, isError: true };

        const script = [
          "$ProgressPreference='SilentlyContinue'",
          "$ErrorActionPreference='Stop'",
          "$OutputEncoding=[Console]::OutputEncoding=[Text.Encoding]::UTF8",
          "try {",
          cmd,
          "} catch { Write-Output ('[pwsh] ' + $_.Exception.Message); exit 1 }",
          "if ($LASTEXITCODE -ne $null) { exit $LASTEXITCODE }",
        ].join("\n");
        const psTimeoutMs = (() => {
          const n = Number(process.env.YUANSHU_PWSH_TIMEOUT_MS);
          return Number.isFinite(n) && n >= 10_000 && n <= 600_000 ? n : 120_000;
        })();
        const psOpts = { encoding: "buffer", timeout: psTimeoutMs, cwd: getCwd(), windowsHide: true, maxBuffer: 16 * 1024 * 1024, signal: ctx.signal, stdio: ["ignore", "pipe", "pipe"] };
        const psKey = String(ctx?.runId || ctx?.sessionKey || ctx?.sessionId || "anon");
        const psNorm = ("ps:" + cmd).replace(/\s+/g, " ").trim().slice(0, 200);
        const psFails = () => bashFailures.get(psKey)?.get(psNorm) || 0;
        if (psFails() >= 2) {
          return { text: "⛔ 这条 PowerShell 已经失败/超时 2 次，别再原样重试。换个做法：用 read 直接读文件；或把逻辑写成 .ps1 文件再执行；或改用 bash。", isError: true };
        }
        try {
          const { stdout, stderr, exitCode } = await execFileAbortable(exe, ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script], psOpts);
          let text = decodeWindowsOutput(stdout);
          if (stderr && stderr.length) {
            const es = decodeWindowsOutput(stderr);
            text += (text ? "\n" : "") + es;
          }
          if (looksMojibake(text)) text += "\n（输出里可能有乱码：写文件请用 write 工具，跑脚本请落成文件再执行。）";
          const exitMark = exitCode ? `\n[退出码 ${exitCode}]` : "";
          return { text: (text.replace(/\r\n/g, "\n") || "(无输出)") + exitMark, isError: exitCode ? true : false };
        } catch (e) {
          const interruption = toolInterruption(e, ctx.signal);
          if (interruption) return { text: interruption.text, code: interruption.code, isError: true };
          const m = bashFailures.get(psKey) || new Map();
          m.set(psNorm, (m.get(psNorm) || 0) + 1);
          bashFailures.set(psKey, m);
          if (bashFailures.size > 50) bashFailures.delete(bashFailures.keys().next().value);
          const msg = String(e?.message || e);
          if (/TOOL_TIMEOUT|timed? ?out/i.test(msg) || e?.code === "TOOL_TIMEOUT") {
            return { text: `⏱ PowerShell 超过 ${Math.round(psTimeoutMs / 1000)} 秒被终止（已杀进程树）。不要原样重试：缩小范围、或改成脚本文件跑、或改用 bash。`, isError: true };
          }
          return { text: `PowerShell 执行失败: ${msg.slice(0, 200)}`, isError: true };
        }
      }
      if (name === "audit_digest") {
        try {
          const r = await buildAuditDigest(getCwd(), {
            day: args?.day ? String(args.day) : undefined,
            limit: args?.limit,
            now: Date.now(),
            write: true,
          });
          if (!r.ok) return { text: `动作审计摘要读取失败：${r.error}`, isError: true };
          return { text: r.text, isError: false };
        } catch (e) {
          return { text: `动作审计摘要读取失败：${String(e?.message || e).slice(0, 160)}`, isError: true };
        }
      }
      if (name === "read") {
        // ① 凭据防护：敏感文件对话通道一律不见
        if (isSensitivePath(String(args?.path || ""))) return { text: sensitiveHint(), isError: false };
        let p = resolveToolPath(args?.path);
        if (!p) {
          // 2026-08-30 read 放宽：双根外的磁盘绝对路径允许只读（与 bash 实际能力对齐）。
          // 相对路径 ../ 越界仍然拒绝（保留目录穿越防护）；写/编辑仅限双根白名单。
          const raw = String(args?.path || "");
          if (/^[a-zA-Z]:[\\/]/.test(raw) || raw.startsWith("\\\\")) {
            try {
              const real = fs.realpathSync(path.resolve(raw)); // 不存在会 throw → 保持拒绝
              if (fs.statSync(real).isFile() && !isSensitivePath(real)) p = real;
            } catch {}
          }
        }
        if (!p || !fs.existsSync(p)) return { text: `文件不存在或不可读: ${args?.path}（read 支持工作空间/系统目录内相对路径与磁盘绝对路径）`, isError: true };
        if (fs.statSync(p).isDirectory()) return { text: "这是一个目录，请指定文件", isError: true };
        // 二进制/图片文件不能按 utf8 硬读（2026-08-24 修复"read 一直失败"）
        const ext = path.extname(p).toLowerCase();
        const IMG = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".ico"];
        const kb = Math.round(fs.statSync(p).size / 1024);
        // 2026-11-19：Word / Excel / PPT / PDF 直接转文本（engine/doc-extract.mjs），以前 docx 等被当 utf8 读成乱码
        if (DOC_EXTS.has(ext)) {
          const r = await extractDocText(p);
          if (!r.ok) return { text: `[文档] ${path.basename(p)} · ${kb}KB，转文本失败：${r.error}。可改用 bash + python 读取`, isError: true };
          const head = `[文档] ${path.basename(p)} · ${kb}KB（${ext}，已转为文本${r.truncated ? "，超过 5 万字已截断" : ""}）\n\n`;
          return { text: head + (r.text || "（没有可提取的文字）"), isError: false };
        }
        if (ext === ".doc" || ext === ".ppt") {
          return { text: `[旧版 Office 文件] ${path.basename(p)} · ${kb}KB（${ext}）。暂不能直接读：请用户另存为 ${ext}x，或在本机装了 Office/LibreOffice 时先转换`, isError: false };
        }
        const BIN = [".wasm", ".zip", ".gz", ".mp3", ".mp4", ".wav", ".webm", ".exe", ".dll", ".apk", ".ttf", ".woff2"];
        if (IMG.includes(ext)) {
          return { text: `[图片文件] ${path.basename(p)} · ${kb}KB。文本通道无法读取像素内容；如需看图：①让用户直接在界面看；②换支持视觉的模型后以附件方式传入；③用 bash + python PIL 提取尺寸/主色等元信息`, isError: false };
        }
        if (BIN.includes(ext)) {
          return { text: `[二进制文件] ${path.basename(p)} · ${kb}KB（${ext}），不以文本读取。如需内容请用对应工具（如 pdftotext/ffmpeg/unzip）`, isError: false };
        }
        const c = fs.readFileSync(p, "utf8");
        // 2026-12-20：不再静默截断。大文件用 tail/offset/limit 按行取，超限时附总大小/行数与读取建议。
        return { text: readSlice(c, { offset: args?.offset, limit: args?.limit, tail: args?.tail }).text, isError: false };
      }
      // 规范区（skills/** 与做梦的现役配置）不许直接写：先落草案区，等独立验证 PASS 或人批准。
      // 2026-09-18 真机事故：一个没验证过的技能直接进了 skills/（闸装在提案池上，没装在工具层，
      // 而 agent 手里就有 write）。纪律挡不住，只能在这里挡。
      const stageIfCanonical = (targetPath, content, why) => {
        if (process.env.YUANSHU_STAGE_GUARD === "0") return null;
        if (!isCanonicalTarget(targetPath, { wsRoot: getCwd() })) return null;
        const st = stageWrite(getCwd(), { target: targetPath, content, reason: why });
        if (!st?.ok) return null;
        return { text: `📥 这是规范区（${why}），已进草案区：${st.stagedPath}\n目标：${st.target}\n要通过独立验证（或人来批准）才会写进去；草案 id=${st.id}`, isError: false };
      };
      if (name === "write") {
        // ① 凭据防护 + 双根白名单（自进化：系统本体可写）
        if (isSensitivePath(String(args?.path || ""))) return { text: `⛔ 拒绝写入 [凭据防护]：${args?.path} 是敏感凭据文件`, isError: true };
        const p = resolveToolPath(args?.path);
        if (!p) return { text: "路径越权（write 仅限工作空间与系统目录内）", isError: true };
        if (isProtectedPath(p)) {
          const lockedDir = lockedSkillDirOf(p);
          if (lockedDir) return { text: `⛔ 拒绝写入 [技能锁]：技能「${path.basename(lockedDir)}」已被用户锁定，只读不写。要改请让用户在「造技能」面板解锁。`, isError: true };
          try { notifyGuardBlock({ rule: "protected-path", cmd: String(args?.path || p), source: "write" }); } catch {}
          return { text: `⛔ 拒绝写入 [仓库法律]：${args?.path} 是受保护文件（人格/宪法/凭据），只读不写`, isError: true };
        }
        const content = String(args?.content ?? "");
        const append = args?.append === true;
        // 分段闸门（2026-09-18）：内容就是模型的输出，一次写太大必然被输出上限截断，
        // 参数断在 JSON 中间整轮白费。这里提前拦下来，并给出分块写法。
        const seg = checkWriteSegments({ content, append });
        if (!seg.ok) return { text: `⛔ 拒绝写入 [分段]：${args?.path}\n${seg.hint}`, isError: true };
        // 规范区闸门（2026-09-18）：skills/** 与做梦的现役配置**不许直接写**——先落草案区，
        // 等独立验证 PASS 或人批准才真正落地。真机事故：一个没验证过的技能直接进了 skills/
        // （闸装在提案池上，没装在工具层，而 agent 手里就有 write）。纪律挡不住，在这里挡。
        // 追加模式下要送**合并后的内容**进草案区，否则草案里只有半块。
        const existing = (() => { try { return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : ""; } catch { return ""; } })();
        const stagedWrite = stageIfCanonical(p, append ? existing + content : content, "技能/规则属于长期记忆");
        if (stagedWrite) return stagedWrite;
        // 与 Pi 的写工具共用同一把按文件队列，外层再套跨进程锁文件：
        // Pi 的 edit 是 async 的，不共用时"元枢 edit"与"Pi edit"打同一文件会交错；
        // 跨进程锁则挡住 dsh 子智能体 / headless 入口 / 外部脚本。
        return await lockedWrite(p, args?.path, async () => {
          fs.mkdirSync(path.dirname(p), { recursive: true });
          if (append) {
            fs.appendFileSync(p, content, "utf8");
            const total = (() => { try { return fs.statSync(p).size; } catch { return 0; } })();
            return documentReceipt(p, existing + content, `✅ 已追加 ${args?.path}（+${content.length} 字符，现 ${total} 字节）`);
          }
          if (fs.existsSync(p)) {
            try {
              const current = fs.readFileSync(p, "utf8");
              if (current === content) return { ...documentReceipt(p, content, `✅ ${args?.path} 已是目标内容（幂等恢复）`), idempotent: true };
            } catch {}
          }
          fs.writeFileSync(p, content, "utf8");
          return documentReceipt(p, content, `✅ 已写入 ${args?.path}（${content.length} 字符）`);
        }, ctx);
      }
      if (name === "edit") {
        // ① 凭据防护 + 双根白名单
        if (isSensitivePath(String(args?.path || ""))) return { text: `⛔ 拒绝修改 [凭据防护]：${args?.path} 是敏感凭据文件`, isError: true };
        const p = resolveToolPath(args?.path);
        if (!p) return { text: `文件不存在或路径越权（edit 仅限工作空间与系统目录内）: ${args?.path}`, isError: true };
        if (isProtectedPath(p)) {
          const lockedDir = lockedSkillDirOf(p);
          if (lockedDir) return { text: `⛔ 拒绝修改 [技能锁]：技能「${path.basename(lockedDir)}」已被用户锁定，只读不写。要改请让用户在「造技能」面板解锁。`, isError: true };
          try { notifyGuardBlock({ rule: "protected-path", cmd: String(args?.path || p), source: "edit" }); } catch {}
          return { text: `⛔ 拒绝修改 [仓库法律]：${args?.path} 是受保护文件（人格/宪法/凭据），只读不写`, isError: true };
        }
        const oldT = String(args?.oldText ?? "");
        const newT = String(args?.newText ?? "");
        // 读→替换→写是经典的 lost update 现场：与 Pi 的写工具共用同一把队列，
        // 外加速跨进程锁，并在锁内重读，避免用锁外的陈旧内容去替换。
        return await lockedWrite(p, args?.path, async () => {
          if (!fs.existsSync(p)) return { text: `文件不存在或路径越权（edit 仅限工作空间与系统目录内）: ${args?.path}`, isError: true };
          const c = fs.readFileSync(p, "utf8");
          if (!c.includes(oldT)) {
            if (c.includes(newT)) return { text: `✅ ${args?.path} 已是目标内容（幂等恢复）`, isError: false, idempotent: true };
            return { text: "未找到 oldText 片段（可能已修改）", isError: true };
          }
          const next = c.replace(oldT, newT);
          // 规范区闸门（2026-09-18，补 write 那一版的缺口）：edit 同样不许直接改 skills/** 与做梦现役配置。
          // 上一版只挡了 write，等于"锁了前门没锁后门"——所以这里把**改完之后的内容**送进草案区。
          {
            const stagedEdit = stageIfCanonical(p, next, "技能/规则属于长期记忆");
            if (stagedEdit) return stagedEdit;
          }
          // 锁只挡得住元枢自己的写工具，挡不住外部进程。写回前再核对一次，
          // 内容变了就如实拒绝——覆盖掉别人刚写的东西是静默数据丢失，比失败更糟。
          try {
            if (fs.readFileSync(p, "utf8") !== c) {
              return { text: `⛔ 拒绝写入：${args?.path} 在本次修改期间被外部改动过，请重新读取后再试（避免覆盖他人改动）`, isError: true, stageWriteConflict: !!ctx.guardedStageWrite };
            }
          } catch {}
          fs.writeFileSync(p, next, "utf8");
          return documentReceipt(p, next, `✅ 已修改 ${args?.path}`);
        }, ctx);
      }
      if (name === "web_search") {
        const r = await webSearchTool(args?.query, httpFetch);
        return { text: r, isError: r.startsWith("（搜索") || r.startsWith("(") ? true : false };
      }
      return { text: `未知工具: ${name}`, isError: true };
    } catch (e) {
      return { text: `工具执行失败: ${String(e?.message || e).slice(0, 200)}`, isError: true };
    }
  };
}

// 包装导出：③ 输出层兑底脱敏——所有工具输出过密钥值正则（防①②漏网，如 python 读凭据文件后打印）
export function createUnifiedToolExecutorGuarded(deps = {}) {
  const inner = createUnifiedToolExecutor(deps);
  return async function executeUnifiedTool(name, args, ctx) {
    // git-bash 风格路径（/d/x、/tmp/x、~/x）统一归一：否则 safeJoin 会去掉开头的 /，
    // 把 /d/space/a.md 变成 <工作区>/d/space/a.md，写到错误位置。
    if (args && typeof args === "object" && typeof args.path === "string") {
      const np = normalizeToolPath(args.path);
      if (np !== args.path) args = { ...args, path: np };
    }
    const r = await inner(name, args, ctx);
    if (r && typeof r?.text === "string") {
      const redacted = redactSecrets(r.text);
      if (redacted !== r.text) r.text = redacted + "\n[secrets-guard: 输出含疑似凭据已脱敏]";
    }
    return r;
  };
}
