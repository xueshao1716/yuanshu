// engine/telemetry.mjs —— 分发主机自动问题上报（2026-10-13）
// 场景：分发出去的元枢自己发现异常（服务 crash / 被重启 / 连续模型失败），
// 仅在用户同意当前接收地址后发送结构化报告。
// 约束：①每日最多 3 条自动报告 ②只发规则模板提取的事实 ③开关可关 ④本机是工作台时不发（自己给自己发没意义）。

import { latestCrash } from "./crash-event.mjs";
import { createHash } from "node:crypto";
import { atomicWriteJson } from "./atomic-io.mjs";
import { readBuildInfo } from "./install-update.mjs";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { buildCrashReport, triageLine, diagnosability } from "./crash-report-spec.mjs";
import { newTicket, withTicket, ticketLine } from "./feedback-ticket.mjs";

const MAX_PER_DAY = 3;
// 2026-11-18：上报端点只从环境变量读，源码里不写任何私人域名；没配就不上报
const endpointUrl = () => String(process.env.YUANSHU_FEEDBACK_URL || "").trim();
const destination = url => createHash("sha256").update(url).digest("hex");
const permitted = (st, url) => st.enabled === true && (!url || st.destination === destination(url));
function validEndpoint(value) {
  try {
    const url = new URL(value);
    return !url.username && !url.password && (url.protocol === "https:" ||
      (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)));
  } catch { return false; }
}
export function feedbackBuild(root, version, supplied = process.env.YUANSHU_BUILD_COMMIT) {
  const sha = value => /^[0-9a-f]{7,40}$/i.test(String(value || "")) ? String(value).slice(0, 12) : "";
  if (sha(supplied)) return sha(supplied);
  const stamp = readBuildInfo(root);
  if (version && stamp?.version && stamp.version !== version) return "";
  return sha(stamp?.commit);
}
export function telemetryHealth(agentDir, devMachine = false) {
  const configured = !!endpointUrl();
  return { configured, destination:validEndpoint(endpointUrl()) ? new URL(endpointUrl()).origin : "",
    enabled:isEnabled(agentDir), devMachine, hasBuild:!!process.env.YUANSHU_BUILD_COMMIT,
    lastDecision:readReportLedger(agentDir,{limit:200}).find(x=>x.decision==='sent'||x.decision==='failed')?.decision || null };
}

function stateFile(agentDir) { return path.join(agentDir, "telemetry-state.json"); }

function loadState(agentDir) {
  try {
    const st = JSON.parse(fs.readFileSync(stateFile(agentDir), "utf8"));
    if (typeof st?.enabled === "boolean" && Array.isArray(st.sent) && Array.isArray(st.retries ?? [])) return st;
  } catch (err) {
    if (err.code === "ENOENT") return { enabled: true, sent: [] };
  }
  // 无法确认用户开关或去重记录时，保留原文件并暂停外发。
  return { enabled: false, unreadable: true, sent: [] };
}
function saveState(agentDir, st) {
  if (st.unreadable) return false;
  try {
    // 只保留 7 天内的发送记录（限频窗口用）
    const cutoff = Date.now() - 7 * 86400000;
    st.sent = (st.sent || []).filter(s => s.at >= cutoff);
    atomicWriteJson(stateFile(agentDir), st);
    return true;
  } catch { return false; }
}

/** 采集本机异常事实：crash.log 尾部 + watchdog 重启计数 + 模型失败计数（由调用方注入） */
// 2026-10-25 真机：43 条自动上报里有 23 条是 code=0 的正常退出（运维脚本 stop/update-restart 触发），
// 被当成 crash 报上去。正常退出不是崩溃——只有非 0 退出码或未捕获异常才算。
export function exitCodeOf(line) {
  const m = String(line || "").match(/\[exit\][^\n]*?code=(-?\d+)/i);
  return m ? Number(m[1]) : null;
}

// 同一次掉线可产生多次健康检查失败。只数 watchdog 实际记录的异常退出和后续拉起。
export function recentWatchdogRestarts(tail, now) {
  let pendingAt = null;
  let count = 0;
  for (const line of tail.split(/\r?\n/)) {
    const match = line.match(/^\[(\d{4}[-/]\d{1,2}[-/]\d{1,2}[ T]\d{1,2}:\d\d:\d\d)\] (.+)$/);
    if (!match) continue;
    const at = Date.parse(match[1].replaceAll("-", "/").replace("T", " "));
    if (!Number.isFinite(at) || at > now || now - at > 30 * 60000) continue;
    const exit = match[2].match(/^server 退出 code=(-?\d+|null) signal=(\w+)$/);
    if (exit) {
      const abnormal = exit[1] === "null" ? exit[2] === "SIGKILL" : !["0", "78"].includes(exit[1]);
      pendingAt = abnormal ? at : null;
    } else if (/^已启动 server \(pid \d+\)/.test(match[2])) {
      if (pendingAt !== null && at >= pendingAt) count++;
      pendingAt = null;
    } else if (match[2].startsWith("═══ 元枢守护")) {
      pendingAt = null;
    }
  }
  return count;
}

