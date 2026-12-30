// ===== delivery-gate.mjs —— 交付门：没有证据，不算完成（2026-10-31）=====
//
// 来源：天枢 Harness 的 deliver_task —— 说"完成"之前，先检查本轮改过的每个文件
// 有没有被验证覆盖，给 GREEN / YELLOW / RED。
//
// 元枢的病：她说"已修复/已验证"，但我们没有机制检查这句话。
// 现有材料是够的：动作审计（engine/tools/audit-gate.mjs）记了每次工具调用和结果，
// 只要把「改动」和「验证」从审计行里认出来，再做时间顺序判定即可。
//
// 判定语义（顺序很重要）：
//   · 改动 = 最后一次写某个文件的时间
//   · 覆盖 = 有一个验证动作发生在这次改动**之后**
//   · 失败项 → RED；有文件没被覆盖 → RED；只有外部阻塞 → YELLOW；全部覆盖 → GREEN
import path from "node:path";
import { createHash } from "node:crypto";
import { fileId, shellReceipt } from "./delivery-receipts.mjs";

export const CHANGE_TOOLS = new Set(["write", "edit", "apply_patch", "patch", "multiedit", "notebook_edit", "str_replace_editor"]);

/**
 * 临时探针/草稿路径不算交付物（2026-12-24）：
 * 分析型任务常把一次性验证脚本写到 tmp/、临时/、系统 Temp/，跑完看一眼输出就结束；
 * 这些文件不应让整轮被标记“检测到文件改动但没有验证、任务尚未完成”。
 * 只忽略临时目录，不忽略仓库里的正式交付文件。
 */
