// engine/feedback.mjs —— 反馈收集（bug 报告 + 改进意见）收件箱，2026-10-13
// 场景：分发出去的主机在系统页提交反馈 → POST 到它连接的工作台服务器 →
// 服务器落盘收件箱 → 开发者（服务器主人）在系统页查看、标记处理。
// 设计原则：①诊断信息显式征得同意才附带 ②绝不含令牌/密钥 ③追加式存储防覆盖。

import { analyze, describeReport, validateResolution } from "./feedback-analysis.mjs";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { randomUUID } from "node:crypto";

const MAX_TITLE = 120;
const MAX_DETAIL = 8000;
const MAX_ITEMS = 500;
const TYPES = new Set(["bug", "idea"]);
const RATE_LIMIT_MS = 12 * 60 * 60 * 1000; // 同 IP 12 小时内最多 N 条（防公开端点被刷）
const RATE_MAX = 8;

// 2026-10-13 自动分析：错误签名（规范化指纹）+ 粗分类，同机同错合并计数用
function classifyOf(title, detail) {
  const automatic = title.match(/^\[自动上报\]\s*(restart|model-fail|crash):/);
  if (automatic) return automatic[1];
  const s = `${title} ${detail}`.toLowerCase();
  if (/crash|崩溃|打不开|无法启动|起不来|启动即|connection error|403|500|502/.test(s)) return "crash";
  if (/慢|卡|性能|超时|timeout|memory|内存/.test(s)) return "perf";
  if (/建议|希望|能不能|要是|如果可以/.test(s)) return "suggestion";
  return "bug";
}