export function collectIncidents({ now = Date.now(), crashTail = "", watchdogTail = "", restartRecent, modelFailStreak = 0, version = "" } = {}) {
  const incidents = [];
  const crash = latestCrash(crashTail, now);
  if (crash) incidents.push(crash);
  // 2026-10-26：按验收标准补一份结构化报告（能定位的字段全在这）
  const primary = incidents[0];
  if (primary) {
    const stack = primary.stack || primary.summary || "";
    primary.report = buildCrashReport({
      version, commit: process.env.YUANSHU_BUILD_COMMIT || "",
      platform: process.platform, arch: process.arch, node: process.version,
      uptimeSec: primary.uptimeSec, kind: primary.kind,
      signature: String(stack).split("\n").slice(0, 2).join(" | ").slice(0, 200),
      stack, exitCode: primary.code ?? null,
    });
    if (primary.uptimeSec == null) primary.report.uptimeSec = null;
  }
  // 2026-10-28：原来 `watchdogRestarts > 0` 就上报——那是**累计值**，重启一次涨一点，
  // 结果每小时一个新工单（真机：15 条「重启 71/72/74/85 次」）。
  // 现在只报「近期真的在反复重启」，且数字分档让同一件事能命中同一条。
  const recent = restartRecent ?? recentWatchdogRestarts(watchdogTail, now);
  if (recent >= 3) {
    const bucket = recent >= 50 ? "50+" : recent >= 10 ? "10-49" : "3-9";
    incidents.push({ kind: "restart", summary: `watchdog 反复重启（近期 ${bucket} 次）` });
  }
  if (modelFailStreak >= 5) incidents.push({ kind: "model-fail", summary: `模型调用连续失败 ${modelFailStreak} 次` });
  return { version, os: `${os.type()} ${os.release()} ${os.arch()}`, incidents };
}

/** 去掉 pid/uptime/日期这些每次都变的部分，让"同一个根因"能命中同一条。 */
export function stableSummary(text) {
  return String(text || "")
    .replace(/pid=\d+/gi, "pid=*")
    .replace(/uptime=\d+s?/gi, "uptime=*")
    .replace(/\d{4}[-/]\d{1,2}[-/]\d{1,2}[ T]\d{1,2}:\d{2}(:\d{2})?/g, "<time>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

/**
 * 上报台账（2026-10-26）：每次**决定**都留一行（sent / skipped + 原因 + 摘要）。
 * 为什么需要：43 条收件箱里 23 条假警报，事后完全不知道当时为什么判定成崩溃。
 * 台账只留最近 200 行，放 agentDir 下，不进上报内容。
 */
export const REPORT_LEDGER = "上报台账.jsonl";

export function recordReport(agentDir, entry = {}) {
  try {
    const file = path.join(agentDir, REPORT_LEDGER);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, JSON.stringify({ at: Date.now(), ...entry }) + "\n", "utf8");
    const lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean);
    if (lines.length > 200) fs.writeFileSync(file, lines.slice(-100).join("\n") + "\n", "utf8");
    return true;
  } catch { return false; }
}

export function readReportLedger(agentDir, { limit = 20 } = {}) {
  try {
    const file = path.join(agentDir, REPORT_LEDGER);
    return fs.readFileSync(file, "utf8").split("\n").filter(Boolean).slice(-limit)
      .map((l) => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean).reverse();
  } catch { return [] }
}

const incidentKey = i => i.kind + ":" + (i.eventId || stableSummary(i.summary));