export function isScratchPath(file) {
  const p = String(file || "").replace(/\\/g, "/").replace(/^\.\//, "");
  if (!p) return false;
  return p.split("/").some(seg => /^(?:tmp|temp|\.tmp|临时)(?:[-_].*)?$/i.test(seg));
}
// 脚本里跑测试时命令本身看不到关键字（如 node scripts/run-tests.mjs），但输出里会有结果行
export const VERIFY_OUTPUT = /(\d+\s*(passed|passing|个?测试通过)|\bPASS\b|\bok\s*\d+|0\s*fail|tests?\s+\d+.*\bpass|全部通过|用例通过|通过\s*\d+)/i;
const VERIFY_CMD = /(npm\s+(run\s+)?(test|build|lint|check)|node\s+--test|node\s+--check|pytest|vitest|jest|tsc\b|go\s+test|cargo\s+(test|check)|评测|跑分|bench)/i;

/** 从审计行的 argsPreview 里抠路径（预览被截断到 80 字，所以用正则而不是 JSON.parse）。 */
export function pathOfRow(row) {
  if (row?.fileHint) return row.fileHint;
  const preview = String(row?.argsPreview || "");
  const token = preview.match(/"(?:path|file)"\s*:\s*("(?:\\.|[^"\\])*")/)?.[1];
  try { return token ? JSON.parse(token) : ""; } catch { return ""; }
}

// 多条断言可能超出审计预览长度。只保留路径摘要，不记录额外原文。
function targetId(file) {
  return createHash("sha256").update(path.posix.normalize(file.replace(/\\/g, "/"))).digest("hex").slice(0, 24);
}

export function claimTargetIds(args) {
  const claims = Array.isArray(args?.claims) ? args.claims : [args?.claim];
  return claims.slice(0, 8).filter(c => typeof c?.target === "string" && c.target.trim()
    && !c.command && String(c.kind).trim().toUpperCase() !== "NOT_EXISTS")
    .map(c => targetId(c.target.trim()));
}

function checkTargets(tool, row) {
  if (tool !== "verify_check") return undefined;
  if (Array.isArray(row.targetIds)) return row.targetIds;
  if (!row.argsPreview) return [""]; // 仅兼容同样缺失路径的旧回执
  try { return claimTargetIds(JSON.parse(row.argsPreview)); } catch { return []; }
}

const SOURCE_FILE = /\.(?:[cm]?[jt]sx?|py|go|rs|java|cpp|c|cs|rb|php|sh|ps1)$/i;
function checkCovers(check, file, write, cwd) {
  if (write && (check.scope !== write.scope || check.start <= write.index)) return false;
  const id = write?.row.fileId || (!write && file ? fileId(cwd,file) : undefined);
  if (check.syntax) {
    if (id && check.structured) return id === check.syntax;
    return /^node\s+--check\b/i.test(check.command) ? covers(check.command,file) : !!file && check.syntax === fileId(cwd,file);
  }
  // 源码需要测试/语法检查；对文件做断言不能代替运行检查。
  if (check.targets && SOURCE_FILE.test(file)) return false;
  if (check.files && id) return check.files.includes(id);
  return check.targets ? check.targets.includes(file ? targetId(file) : "") : covers(check.command, file);
}

/** 同一个文件的相对/绝对写法合并成一个（保留更长的那条，通常是绝对路径）。 */
export function dedupePaths(files = []) {
  const norm = (x) => String(x || "").replace(/\\/g, "/").replace(/^\.\//, "");
  const out = [];
  for (const f of files) {
    const n = norm(f);
    if (!n) continue;
    const dup = out.findIndex((k) => {
      const a = norm(k).toLowerCase(), b = n.toLowerCase();
      return a === b || a.endsWith("/" + b) || b.endsWith("/" + a);
    });
    if (dup < 0) out.push(String(f));
    else if (n.length > norm(out[dup]).length) out[dup] = String(f);
  }
  return out;
}

function commandOf(preview) {
  const token = preview.match(/"command"\s*:\s*("(?:\\.|[^"\\])*")/)?.[1];
  try { return token ? JSON.parse(token).trim() : ""; } catch { return ""; }
}

function isVerification(tool, command, output) {
  if (!["bash","pwsh","run_code"].includes(tool)) return false;
  if (!command || /[;&|\r\n]|node\s+--check\b/i.test(command)) return false;
  if (/^(?:rg|grep|echo|cat|type|Get-Content|Select-String|Write-Output)\s/i.test(command)) return false;
  if (/^(?:node|python3?)\s+-(?:e|c)\b/i.test(command)) return false;
  return /^node\s+--test(?:\s|$)/i.test(command) || VERIFY_OUTPUT.test(output);
}

// 只对完整的定向命令缩小范围。相对路径之间不能仅凭同名互相覆盖。
function covers(command, file) {
  const match = command.match(/^node\s+--(check|test)(?:\s+(.*))?$/i);
  if (!match) return true;
  const norm = s => path.posix.normalize(s.replace(/\\/g, "/"));
  const source = norm(file);
  const targets = (match[2]?.match(/"[^"]*"|'[^']*'|\S+/g) || [])
    .filter(s => !s.startsWith("-")).map(s => norm(s.replace(/^['"]|['"]$/g,"")));
  if (!targets.length) return match[1] === "test";
  return targets.some(target => {
    if (target === source) return true;
    const absolute = s => /^(?:[a-z]:)?\//i.test(s);
    if (absolute(target) !== absolute(source) &&
        (absolute(target) ? target.endsWith("/"+source) : source.endsWith("/"+target))) return true;
    if (match[1] !== "test" || !/\.(test|spec)\.[cm]?[jt]sx?$/.test(target)) return false;
    return path.posix.basename(target).replace(/\.(test|spec)\.[^.]+$/, "") === path.posix.parse(source).name;
  });
}

function noMatches(f) {
  return ["bash","pwsh"].includes(f.tool) && /^(?:rg|grep)\s+[^;&|<>\r\n$\x60]+$/.test(f.command) &&
    /^\s*(?:(?:\(无输出\)\s*)?\[退出码 1\]|(?:command exited with code|exit(?: code)?) 1)\s*$/i.test(f.error || f.output)
    && (!f.output || f.output === f.error || !f.error);
}

// 探索阶段的只读定位失败不应盖过已经完成且验证通过的交付。
// 仍保留权限、测试、构建等真实失败；这里只放过超时/路径猜错这类不会改变交付物的探查。
const EXPLORATION_COMMAND = /^(?:rg|grep|ls|cat|head|tail|pwd|Select-String|Get-Content|Get-ChildItem|Get-Location)(?:\s|$)/;
const EXPLORATION_MISSTEP = /(?:tim(?:e|ed)\s*out|execution\s+(?:has\s+)?reached\s+the\s+time\s+limit|no\s+such\s+file|path.*not\s+found|找不到.*(?:路径|文件)|达到时限|超时)/i;
function isExplorationFailure(f) {
  // 不根据截断的预览、复合命令、脚本或可执行外部程序的选项推断只读。
  if (!['bash','pwsh'].includes(f.tool) || f.command.length >= 160 || /[;\r\n&|<>$\x60(){}]/.test(f.command)) return false;
  const printRange = /^sed\s+-n\s+['"]?\d+(?:,\d+)?p['"]?\s+[\w./][\w./-]*$/.test(f.command);
  if (!printRange && !EXPLORATION_COMMAND.test(f.command)) return false;
  if (/^rg\s/.test(f.command) && /--pre|--hostname-bin/.test(f.command)) return false;
  const detail = [f.error, f.output].join(' ');
  return !/denied|permission|unauthorized|forbidden|拒绝|权限|未授权/i.test(detail) && EXPLORATION_MISSTEP.test(detail);
}


function unresolved(item, successes) {
  if (!item.keys.length) return true;
  return !item.keys.every(keys => keys.some(key =>
    successes.some(v => v.scope === item.scope && v.start > item.index && v.passed.includes(key))));
}

// A receipt belongs to the invocation that started it, not the latest tool
// with the same name. Order by append position even if the clock moves.
export function extractEvidence(rows = [], { successfulOnly = false } = {}) {
  const changes = new Map(), lastWrite = new Map(), readbacks = new Set();
  const verifications = [], failures = [], successes = [];
  const pending = new Map(), lastByTool = new Map();
  function recordWrite(row, index, scope, readback) {
    const file = pathOfRow(row);
    if (isScratchPath(file) || lastWrite.get(file)?.index > index) return;
    changes.set(file,Number(row.at) || 0);
    lastWrite.set(file,{row,index,scope});
    if (readback && file) readbacks.add(file);
    else readbacks.delete(file);
  }

  for (const [index,row] of rows.entries()) {
    const tool = String(row?.tool || '');
    const hash = String(row?.argsHash || '');
    const scope = JSON.stringify([row?.runId || '',row?.session || '']);
    const pair = JSON.stringify([scope,tool,hash]);
    if (row?.phase === 'before') {
      if (!pending.has(pair)) pending.set(pair,[]);
      pending.get(pair).push({row,index,scope});
      if (!hash) lastByTool.set(pair,row.argsPreview);
      continue;
    }
    if (row?.phase !== 'after') continue;
    const begin = pending.get(pair)?.shift();
    const before = begin?.row || row;
    const ok = row.ok === true;
    if (CHANGE_TOOLS.has(tool) && ok) recordWrite(before,index,scope,row.readback === true);
    const preview = String(before.argsPreview || row.argsPreview || (!hash && lastByTool.get(pair)) || '');
    const rawCommand = commandOf(preview);
    const command = rawCommand.replace(/^cd\s+(?:"[^"]+"|'[^']+'|[^\s;&|]+)\s*&&\s*(?=node\s+--test(?:\s|$))/i,'');
    const output = String(row.resultPreview || '');
    const targets = checkTargets(tool,before);
    const shell = before.shell || (['bash','pwsh'].includes(tool) ? shellReceipt(command,'.') : undefined);
    const syntax = shell?.kind === 'syntax' ? shell.target : undefined;
    const verify = !!syntax || shell?.kind === 'suite' || isVerification(tool,command,output);
    const claims = before.claims || [];
    const outcomes = row.outcomes?.length === claims.length ? row.outcomes : [];
    const keys = [], passed = [];
    if (claims.length) {
      for (const [i,claim] of claims.entries()) {
        if (ok || outcomes[i] === 'pass') passed.push(claim.key);
        else keys.push(outcomes[i] === 'source_failed' && claim.fallback
          ? [claim.key,claim.fallback] : [claim.key]);
      }
    } else {
      // Legacy assertions use exact identity. A corrected script/probe may
      // clear its own error, but running it isn't proof of source validity.
      const exact = hash || (targets ? preview : command);
      const retryable = targets || verify || (begin && ['bash','pwsh','run_code'].includes(tool));
      const ids = shell?.keys || (retryable && exact ? [tool+':'+exact] : []);
      if (ok && (!shell?.exitMarker || /(?:^|\n)exit=0\s*$/.test(output))) {
        passed.push(...ids);
        if (syntax) passed.push('syntax:'+syntax);
      }
      else if (!ok && (!shell?.keys.some(k=>k.startsWith('json:')) ||
        /(?:TypeError: .*indices|AttributeError: .*has no attribute)/.test(row.error || output))) {
        keys.push(...ids.map(k=>[k]));
      }
    }
    const item = {at:Number(row.at)||0,index,start:begin?.index ?? index,scope,keys,tool,ok};
    if (passed.length) successes.push({...item,passed});
    if (row.ok === false) failures.push({...item, error:String(row.error || '').slice(0,160),
      command:command.slice(0,160),output:(output || row.error || '').slice(0,240)});
    if (targets || verify) verifications.push({...item,targets,syntax,structured:!!before.shell,command:targets ? tool : command,
      files:claims.length ? claims.map(c=>c.target).filter(Boolean) : undefined,
      kinds:claims.filter((_,i)=>outcomes[i] !== 'pass').map(c=>c.kind),
      viaOutput:!targets && !syntax && !VERIFY_CMD.test(command)});
  }
  // Old delivery ledgers may only contain a before row. Completion requires
  // successful writes; a failed write never invalidates an earlier receipt.
  if (!successfulOnly) for (const queue of pending.values()) {
    for (const entry of queue) if (CHANGE_TOOLS.has(entry.row.tool)) recordWrite(entry.row,entry.index,entry.scope,false);
  }
  return {changes,verifications,failures,readbacks,lastWrite,successes};
}

/** 把多行输出压成一行可读摘要（日志/通知里不能换行）。 */
const oneLine = (value, max = 0) => {
  const s = String(value ?? "").replace(/\s+/g, " ").trim();
  return max > 0 ? s.slice(0, max) : s;
};

/**
 * RED 的结构化失败项（2026-11-08）。
 *
 * 事故现场只有一句「不能交付：13 次命令执行失败；8 个改动文件没被验证覆盖」——
 * 看不到到底是哪条命令、报了什么、没覆盖的是哪些文件。这里把失败命令与未覆盖文件
 * 整理成**可直接展示**的字段：失败数、前 3 条命令及输出摘要（各 ≤120 字）、未覆盖总数。
 */
export function summarizeFailures({ failedChecks = [], uncovered = [] } = {}) {
  const commands = (Array.isArray(failedChecks) ? failedChecks : []).slice(0, 3).map((f) => ({
    command: oneLine(f?.command || f?.tool || "命令", 100),
    output: oneLine(f?.output || f?.error || "（无输出）", 120),
  }));
  const files = Array.isArray(uncovered) ? uncovered : [];
  return { failedCount: Array.isArray(failedChecks) ? failedChecks.length : 0, failedCommands: commands, uncoveredTotal: files.length };
}

/**
 * 判定交付。纯函数，好测。
 * @param {{rows?: any[], changedFiles?: string[], blockers?: string[], verified?: string[]}} input
 * @returns {{verdict:'GREEN'|'YELLOW'|'RED', covered:string[], uncovered:string[], failedChecks:any[], reasons:string[], conditions:string[]}}
 */
export function judgeDelivery({ rows = [], changedFiles = [], blockers = [], verified = [], strictness = "normal", successfulOnly = false, cwd = "." } = {}) {
  // 2026-11-01：strictness 由脑区 verification 权重决定；
  // strict = 声明已验证不算覆盖，loose = 声明即视为覆盖。
  const declareCounts = strictness !== "strict";
  const { changes, verifications, failures, readbacks, lastWrite, successes } = extractEvidence(rows,{successfulOnly});
  // 显式给出的改动（比如调用方自己有清单）也要算
  for (const f of changedFiles) if (f && !changes.has(f)) changes.set(f, 0);
  // 显式声明的已验证文件：把它当成"有证据"，但要写进 conditions 里提醒
  const declared = new Set(verified.map((x) => String(x)));

  const covered = [];
  const uncovered = [];
  for (const file of changes.keys()) {
    const ok = readbacks.has(file) || verifications.some((v) =>
      v.ok && checkCovers(v, file, lastWrite.get(file), cwd));
    if (ok || (declareCounts && declared.has(file))) covered.push(file);
    else uncovered.push(file);
  }

  const exploratoryFailures = [], failedChecks = [];
  for (const f of failures) {
    if (!["bash","pwsh","run_code"].includes(f.tool) || noMatches(f) || !unresolved(f, successes)) continue;
    if (covered.length && !uncovered.length && isExplorationFailure(f)) exploratoryFailures.push(f);
    else failedChecks.push(f);
  }
  const failingVerify = verifications.filter(v => !v.ok && unresolved(v, successes));
  const uncoveredList = dedupePaths(uncovered);
  if (uncovered.includes('')) uncoveredList.push('（路径未知）');
  const structured = summarizeFailures({ failedChecks, uncovered: uncoveredList });
  const reasons = [];
  const conditions = [];

  if (failedChecks.length) reasons.push(`${failedChecks.length} 次命令执行失败`);
  if (failingVerify.length) reasons.push(`${failingVerify.length} 次验证没通过`);
  if (uncoveredList.length) reasons.push(`${uncoveredList.length} 个改动文件没被验证覆盖`);
  if (declared.size && declareCounts) conditions.push("部分文件是「声明已验证」，没有验证记录");

  let verdict = "GREEN";
  if (reasons.length) verdict = "RED";
  else if (blockers.length || conditions.length) verdict = strictness === "loose" ? "GREEN" : "YELLOW";
  for (const b of blockers) conditions.push(String(b));

  return {
    verdict,
    hasChanges: changes.size > 0,
    covered: dedupePaths(covered),
    uncovered: uncoveredList,
    uncoveredTotal: structured.uncoveredTotal,
    failedChecks,
    failedCount: structured.failedCount,
    failedCommands: structured.failedCommands,
    exploratoryFailures,
    failingVerify,
    reasons,
    conditions,
  };
}

/**
 * 结果落成可读结论（通知/事务台/工具回话用）。
 *
 * 2026-11-08：RED 不再是一句「不能交付」。要把失败项结构化带出来：
 * 失败命令数 + 前 3 条命令及输出摘要（各 ≤120 字）+ 未覆盖文件（前 5 + 总数）。
 * 第一行仍是「不能交付：…」，日志与既有读者不受影响；细节在后续行。
 */
export function describeVerdict(result) {
  const v = result?.verdict || "RED";
  if (v === "GREEN") return "改动都有验证覆盖，可以交付";
  if (v === "YELLOW") return `可以交付，但有条件：${(result.conditions || []).join("；") || "外部阻塞"}`;
  const parts = [...(result.reasons || [])];
  const lines = [`不能交付：${parts.join("；") || "证据不足"}`];
  const failed = Array.isArray(result.failedCommands) ? result.failedCommands : [];
  if (failed.length) {
    const total = Number(result.failedCount) || failed.length;
    lines.push(`失败命令（共 ${total} 次，前 ${failed.length} 条）：`);
    failed.slice(0, 3).forEach((f, i) => {
      const cmd = oneLine(f?.command || f?.tool || "命令", 100);
      const out = oneLine(f?.output || f?.error || "（无输出）", 120);
      lines.push(`${i + 1}. ${cmd} → ${out}`);
    });
  }
  const uncovered = Array.isArray(result.uncovered) ? result.uncovered : [];
  if (uncovered.length) {
    const total = Number(result.uncoveredTotal) || uncovered.length;
    lines.push(`未覆盖文件（共 ${total} 个，前 ${Math.min(5, uncovered.length)} 个）：${uncovered.slice(0, 5).join("、")}`);
  }
  return lines.join("\n");
}

/** 最近一次判定（按 runId 过滤），供接口用。 */
export function judgeRun({ rows = [], runId = "", changedFiles = [], verified = [], blockers = [], strictness = "normal", cwd = "." } = {}) {
  const scoped = runId ? rows.filter((r) => String(r.runId || "") === String(runId)) : rows;
  return judgeDelivery({ rows: scoped, changedFiles, verified, blockers, strictness, cwd });
}

// Completion uses successful tool receipts, not model prose or a declaration
// in delivery_check. A new write invalidates older verification, across resumes.
export function checkAuditedRunCompletion(rows, runId) {
  if (!runId) return { complete: true };

  const result = judgeDelivery({rows:rows.filter(r=>r?.runId === runId),strictness:'strict',successfulOnly:true});
  if (!result.hasChanges || result.verdict !== 'RED') return {complete:true};
  const parts = [];
  if (result.uncovered.length) {
    const files = result.uncovered.slice(0,3).map(f=>path.win32.basename(f).slice(0,80));
    const hint = result.uncovered.some(f=>SOURCE_FILE.test(f)) ? '请补做对应的语法检查或测试' : '请用 verify_check 核对实际文件';
    parts.push(files.join('、')+' 最后修改后缺少验证，'+hint);
  } else if (result.uncoveredTotal === 0 && !result.covered.length) {
    parts.push('缺少可对应到改动文件的验证记录');
  }
  if (result.failingVerify.length) {
    const labels = result.failingVerify.flatMap(v=>v.kinds?.length ? v.kinds : [
      v.syntax ? '语法检查' : /\blint\b/.test(v.command) ? 'lint' : v.tool]);
    parts.push(result.failingVerify.length+' 次验证仍未通过（'+[...new Set(labels)].slice(0,4).join('、')+'），请修正后复验');
  }
  const commands = result.failedChecks.filter(f=>!result.failingVerify.some(v=>v.index === f.index));
  if (commands.length) parts.push(commands.length+' 次命令失败未解决，请查看 delivery_check');
  return {complete:false,message:'检测到文件改动：'+parts.join('；')+'。任务尚未完成。'};
}