export function createFeedbackStore({ wsRoot, version = "", readCrashTail }) {
  // 2026-10-13：wsRoot 支持函数延迟求值——store 初始化早于 initWorkspaceApi，直接传 WS_ROOT 会拿空串写错目录
  const ws = () => (typeof wsRoot === "function" ? wsRoot() : wsRoot);
  // 2026-10-13 深挖：dir/file 必须每次调用时求值——store 构造在模块顶层（早于 initWorkspaceApi），
  // 构造时固化会把空 wsRoot 永久锁进路径，写进进程 cwd（D:/pi-web/feedback）。
  const dir = () => path.join(ws(), "feedback");
  const file = () => path.join(dir(), "inbox.json");

  function load() {
    try {
      const box = JSON.parse(fs.readFileSync(file(), "utf8"));
      if (Array.isArray(box?.items)) return box;
    } catch (err) {
      if (err.code === "ENOENT") return { items: [] };
    }
    throw new Error("反馈收件箱读取失败，请检查文件权限和内容，原文件已保留");
  }
  function save(box) {
    fs.mkdirSync(dir(), { recursive: true });
    const tmp = `${file()}.tmp-${randomUUID()}`;
    fs.writeFileSync(tmp, JSON.stringify(box, null, 2), "utf8");
    fs.renameSync(tmp, file());
  }

  // 诊断摘要：只收非敏感运行事实，帮助开发者定位；不读任何令牌/密钥/会话内容。
  function collectDiagnostics() {
    const diag = { version, os: `${os.type()} ${os.release()} ${os.arch()}`, node: process.version, uptimeS: Math.round(process.uptime()) };
    try {
      if (typeof readCrashTail === "function") diag.crashTail = readCrashTail();
    } catch { /* 诊断失败不阻塞提交 */ }
    return diag;
  }

  /**
   * @param {object} input
   * @param {string} [input.replyTo] 回信地址（原路返回用；本机收件箱留空）
   * @param {string} [input.threadId] 对端给的话题 id（没有就用本机生成的）
   */
  function add({ type, title, detail, contact = "", withDiagnostics = false, env = null, source = "workbench", ip = "", replyTo = "", threadId = "", ticketId = "", installId = "" }) {
    const cleanType = TYPES.has(type) ? type : "idea";
    const cleanTitle = String(title || "").trim().slice(0, MAX_TITLE);
    const cleanDetail = String(detail || "").trim().slice(0, MAX_DETAIL);
    if (!cleanTitle) return { error: "标题不能为空" };
    const box = load();
    const item = {
      id: randomUUID(), at: Date.now(), type: cleanType,
      title: cleanTitle, detail: cleanDetail, contact: String(contact || "").slice(0, 200),
      kind: classifyOf(cleanTitle, cleanDetail),
      status: "open", env: env || null,
      source, ip: source === "public" ? ip : "",
      replyTo: String(replyTo || "").slice(0, 300),
      threadId: String(threadId || "").slice(0, 120),
      // 2026-10-26：工单号——回信时双方靠它对号（公网端点不一定给回信地址，号是我们自己的）
      ticketId: String(ticketId || "").slice(0, 40),
      installId: String(installId || "").slice(0, 64),
      replies: [],
      diagnostics: withDiagnostics ? collectDiagnostics() : null,
    };
    item.signature = describeReport(item).signature;
    const eventId = typeof env?.eventId === "string" && env.eventId;
    if (item.installId && (eventId || item.ticketId)) {
      const existing = box.items.find(x => x.installId === item.installId && x.source === source &&
        (eventId ? x.env?.eventId === eventId : x.ticketId === item.ticketId) &&
        describeReport(x).signature === item.signature);
      if (existing) return {item:existing, duplicate:true};
    }
    // 回执丢失时，重试只确认原工单，不占用新的接收名额。
    if (source === "public" && ip) {
      const cutoff = Date.now() - RATE_LIMIT_MS;
      const recent = box.items.filter(x => x.source === "public" && x.ip === ip && x.at >= cutoff).length;
      if (recent >= RATE_MAX) return { error: "rate_limited" };
    }
    if (box.items.length >= MAX_ITEMS) {
      const archived = box.items.findIndex(x => x.status === "done" || x.status === "wontfix");
      if (archived < 0) return {error:"收件箱已满，请先处理或归档反馈"};
      box.items.splice(archived,1);
    }
    box.items.push(item);
    save(box);
    return { item };
  }

  function list() { return analyze(load().items).reverse(); }

  // 聚合视图：同签名合并（同机同错刷多条只算一案），按最近出现排序
  function summary() {
    const groups = new Map();
    for (const it of analyze(load().items)) {
      const g = groups.get(it.signature) || { signature: it.signature, kind: it.kind, type: it.type, count: 0, recurrences:0, firstAt: it.at, lastAt: it.at, sampleId: it.id, title: it.title, status: it.status, sources: new Set() };
      g.category = it.category;
      if (it.recurrenceOf) g.recurrences++;
      g.count++; g.lastAt = Math.max(g.lastAt, it.at); g.firstAt = Math.min(g.firstAt, it.at);
      if (it.status === "open") g.status = "open";
      g.sources.add(it.source || "workbench");
      groups.set(it.signature, g);
    }
    return [...groups.values()].map(g=>({...g,sources:[...g.sources]})).sort((a, b) => b.lastAt - a.lastAt);
  }

  function mark(id, status, proof) {
    if (!["open", "done", "wontfix"].includes(status)) return { error: "invalid_status" };
    const box = load();
    const it = box.items.find(x => x.id === id);
    if (!it) return { error: "not_found" };
    if (status === 'done') {
      const checked = validateResolution(proof);
      if (checked.error) return checked;
      it.verification = checked.verification;
    }
    if (status === 'open' && typeof proof?.change === 'string') {
      if (it.status !== 'open') return {error:'该反馈已经归档，请刷新收件箱'};
      it.proposal = proof.change.trim().slice(0,1000);
    }
    if (status === 'open') delete it.verification;
    it.status = status; it.handledAt = status === 'open' ? null : Date.now();
    save(box);
    return { item: it };
  }

  /**
   * 往某条反馈里追加一条回信（原路返回的内容也存一份，保证本地看得到"我说过什么"）。
   * kind: 'triage'（收到时的研判/要对方补什么）| 'resolved'（修好了，请升级验证）
   */
  function addReply(id, { text = "", kind = "triage", proof, by = "元枢", relayed = false, relayError = "" } = {}) {
    const box = load();
    const it = box.items.find((x) => x.id === id);
    if (!it) return { error: "not_found" };
    if (kind === "resolved") {
      const checked = validateResolution(proof);
      if (checked.error) return checked;
      it.verification = checked.verification;
    }
    const reply = {
      id: randomUUID(), at: Date.now(), kind: kind === "resolved" ? "resolved" : "triage",
      text: String(text || "").slice(0, 4000), by: String(by || "元枢").slice(0, 60),
      relayed: !!relayed, relayError: String(relayError || "").slice(0, 200),
    };
    it.replies = Array.isArray(it.replies) ? it.replies : [];
    it.replies.push(reply);
    if (kind === "resolved") { it.status = "done"; it.handledAt = Date.now(); }
    save(box);
    return { item: it, reply };
  }

  /** 发给对端时需要的地址（原路返回）；本机收件箱来源返回空串。 */
  function replyAddress(id) {
    const it = load().items.find((x) => x.id === id);
    if (!it) return null;
    return { id: it.id, threadId: it.threadId || "", replyTo: it.replyTo || "", source: it.source || "" };
  }

  return { add, list, mark, validateResolution, summary, collectDiagnostics, addReply, replyAddress };
}