/** 有可上报的异常吗（且有当日余量、开关开着） */
export function shouldReport(agentDir, incidents, endpoint = endpointUrl()) {
  const st = loadState(agentDir);
  if (st.unreadable) return { ok: false, reason: "state_unavailable" };
  if (!permitted(st,endpoint)) return { ok: false, reason: "disabled" };
  const valid = (st.retries || []).filter(r=>r.at>=Date.now()-7*86400000);
  if (valid.length < st.retries?.length) {
    st.retries = valid;
    if (!saveState(agentDir,st)) return {ok:false,reason:"state_unavailable"};
  }
  const queue = valid.filter(r => r.payload && r.keys && r.kinds);
  if (!incidents.incidents.length && !queue.length) return { ok: false, reason: "nothing" };
  const today = new Date().toDateString();
  const sentToday = (st.sent || []).filter(s => new Date(s.at).toDateString() === today && s.kind !== "test").length;
  if (sentToday >= MAX_PER_DAY) return { ok: false, reason: "daily_limit" };
  // 去重：同 kind+summary 的 7 天内已发过就不重发。
  // 2026-10-25：summary 里带 pid 和 uptime，每次重启都是新串 → 去重形同虚设（真机刷了 20 条同根因）。
  // 这里把可变部分抹掉再比。
  const sent = new Set((st.sent || []).filter(s=>s.at >= Date.now()-7*86400000).flatMap(s=>s.keys || [s.key]));
  for (const r of queue) for (const key of r.keys) sent.add(key);
  const pending = incidents.incidents.filter(i=>!sent.has(incidentKey(i)));
  if (!pending.length && !queue.length) return { ok:false, reason:"duplicate" };
  return { ok:true, st, pending, queue };
}

// 只带退出事实及代码位置。原始异常消息、路径和上下文可能含有用户输入。
function diagnosticEvent(event) {
  if (event.kind !== "crash") return event;
  const frames = [];
  for (const line of (event.stack || "").split(/\r?\n/)) {
    if (!/^\s*at /.test(line)) continue;
    const normalized = line.replaceAll("\\", "/");
    const match = normalized.match(/(?:^|[ /(])((?:engine\/)?[\w.-]+\.[cm]?[jt]s:\d+:\d+)\)?\s*$/);
    if (!match) continue;
    const prefix = /\/(?:yuanshu|pi-workspace)\//i.test(normalized) ? "/yuanshu/" : "";
    const fn = normalized.match(/^\s*at ([\w.$<>]+) \(/)?.[1] || "<anonymous>";
    frames.push("    at " + fn + " (" + prefix + match[1] + ")");
  }
  const stack = frames.join("\n").slice(0,1200);
  const summary = [event.code == null ? "uncaughtException" : "[exit] code=" + event.code,
    event.uptimeSec != null && "uptime=" + event.uptimeSec + "s", frames[0]?.trim()].filter(Boolean).join(" ");
  const report = event.report && {...event.report, stack, signature:stack.slice(0,200) || summary};
  return {...event, stack, summary, report, context:undefined};
}

export function recordLocalIncidents(box, batch) {
  for (const event of batch.incidents) {
    const i = diagnosticEvent(event);
    const env = { ...i.report, version:batch.version, platform:process.platform,
      commit:process.env.YUANSHU_BUILD_COMMIT || "", occurredAt:i.occurredAt,
      eventId:i.eventId || incidentKey(i) + ":" + Math.floor(Date.now()/1800000) };
    const result=box.add({source:"local", type:"bug", installId:"local", env,
      title:"[自动上报] " + i.kind + ": " + i.summary,
      detail:["· " + i.kind + ": " + i.summary, i.stack].filter(Boolean).join("\n")});
    if (result?.error) throw Error(result.error);
  }
}

function reportPayload(incidents, ticket) {
  const primary = incidents.incidents[0];
  const payload = withTicket({
    type: "bug",
    title: `[自动上报] ${incidents.incidents[0].kind}: ${incidents.incidents[0].summary}`.slice(0, 120),
    // 2026-10-26：把**能定位**的事实都带上——分发的用户报回来一次就该够用。
    // （参考真实报告：只给 "server.mjs:2314:28 <- at listOnTimeout" 这种截断行，等于没报。）
    detail: [
      ...incidents.incidents.map(i => `· ${i.kind}: ${i.summary}`),
      incidents.incidents.some(i => i.stack) ? `\n--- stack ---\n${incidents.incidents.find(i => i.stack).stack}` : "",
      incidents.incidents.some(i => i.context) ? `\n--- context ---\n${incidents.incidents.find(i => i.context).context}` : "",
      `\n--- env ---`,
      `版本: v${incidents.version || "?"}`,
      `系统: ${incidents.os || "?"}`,
      `node: ${process.version} (${process.platform}/${process.arch})`,
      `\n[可定位性] ${incidents.incidents[0]?.report ? triageLine(incidents.incidents[0].report) : diagnosability(incidents.incidents[0]?.report || {}).level}`,
    ].filter(Boolean).join("\n").slice(0, 6000),
    // 2026-10-26：报告要能被"验收"——字段齐不齐、能不能定位、版本还支持吗
    env: incidents.incidents[0]?.report ? {
      eventId: primary.eventId, occurredAt: primary.occurredAt,
      version: incidents.incidents[0].report.version,
      commit: incidents.incidents[0].report.commit,
      platform: incidents.incidents[0].report.platform,
      arch: incidents.incidents[0].report.arch,
      node: incidents.incidents[0].report.node,
      uptimeSec: incidents.incidents[0].report.uptimeSec,
      signature: incidents.incidents[0].report.signature,
      exitCode: incidents.incidents[0].report.exitCode,
    } : {version:incidents.version, platform:process.platform, commit:process.env.YUANSHU_BUILD_COMMIT || ""},
    triage: incidents.incidents[0]?.report ? triageLine(incidents.incidents[0].report) : null,
    withDiagnostics: false, // 不发 crash.log 原文全文（避免夹带工作区路径与内容）
    contact: "auto-telemetry",
    ticketId: ticket?.ticketId || "",
    installId: ticket?.installId || "",
  });
  if (ticket) payload.detail += "\n" + ticketLine(ticket);
  return payload;
}

const sending = new Set();
export async function reportIncidents(agentDir, incidents, options = {}) {
  const dir = path.resolve(agentDir);
  if (sending.has(dir)) return {sent:false,reason:"busy"};
  sending.add(dir);
  try { return await deliver(dir,incidents,options); }
  finally { sending.delete(dir); }
}

async function deliver(agentDir, incidents, { fetch: f = globalThis.fetch, endpoint = endpointUrl() }) {
  if (!endpoint) return { sent: false, reason: "no_endpoint" };
  if (!validEndpoint(endpoint)) return { sent:false, reason:"invalid_endpoint" };
  const gate = shouldReport(agentDir, incidents, endpoint);
  if (!gate.ok) {
    if (gate.reason !== "nothing") recordReport(agentDir, { decision:"skipped", reason:gate.reason, kinds:incidents.incidents.map(i=>i.kind) });
    return { sent:false, reason:gate.reason };
  }
  const {st:initial, pending, queue} = gate;
  let kinds = pending.map(i=>i.kind);
  function fail(reason) {
    recordReport(agentDir, { decision: "failed", reason, kinds });
    return { sent: false, reason };
  }
  if (pending.length && queue.length < 21) {
    const keys = pending.map(incidentKey);
    let ticket = initial.retries?.find(r=>r.key===keys[0] && r.at>=Date.now()-86400000)?.ticket;
    try { ticket ||= newTicket(agentDir); } catch { return fail("ticket_unavailable"); }
    const payload = reportPayload({...incidents,incidents:pending.map(diagnosticEvent)},ticket);
    queue.push({at:Date.now(),keys,kinds,payload});
    initial.retries = queue;
    if (!saveState(agentDir,initial)) return fail("state_unavailable");
  }
  const {payload,keys} = queue[0];
  kinds = queue[0].kinds;
  try {
    const res = await f(endpoint, { method: "POST", redirect:"error", headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(15000) });
    if (!res.ok) return fail("http_" + res.status);
    const ack = await res.json().catch(() => null);
    if (ack?.ok !== true || typeof ack.id !== "string" || !ack.id.trim()) return fail("invalid_ack");
  } catch { return fail("network_error"); }
  const st = loadState(agentDir);
  if (st.unreadable) return fail("state_unavailable");
  if (st.destination !== initial.destination || !st.enabled ||
      !st.retries?.some(r=>r.payload?.ticketId===payload.ticketId)) return {sent:true};
  st.retries = queue.slice(1);
  st.sent = st.sent || [];
  // 2026-11-29 P0-2：存储侧的 key 必须和 shouldReport 的候选 key 同一套口径（都过 stableSummary），
  // 否则存的是「带 pid/uptime 的原始串」、比的是「抹掉 pid/uptime 的稳定串」，两边永远不等 → 去重形同虚设
  // （真机 inbox 刷了 20+ 条同根因、uptime 各 3s 的 crash，就是这里存 raw 比对 stable 造成的）。
  st.sent.push({ at:Date.now(), kind:kinds[0], keys });
  if (!saveState(agentDir, st)) return fail("state_unavailable");
  recordReport(agentDir, { decision: "sent", kinds, title:payload.title.slice(0,100) });
  return { sent: true };
}

export function setEnabled(agentDir, enabled, endpoint = endpointUrl()) {
  const st = loadState(agentDir);
  if (enabled && endpoint && !validEndpoint(endpoint)) throw new Error("请使用 HTTPS 上报地址");
  if (!enabled || !endpoint || st.destination !== destination(endpoint)) st.retries = [];
  if (enabled && endpoint) st.destination = destination(endpoint);
  else delete st.destination;
  st.enabled = !!enabled;
  if (!saveState(agentDir, st)) throw new Error("无法保存自动上报设置，请检查状态文件");
  return { enabled: st.enabled };
}
export function isEnabled(agentDir) { return permitted(loadState(agentDir),endpointUrl()); }
