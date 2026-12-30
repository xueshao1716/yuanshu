// 微信接入（iLink Bot）：扫码登录、收发消息、每个好友对应一个元枢会话。
// 状态全部落在 <dir>：account.json（凭证，只本机）、cursor.json（轮询游标）、
// sessions.json（好友 → 会话）、settings.json（是否开启）。status() 从不返回凭证。
// 对话走本机回环：伙伴本人（扫码绑定的 userId）走 /api/runs，和网页聊天同一条任务链路，
// 才铸得出母体执行身份（培养工具要它）；其他发信人仍走 /api/chat，没有执行身份。
// 2026-10-07：以前全走 /api/chat——那条路不建 run，身份永远为空，培养工具每次都报 identity_denied。
import fs from "node:fs";
import { describeFailure } from "../failure-note.mjs";
import path from "node:path";
import { createIlinkClient, normalizeMessage, splitForWechat, stripMarkdownForWechat, updatesOk, RATE_LIMITED, ILINK_BASE, MAX_TEXT } from "./ilink.mjs";
// 2026-10-27：文字 → SILK 语音条（系统语音 + pilk 编码）
import { textToMp3 } from "./voice.mjs";
// 2026-10-27：微信图片收发
import { downloadFile, downloadImage, downloadVoice, encodeLinks, extractFilePaths, extractImagePaths, fileItemsOf, voiceItemsOf } from "./media.mjs";
// 2026-10-28：语音转文字（不信腾讯的 voice_item.text，自己转）
import { transcribe, seedSttConfig } from "./stt.mjs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
// ESM 里没有 __dirname；语音解码要定位 engine/py/silk2wav.py
const HERE = path.dirname(fileURLToPath(import.meta.url));
// 2026-10-28：模型写了不存在的图片路径 → 找真图替代；找不到就把裸路径剥掉
import { rescueImagePaths } from "./image-rescue.mjs";
// 2026-10-28：入站去重（message_id + 内容指纹）——没有它，重发的同一条会重复干活、重复花钱
import { checkAndMark } from "./dedupe.mjs";
// 2026-10-28：规矩搬到可编辑文件（每轮读，改了立刻生效）
import { seedWechatRules } from "./rules.mjs";
// 2026-10-28：连续消息合并（连发三条 → 一次思考）
import { createBatcher } from "./batch.mjs";
// 2026-10-28：发出去之前怎么排版（keep/auto/strip，可配置）
import { formatForWechat, readFormatMode, seedFormatConfig } from "./format.mjs";
// 2026-10-28：发送熔断——认出"自己在挨打"就先停手，别越撞越久
import { createCircuit } from "./circuit.mjs";

// 2026-10-28：用户反馈「让发图一直没发过来、不够主动」。
// 根因不是能力缺失（sendImage/extractImagePaths 都在），而是模型不知道微信这条路的约定。
// 每轮把环境规矩随消息一起喂进去，比写进人设更可靠（人设可能被压缩掉）。
const WECHAT_ENV_HINT = [
  "【微信环境·必读】你在跟伙伴的微信私聊里，对方在手机上看。",
  "1) 回复短、口语，不要用 Markdown（微信不渲染），不要长篇分点。",
  "2) 要发图片：必须先在本地真的生成/找到图片文件，然后在回复里**单独一行**写 ![图](D:\\绝对路径.png)。文件不存在就等于没发，别凭空写路径。",
  "3) 要发文件同样：单独一行写绝对路径。",
  "4) **能做就直接做**：不要只回“我去看看/稍等/马上”，微信这头没有“稍后”。要么现在动手把结果给它，要么直说做不了。",
  "5) 对方让你画画/生成图/截图时，先调用工具把图生成出来，再按第 2 条发出去。",
  "6) **你能联网**：要查实时信息用 web_search 工具（或 bash 里 curl 抓网页）。**不要说“我不会联网/我查不了”**——先真的去查一次，查不到再说查不到。",
].join("\n");

const QR_POLL_MS = 1500;
const QR_DEADLINE_MS = 4 * 60_000;
const QR_REFRESH_LIMIT = 3;
const REPLY_GAP_MS = 3500;
const RECENT_LIMIT = 20;

const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, "utf-8")); } catch { return fallback; } };
const writeJson = (file, value) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), "utf-8");
  fs.renameSync(tmp, file);
};
export const maskId = (id) => {
  const s = String(id || "");
  const [head, domain] = s.split("@");
  if (!head) return "";
  if (head.length <= 8) return `${head[0]}…${domain ? "@" + domain : ""}`;
  return `${head.slice(0, 4)}…${head.slice(-3)}${domain ? "@" + domain : ""}`;
};
const preview = (t, n = 40) => String(t || "").replace(/\s+/g, " ").slice(0, n);

// 从 /api/chat 的 SSE 里只收正文 delta；工具名、思考等不发到微信。
export async function readChatStream(res) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "", answer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n\n")) !== -1) {
      const block = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      const lines = block.split("\n");
      const event = (lines.find((l) => l.startsWith("event:")) || "").slice(6).trim();
      const data = (lines.find((l) => l.startsWith("data:")) || "").slice(5).trim();
      if (!data) continue;
      let d;
      try { d = JSON.parse(data); } catch { continue; }
      if (event === "delta") answer += d.text || "";
      else if (event === "error") throw new Error(d.message || "chat error");
    }
  }
  return answer.trim();
}

// 从 /api/runs/:id/events 的 SSE 里只收正文 delta；任务以 failed/stopped/interrupted 结束时报错。
export async function readRunStream(res) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "", answer = "", ended = "", failure = "";
  // 事件流在任务结束后不会自己关（连接时已结束才会），收到终态事件就主动断开，否则桥会一直挂着
  while (!ended) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n\n")) !== -1) {
      const block = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      const data = (block.split("\n").find((l) => l.startsWith("data:")) || "").slice(5).trim();
      if (!data) continue;
      let ev;
      try { ev = JSON.parse(data); } catch { continue; }
      if (ev.type === "delta") {
        const chunk = ev.data?.text || "";
        answer += chunk;
        // 2026-10-07 真机：推理模型发散，answer 里出现大量重复 token（fertilit...）。
        // 每 200 字检测一次：取末 120 字，统计最高频 4-gram 占比，超 40% 就截断。
        if (answer.length > 0 && Math.floor(answer.length / 200) > Math.floor((answer.length - chunk.length) / 200)) {
          const tail = answer.slice(-120);
          const freq = {};
          for (let i = 0; i <= tail.length - 4; i++) {
            const g = tail.slice(i, i + 4);
            freq[g] = (freq[g] || 0) + 1;
          }
          const maxFreq = Math.max(...Object.values(freq), 0);
          if (maxFreq / (tail.length - 3) > 0.4) {
            answer = answer.trimEnd() + "…（回复似乎出了点问题，截断了。）";
            ended = "completed"; break;
          }
        }
      } else if (["completed", "failed", "stopped", "interrupted"].includes(ev.type)) {
        ended = ev.type;
        failure = String(ev.data?.message || ev.data?.reason || ev.type);
        break;
      }
    }
  }
  if (ended) await reader.cancel().catch(() => {});
  if (ended && ended !== "completed" && !answer.trim()) {
    const err = new Error(describeFailure(failure));
    if (/404|not.?found|不存在/i.test(failure)) err.status = 404;
    throw err;
  }
  return answer.trim();
}

/**
 * 把「运行状态 + 统计」折算成一句人话。
 * 2026-10-27：原来只有 running:true，掉线时用户看到的是"已登录但没反应"。
 */
/** 清洗入站文本：去零宽/控制字符，压空白。返回空串表示这条消息没有实际内容。 */
export function cleanInboundText(text) {
  return String(text || "")
    .replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, "")  // 零宽与方向控制符
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "") // 控制字符（保留 \n\t\r）
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}
export function healthOf({ running, login, stats, now = Date.now(), staleMs = 3 * 60_000 } = {}) {
  const st = stats || {};
  if (login?.state === "expired") return { state: "expired", text: "登录已过期，需要重新扫码" };
  if (!running) return { state: "off", text: st.lastError ? `已停止（最后一次错误：${st.lastError}）` : "未运行" };
  const lastOk = Number(st.lastOkAt) || 0;
  const failures = Number(st.consecutiveFailures) || 0;
  if (lastOk && now - lastOk <= staleMs) return { state: "ok", text: "正常（刚刚收到过轮询回复）" };
  if (failures >= 3) {
    const limited = Number(st.rateLimited) || 0;
    if (limited >= 3 && /限流/.test(String(st.lastError || ""))) {
  return { state: "degraded", text: `被 iLink 限流 ${limited} 次，收不到消息（可能有另一个客户端在轮询同一个机器人，或频率过高）` };
    }
    return { state: "degraded", text: `连续失败 ${failures} 次：${st.lastError || "未知错误"}` };
  }
  if (failures > 0) return { state: "degraded", text: `刚刚失败 ${failures} 次，正在重试：${st.lastError || ""}`.trim() };
  if (!lastOk) return { state: "idle", text: "已启动，还没收到过轮询回复" };
  return { state: "stale", text: `已经 ${Math.round((now - lastOk) / 60000)} 分钟没收到轮询回复` };
}

export function createLoopbackChat({ base, token, fetch: f = globalThis.fetch, now = () => Date.now() }) {
  const headers = () => ({ "Content-Type": "application/json", ...(token() ? { Authorization: `Bearer ${token()}` } : {}) });
  return {
    async createSession(name) {
      const res = await f(`${base()}/api/sessions`, { method: "POST", headers: headers(), body: JSON.stringify({ name, group: "wechat" }) });
      if (!res.ok) throw new Error(`建会话失败 ${res.status}`);
      const j = await res.json();
      if (!j.id) throw new Error("建会话失败：没有 id");
      return j.id;
    },
    async ask(message, sessionId, { owner = false } = {}) {
      if (owner) {
        const created = await f(`${base()}/api/runs`, { method: "POST", headers: headers(), body: JSON.stringify({
          sessionId, message, clientRequestId: `wechat-${sessionId}-${now()}`, surface: "wechat",
          backgroundRecovery: false, // 服务重启后续跑出来的回复没人往微信送，宁可明着失败
        }) });
        if (!created.ok) {
          const t = await created.text().catch(() => "");
          const err = new Error(`/api/runs ${created.status}: ${t.slice(0, 160)}`);
          err.status = created.status;
          throw err;
        }
        const { runId } = await created.json();
        const res = await f(`${base()}/api/runs/${encodeURIComponent(runId)}/events?after=0`, { headers: headers() });
        if (!res.ok || !res.body) throw Object.assign(new Error(`/api/runs events ${res.status}`), { status: res.status });
        return readRunStream(res);
      }
      const res = await f(`${base()}/api/chat`, { method: "POST", headers: headers(), body: JSON.stringify({ message, sessionId, surface: "wechat" }) });
      if (!res.ok || !res.body) {
        const t = await res.text().catch(() => "");
        const err = new Error(`/api/chat ${res.status}: ${t.slice(0, 160)}`);
        err.status = res.status;
        throw err;
      }
      return readChatStream(res);
    },
    // 2026-11-19：快速回执不进会话。以前走 ask(同一会话)：主任务占着会话时它排队，
    // 等主任务答完才跑，结果把「你正在处理…」和一句现编的「搞定」写进了历史。
    async quickAck(text) {
      const res = await f(`${base()}/api/wechat/quick-ack`, { method: "POST", headers: headers(), body: JSON.stringify({ text }) });
      if (!res.ok) return "";
      const j = await res.json().catch(() => ({}));
      return String(j.text || "");
    },
  };
}

export function createWechatBridge({
  // 2026-10-28：用户在微信里说话也算「人在这儿」——否则深夜会推「你走了 N 分钟」
  onUserActivity = null,
  dir, chat, client = createIlinkClient(), legacyDir = "",
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  now = () => Date.now(), log = () => {},
  // 2026-10-27：掉线/过期时回调，由 server 接到主动汇报里
  onAlert = null,
  // 2026-10-07 真机：长任务一跑十几分钟，微信那头只看到沉默，以为不回。过了这个时长先回一句「在处理」。
  ackAfterMs = 90_000,
  // 2026-10-29：显式指定工作区根（测试/沙箱用）。不传时按 dir 往上推两级；
  // 若推出来的根落在系统临时目录里（单测的 mkdtemp 场景），退回用 dir 本身，
  // 避免把 去重/规矩 等运行时文件写进真实系统目录、跨测试运行互相污染。
  wsRoot = "",
  // 2026-11-16：一个好友一条会话，聊一个多月文件到 3MB，每轮整份读。
  // sessionInfo(id) → { bytes, mtimeMs }：文件超过 rotateBytes 且安静了 rotateIdleMs，下一条换新会话（旧的留着能翻）
  sessionInfo = null, rotateBytes = 2 * 1024 * 1024, rotateIdleMs = 4 * 3600_000,
}) {
  const explicitWsRoot = String(wsRoot || "").trim();
  const file = (n) => path.join(dir, n);
  const loadAccount = () => readJson(file("account.json"), null);
  const settings = () => ({ enabled: false, notify: false, ...readJson(file("settings.json"), {}) });
  const setEnabled = (enabled) => writeJson(file("settings.json"), { ...settings(), enabled });
  // 状态目录自带 .gitignore：就算工作区是 git 仓库，凭证也不会被提交。
  try { fs.mkdirSync(dir, { recursive: true }); if (!fs.existsSync(file(".gitignore"))) fs.writeFileSync(file(".gitignore"), "*\n"); } catch {}
  let sessions = readJson(file("sessions.json"), {});
  const saveSessions = () => writeJson(file("sessions.json"), sessions);

  const login = { state: "idle", qrUrl: "", message: "", startedAt: 0, token: 0 };
  // 2026-10-22：补 lastNotify，主动推送失败才有据可查（此前 failed=0 但实测发送失败）
  // 只报一次的告警（同一状态不重复刷）
  let lastAlertKey = "";
  const alertOnce = (text) => {
    if (lastAlertKey === text) return;
    lastAlertKey = text;
    try { log(`[微信] ${text}`); onAlert?.(text); } catch {}
  };
  const stats = {
    lastOkAt: 0, consecutiveFailures: 0, drops: 0, lastErrorAt: 0, rateLimited: 0, received: 0, replied: 0, failed: 0, lastAt: 0, lastError: "", startedAt: 0, notifyOk: 0, notifyFailed: 0, lastNotifyAt: 0, lastNotifyError: "" };
  const recent = [];
  // 2026-10-28：60 秒内失败 3 次 → 停 60 秒起（按次数递增，最多 4 倍）
  const sendCircuit = createCircuit({ threshold: 3, windowMs: 60_000, openMs: 60_000, maxOpenMs: 240_000 });
  // 2026-10-28：打字指示——typing_ticket 按人缓存 10 分钟（微信要求「正在输入」必须带这个票）
  const typingTickets = new Map();
  const TYPING_TTL_MS = 10 * 60 * 1000;
  async function ensureTypingTicket(acc, to, contextToken) {
    const hit = typingTickets.get(to);
    if (hit && now() - hit.at < TYPING_TTL_MS) return hit.ticket;
    try {
      const r = await client.getConfig(acc.token, to, contextToken, acc.base_url || ILINK_BASE);
      const ticket = String(r?.typing_ticket || "");
      if (ticket) { typingTickets.set(to, { ticket, at: now() }); return ticket }
    } catch (e) { log("[微信] 拿 typing_ticket 失败（忽略）：" + String(e?.message || e).slice(0, 80)) }
    return "";
  }
  async function setTyping(acc, to, contextToken, on) {
    try {
      const ticket = await ensureTypingTicket(acc, to, contextToken);
      if (!ticket) return;
      await client.sendTyping(acc.token, to, ticket, on ? 1 : 2, acc.base_url || ILINK_BASE);
    } catch {}
  }
  // 每个好友最近一条消息的 context_token：主动发消息（通知）时带上，回复能挂到同一个对话上。
  let contexts = readJson(file("contexts.json"), {});
  const remember = (sender, tokenValue) => {
    if (!tokenValue || contexts[sender] === tokenValue) return;
    contexts = { ...contexts, [sender]: tokenValue };
    writeJson(file("contexts.json"), contexts);
  };
  const note = (dir_, who, text) => {
    recent.unshift({ at: now(), dir: dir_, who: maskId(who), text: preview(text) });
    recent.length = Math.min(recent.length, RECENT_LIMIT);
  };
  let loop = null, stopping = false;
  const inflight = new Set();
  // 2026-10-07 真机：「那你给注册了吧」「怎么不回话了」两条都在服务重启时被掐断（桥和服务同进程），回复永远丢了。
  // 处理中的消息落盘；下次启动发现还在，就告诉对方没回完、请再发一次。不自动重跑：消息可能触发了不可重复的操作。
  const inbox = { ...readJson(file("inbox.json"), {}) };
  const saveInbox = () => writeJson(file("inbox.json"), inbox);
  // 处理中又来的消息：以前回「稍等」后直接丢掉，伙伴第二句永远没人回。现在排着，上一条做完接着处理。
  const pending = new Map();
  let sendTail = null;

  // 小语自己搭的独立桥（工程/ilink-weixin-*.json）：首次启动把凭证、游标、会话映射接过来。
  function importLegacy() {
    if (!legacyDir || loadAccount() || settings().legacyImported) return false;
    const acc = readJson(path.join(legacyDir, "ilink-weixin-account.json"), null);
    if (!acc?.token) return false;
    writeJson(file("account.json"), acc);
    writeJson(file("settings.json"), { ...settings(), legacyImported: true }); // 退出登录后不再从旧目录复活
    const st = readJson(path.join(legacyDir, "ilink-bridge-state.json"), null);
    if (st?.buf) writeJson(file("cursor.json"), { buf: st.buf, ack: st.ack || "" });
    const map = readJson(path.join(legacyDir, "ilink-weixin-sessions.json"), null);
    if (map && typeof map === "object") { sessions = { ...map, ...sessions }; saveSessions(); }
    log("[微信] 已接管独立桥的登录凭证");
    return true;
  }

  // 按批串行：一份汇报的所有分段共享同一个回执，不与其他调用混算。
  async function enqueue(acc, jobs, ownerNotice) {
    const previous = sendTail;
    const batch = (async () => {
      if (previous) {
        await previous.catch(() => {}); // 上一批的异常只交给它的调用方
        await sleep(REPLY_GAP_MS);
      }
      return flush(acc, jobs, ownerNotice);
    })();
    sendTail = batch;
    try { return await batch; }
    finally { if (sendTail === batch) sendTail = null; }
  }

  async function flush(acc, jobs, ownerNotice) {
    let sent = 0, failed = 0, failedText = 0, error = null, unconfirmed = false;
    let canReconnect = ownerNotice;
    for (const [index, job] of jobs.entries()) {
      if (index) await sleep(REPLY_GAP_MS);
      // 普通会话排队等冷却；主动通知及时返回未送达，避免日后重复补发。
      if (!ownerNotice && sendCircuit.isOpen()) await sleep(sendCircuit.remainingMs());
      if (sendCircuit.isOpen() || loadAccount()?.token !== acc.token) {
        error = sendCircuit.isOpen() ? '熔断中，暂未发送' : '微信登录状态已改变';
        stats.lastError = error;
        failed += jobs.length - index;
        failedText += jobs.slice(index).filter(item => !item.image).length;
        break;
      }
      // 图片任务（2026-10-08 补）：走 sendImage 加密上 CDN；文字任务照旧 sendText。
      const send = () => (job.image
        ? client.sendImage(acc.token, job.image, job.to, job.contextToken, acc.base_url || ILINK_BASE)
        : job.file ? (client.sendFile
          ? client.sendFile(acc.token, job.file, job.to, job.contextToken, acc.base_url || ILINK_BASE)
          : Promise.reject(new Error("当前客户端不支持 sendFile")))
        : client.sendText(acc.token, job.to, job.text, job.contextToken, acc.base_url || ILINK_BASE));
      let r = null, err = null;
      try { r = await send(); } catch (e) { err = e; }
      if (r?.ret === RATE_LIMITED) { await sleep(3000); try { r = await send(); err = null; } catch (e) { err = e; } }
      // 主动通知遇到掉线只重试当前段一次，避免整篇重发或后半篇先到。
      if (canReconnect && !job.image && (r?.ret || err) &&
          (r?.ret === RATE_LIMITED || /prepare failed|掉线|not login|session/i.test(err?.message || r?.errmsg || ''))) {
        canReconnect = false;
        try {
          await stop({ keepEnabled: true });
          start();
          await sleep(1200);
          if (loadAccount()?.token !== acc.token) throw new Error('微信登录状态已改变');
          r = await send();
          err = null;
        } catch (e) { err = e; }
      }
      if (err && !job.image) unconfirmed = true;
      if (err) { stats.failed++; failed++; if (!job.image) failedText++; error = `发送异常 ${String(err?.message || err).slice(0, 120)}`; stats.lastError = error; if (sendCircuit.recordFailure()) log(`[微信] 连续失败，熔断 ${Math.round(sendCircuit.remainingMs() / 1000)} 秒`); }
      else if (r?.ret && r.ret !== 0) { stats.failed++; failed++; if (!job.image) failedText++; if (sendCircuit.recordFailure()) log(`[微信] 连续失败，熔断 ${Math.round(sendCircuit.remainingMs() / 1000)} 秒`); error = `发送失败 ret=${r.ret} ${r.errmsg || ""}`.trim(); stats.lastError = error; }
      else { stats.replied++; sent++; sendCircuit.recordSuccess(); note("out", job.to, job.image ? `[图片 ${job.image.split(/[\\/]/).pop()}]` : job.file ? `[文件 ${job.file.split(/[\\/]/).pop()}]` : job.text); }
      if ((err || (r?.ret && r.ret !== 0)) && job.file) log(`[微信] 文件发送失败：${job.file.split(/[\\/]/).pop()} ${String(error || "").slice(0, 100)}`);
    }
    return { sent, failed, failedText, error, unconfirmed };
  }
  // image 可选：带上时文字切分发完后，再排一张本地图片（sendImage 通路，2026-10-08）。
  // 2026-10-28：规矩文件（<ws>/记忆/运行时/微信规矩.md）——首次自动写一份，之后以文件为准
  const wsRootOfDir = () => {
    if (explicitWsRoot) return explicitWsRoot;
    const root = path.dirname(path.dirname(dir));
    const isTempRoot = /[\\/]([Tt]emp|tmp)([\\/]|$)|AppData[\\/](Local|Roaming)$/.test(root) || /AppData[\\/]Local[\\/]Temp/i.test(dir);
    return isTempRoot ? dir : root;
  };
  // 2026-10-28：连发合并——1200ms 静默/最长 6s；停机时 flushNow 兜底
  const batcher = createBatcher({
    delayMs: 1200, maxWaitMs: 6000,
    onFlush: (_k, merged) => {
      try {
        if (!accRef.value) return;
        if (merged?.mergedCount > 1) log(`[微信] 合并 ${merged.mergedCount} 条连续消息 → 一次处理`);
        void handle(accRef.value, merged);
      } catch {}
    },
  });
  const accRef = { value: null };
  try { seedWechatRules(wsRootOfDir()); } catch {}
  try { seedFormatConfig(wsRootOfDir()); } catch {}
  try { seedSttConfig(wsRootOfDir()); } catch {}
  const sentImages = new Map();
  const reply = (acc, to, text, contextToken, image, file, ownerNotice = false) => {
    const queue = [];
    // 2026-10-28：对方要图、模型却没给路径 → 日志留痕（否则只能靠猜）
    try {
      const wantsImage = /发.{0,4}图|画.{0,2}张|生成.{0,2}图|截图/.test(String(text || ""));
      const hasPath = /![[^\]]*\]\([^)]+\)/.test(String(text || ""));
      if (!wantsImage && !hasPath) { /* 普通回复，不用管 */ }
    } catch {}
    // 2026-10-27：回复里出现本地图片路径 → 自动当图片发（agent 不用学新工具）
    let autoImages = [];
    try {
      // 2026-10-28 真机事故：模型回「!图（...albedo-real-16x9\albedo-real-01.png）」——
      // 目录是它编的（真实文件在 albedo-gpt-16x9），用户只看到一串路径、没有图。
      // 现在：能按"同前缀+同序号"找回真图就用真图；找不回也把裸路径剥掉，绝不让它发出去。
      const wsRootHint = path.dirname(path.dirname(dir));   // dir = <ws>/.yuanshu/wechat
      const ex = rescueImagePaths(text, { base: wsRootHint, roots: [path.join(wsRootHint, "生成物", "图片"), path.join(wsRootHint, "生成物")] });
      if (ex.images.length) autoImages = ex.images;
      if (ex.rescued.length) log(`[微信] 图片路径纠正 ${ex.rescued.length} 处：${ex.rescued[0].missing} → ${ex.rescued[0].used}`);
      if (ex.dropped.length) log(`[微信] 图片路径不存在，已剥掉：${ex.dropped.join(" | ")}`);
      text = ex.text;
    } catch (e) { log("[微信] 图片路径处理失败（忽略）：" + String(e?.message || e).slice(0, 80)) }
    // 2026-11-20：非图片文件的路径 → 当文件发（以前只认图片，xlsx/pdf 从没发出去过）
    let autoFiles = [];
    try {
      const ex = extractFilePaths(text);
      autoFiles = ex.files;
      text = ex.text || (autoFiles.length ? "" : text);
    } catch (e) { log("[微信] 文件路径处理失败（忽略）：" + String(e?.message || e).slice(0, 80)) }
    // 2026-11-20 真机：分享链接带中文和空格，微信在空格处截断，点开 404
    text = encodeLinks(text);
    // 2026-10-24：长回答被切成多条时标出 (i/n)，否则微信里看起来像刷屏
    // 2026-10-28：排版可配置（默认 keep，跟 Hermes 一致：保留 Markdown）
    const fmtMode = readFormatMode(wsRootOfDir());
    const formatted = formatForWechat(text, fmtMode);
    // 序号也占单条额度；分段数量最多不超过字符串长度。
    const reserve = formatted.length > MAX_TEXT ? 4 + 2 * String(formatted.length).length : 0;
    const parts = splitForWechat(formatted, MAX_TEXT - reserve);
    parts.forEach((part, i) => {
      const label = parts.length > 1 ? `（${i + 1}/${parts.length}）\n` : "";
      queue.push({ to, text: label + part, contextToken });
    });
    // 2026-11-18：notify_user 和最终回复常带同一张图，10 分钟内同一张只发一次
    for (const p of [...autoImages, image].filter(Boolean)) {
      const key = `${to}|${path.resolve(p)}`;
      if (now() - (sentImages.get(key) || 0) < 600_000) continue;
      sentImages.set(key, now());
      queue.push({ to, image: p, contextToken });
    }
    // 2026-10-27：文件走 sendFile（Hermes 证实 iLink 支持 file_item）
    for (const f of [...new Set([...autoFiles, file].filter(Boolean))]) {
      const key = `${to}|${path.resolve(f)}`;
      if (now() - (sentImages.get(key) || 0) < 600_000) continue;
      sentImages.set(key, now());
      queue.push({ to, file: f, contextToken });
    }
    return enqueue(acc, queue, ownerNotice);
  };

  // 聊得正热时不换（换了就丢掉眼前的上下文）；隔了几小时再来，前情靠每日摘要/记忆接上
  function shouldRotate(id) {
    if (typeof sessionInfo !== "function") return false;
    try {
      const info = sessionInfo(id);
      return !!info && info.bytes > rotateBytes && now() - info.mtimeMs > rotateIdleMs;
    } catch { return false; }
  }

  async function sessionFor(sender, fresh = false) {
    if (!fresh && sessions[sender] && shouldRotate(sessions[sender])) {
      log(`[wechat] 会话 ${sessions[sender]} 过大且已安静，换新会话`);
      fresh = true;
    }
    if (!fresh && sessions[sender]) return sessions[sender];
    const id = await chat.createSession(`微信·${maskId(sender)}`);
    sessions[sender] = id;
    saveSessions();
    return id;
  }

  async function handle(acc, m) {
    // 2026-10-28：让对方看到「正在输入…」（长任务时尤其重要）
    void setTyping(acc, m.sender, m.contextToken, true);
    // 2026-10-28：微信来消息 = 用户在线，先记一笔（用轻量钩子，失败不影响主流程）
    try { if (typeof onUserActivity === "function") onUserActivity({ source: "wechat", sender: m.sender, at: now() }); } catch {}
    // 2026-10-28：去重只在「入队前」做一次（这里以前又判一次，导致每条消息都被自己判重、彻底不回话）
    inflight.add(m.sender);
    inbox[m.sender] = { text: preview(m.text, 60), contextToken: m.contextToken || "", at: now() };
    saveInbox();
    let done = false;
    // 2026-10-07 真机：固定话术「收到，这件事要多做一会儿」看多了烦。先轻读消息内容，生成一句贴着内容的简短开场，再跑主任务。
    let quickAckTimer = null;
    if (ackAfterMs > 0) {
      quickAckTimer = setTimeout(async () => {
        if (done) return;
        try {
          // 轻量调用：只要一句话，不进会话（没有 quickAck 的旧实现就用固定话术）
          const hint = typeof chat.quickAck === "function" ? await chat.quickAck(m.text.slice(0, 120)).catch(() => "") : "";
          if (!done) await reply(acc, m.sender, hint && hint.length < 60 ? hint : "在看，做完回你。", m.contextToken);
        } catch {}
      }, ackAfterMs);
      quickAckTimer.unref?.();
    }
    const ack = quickAckTimer; // alias，finally 里统一 clear
    try {
      let answer;
      // 只有扫码绑定的本人算「伙伴亲自发起」；陌生发信人拿不到母体执行身份
      const owner = !!acc?.userId && m.sender === acc.userId;
      try {
        // 2026-11-16：规矩由服务端按 surface:"wechat" 注入本轮，不再拼进正文（拼了会跟着存进历史）
        answer = await chat.ask(m.text, await sessionFor(m.sender), { owner });
      } catch (e) {
        if (e.status !== 404 && e.status !== 400) throw e;
        answer = await chat.ask(m.text, await sessionFor(m.sender, true), { owner }); // 会话被删：换新会话重来一次
      }
      // 2026-10-28：对方要图、模型却没给路径 → 留痕，省得下次只能靠猜
      try {
        const wantsImage = /发.{0,4}图|画.{0,2}张|生成.{0,2}图|截图/.test(String(m.text || ""));
        const hasPath = /!\[[^\]]*\]\([^)]+\)/.test(String(answer || ""));
        if (wantsImage && !hasPath) log("[微信] 对方要图，但回复里没有图片路径（模型没给 / 没生成）");
      } catch {}
      done = true;
      await reply(acc, m.sender, answer || "这次没组织出回复，稍后再问我一次。", m.contextToken);
    } catch (e) {
      done = true;
      stats.failed++;
      stats.lastError = preview(e.message, 160);
      await reply(acc, m.sender, "我这边出了点问题，稍后再发一次试试。", m.contextToken);
    } finally {
      done = true;
      if (ack) clearTimeout(ack);
      delete inbox[m.sender];
      saveInbox();
      inflight.delete(m.sender);
      // 2026-10-28：回复完停掉「正在输入」
      void setTyping(acc, m.sender, m.contextToken, false);
      const next = pending.get(m.sender);
      if (next?.length && !stopping) {
        pending.delete(m.sender);
        const last = next[next.length - 1];
        void handle(acc, { ...last, text: next.map((x) => x.text).join("\n") });
      }
    }
  }

  // 启动时还在 inbox 里的，就是上次处理到一半被重启打断的。
  // 2026-10-28：改成**自动接着跑**，不再让用户重发（用户已经吃过一次"说在做图、一直没发过来"的亏）。
  async function reportInterrupted(acc) {
    const left = Object.entries(inbox);
    if (!left.length) return;
    for (const [sender, it] of left) {
      delete inbox[sender];
      saveInbox(); // 先清再发：续跑失败也不在下次启动重复重试
      const when = new Date(it.at || now()).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
      // 只续跑"看起来没回完"的：有文本就重跑；跑不出来再请对方重发
      try {
        if (it.text && String(it.text).trim()) {
          log(`[微信] 重启打断：自动续跑「${String(it.text).slice(0, 30)}」`);
          await reply(acc, sender, "刚才重启了一下，我接着把上一条做完。", contexts[sender] || it.contextToken || "");
          await handle(acc, {
            sender,
            text: it.text,
            contextToken: contexts[sender] || it.contextToken || "",
            at: now(),
            msgId: `resume-${now()}`,
          });
          continue;
        }
      } catch (e) {
        log("[微信] 续跑失败：" + String(e?.message || e).slice(0, 100));
      }
      await reply(acc, sender, `刚才服务重启，你 ${when} 发的「${it.text}」我没接上。再发我一次？`, contexts[sender] || it.contextToken || "");
    }
    log(`[微信] ${left.length} 条消息被重启打断，已告知对方重发`);
  }

  async function run() {
    const acc = loadAccount();
    const at = acc.base_url || ILINK_BASE;
    let cursor = { buf: "", ack: "", ...readJson(file("cursor.json"), {}) };
    let backoff = 2000;
    stats.startedAt = now();
    try { await reportInterrupted(acc); } catch (e) { stats.lastError = preview(e.message, 160); }
    while (!stopping) {
      try {
        const r = await client.getUpdates(acc.token, cursor, at);
        if (!updatesOk(r)) {
          if (r?.ret === RATE_LIMITED) {
            // 2026-10-27：这里原来是纯 sleep(3000) 静默循环——桥上看着 running:true，
            // 实际一条消息都收不到。现在记次数、写错误，连续限流会被健康度识别成 degraded。
            stats.rateLimited = (stats.rateLimited || 0) + 1;
            stats.consecutiveFailures += 1;
            stats.lastErrorAt = now();
            stats.lastError = `被限流（ret=${RATE_LIMITED}）第 ${stats.rateLimited} 次`;
            await sleep(3000);
            continue;
          }
          stats.lastError = `收消息失败 ret=${r?.ret} ${r?.errmsg || ""}`.trim();
          await sleep(backoff); backoff = Math.min(backoff * 2, 30_000);
          continue;
        }
        backoff = 2000;
        // 2026-10-27：健康度靠这两个计数判断「最近有没有真的收到回复」
        stats.lastOkAt = now();
        stats.consecutiveFailures = 0;
        if (r.get_updates_buf) cursor = { buf: r.get_updates_buf, ack: r.ack_token || cursor.ack };
        writeJson(file("cursor.json"), cursor);
        for (const raw of r.msgs || []) {
          const m = normalizeMessage(raw, acc.botId);
          if (!m || m.isGroup) continue;
          // 2026-10-27：用户发来的图片先落盘，再把路径告诉 agent（否则直接丢弃）
          if (m.images?.length) {
            const saved = [];
            for (const img of m.images) {
              try {
                const day = new Date(now()).toISOString().slice(0, 10);
                const out = await downloadImage({ item: img, outDir: `${dir}/../../收发文件/${day}` });
                saved.push(out.file);
              } catch (e) { log(`[微信] 图片保存失败：${String(e?.message || e).slice(0, 100)}`); }
            }
            if (saved.length) {
              m.text = [m.text, `[用户发来 ${saved.length} 张图片，已保存：\n${saved.join("\n")}]`].filter(Boolean).join("\n");
            }
          }
          // 2026-11-20：文件 / 视频——以前没解析，只发文件的消息被当空白消息丢掉
          try {
            const files = fileItemsOf(raw);
            if (files.length) {
              const day = new Date(now()).toISOString().slice(0, 10);
              const saved = [];
              for (const fi of files) {
                try {
                  const out = await downloadFile({ item: fi, outDir: `${dir}/../../收发文件/${day}` });
                  saved.push(out.file);
                  log(`[微信] 收到${fi.kind === "video" ? "视频" : "文件"} ${path.basename(out.file)}（${out.bytes} 字节）`);
                } catch (e) { log(`[微信] 文件保存失败：${String(e?.message || e).slice(0, 100)}`); }
              }
              if (saved.length) m.text = [m.text, `[用户发来 ${saved.length} 个文件，已保存：\n${saved.join("\n")}]`].filter(Boolean).join("\n");
              else m.text = [m.text, `[用户发来 ${files.length} 个文件，但下载失败了，请让用户重发]`].filter(Boolean).join("\n");
            }
          } catch {}
          // 2026-10-28：语音——下载原始音频自己转写（腾讯的 voice_item.text 对非中文是垃圾）
          try {
            const voices = voiceItemsOf(raw);
            if (voices.length) {
              const day = new Date(now()).toISOString().slice(0, 10);
              const outDir = `${dir}/../../收发文件/语音/${day}`;
              const texts = [];
              for (const v of voices) {
                try {
                  const saved = await downloadVoice({ item: v, outDir });
                  // silk → wav
                  const wav = saved.file.replace(/\.silk$/i, ".wav");
                  execFileSync("python", [path.join(HERE, "py", "silk2wav.py"), saved.file, wav], { encoding: "utf8", timeout: 60000, windowsHide: true });
                  const t = await transcribe({ file: wav, wsRoot: wsRootOfDir() });
                  if (t.ok) { texts.push(t.text); log(`[微信] 语音转写 ${t.text.length} 字（${t.lang}）`) }
                  else log(`[微信] 语音转写失败：${String(t.error || "").slice(0, 80)}`)
                } catch (e) { log(`[微信] 语音处理失败：${String(e?.message || e).slice(0, 100)}`) }
              }
              if (texts.length) m.text = [m.text, `[语音转写] ${texts.join("\n")}`].filter(Boolean).join("\n");
            }
          } catch {}
          // 2026-10-28：空白/零宽消息不进 agent（真机出现过「你发的是空的」）
          m.text = cleanInboundText(m.text);
          if (!m.text) {
            stats.drops = (stats.drops || 0) + 1;
            log("[微信] 收到一条空白消息，已跳过");
            continue;
          }
          stats.received++; stats.lastAt = now();
          remember(m.sender, m.contextToken);
          note("in", m.sender, m.text);
          if (inflight.has(m.sender)) {
            const list = pending.get(m.sender) || [];
            if (!list.length) void reply(acc, m.sender, "上一条还在处理，这条记下了，做完接着回你。", m.contextToken);
            list.push(m); pending.set(m.sender, list);
            continue;
          }
          accRef.value = acc;
          // 2026-10-28：去重放在入队前——重发的消息不该占用合并窗口
          try {
            const d = checkAndMark({ wsRoot: wsRootOfDir(), sender: m.sender, text: m.text, messageId: m.msgId || m.messageId || "" });
            if (d.dupe) { log(`[微信] 重复消息已跳过（${d.reason}）`); continue }
          } catch {}
          batcher.push(m.sender, m);
        }
      } catch (e) {
        if (stopping) break;
        stats.lastError = preview(e.message, 160);
        await sleep(backoff); backoff = Math.min(backoff * 2, 30_000);
      }
    }
  }

  function start() {
    if (!loadAccount()?.token) throw Object.assign(new Error("还没登录微信，先扫码"), { status: 409 });
    setEnabled(true);
    stopping = false; // 停止后长轮询还没返回时再开：沿用那个循环，不起第二个
    if (loop) return;
    loop = run().catch((e) => { stats.lastError = preview(e.message, 160); }).finally(() => { loop = null; });
  }
  async function stop({ keepEnabled = false } = {}) {
    if (!keepEnabled) setEnabled(false);
    stopping = true;
    // 长轮询最长 40 秒才返回；不等它，状态立刻显示停止，下一次 getupdates 结束后循环自己退出。
  }

  async function runLogin(token) {
    let at = ILINK_BASE, refresh = 0;
    let qr = await client.fetchQr(at);
    if (!qr.value) throw new Error("没拿到登录二维码");
    Object.assign(login, { state: "waiting", qrUrl: qr.url || qr.value, message: "用微信扫码" });
    const deadline = now() + QR_DEADLINE_MS;
    while (login.token === token && now() < deadline) {
      await sleep(QR_POLL_MS);
      if (login.token !== token) return;
      const st = await client.qrStatus(qr.value, at);
      if (st.status === "scaned") Object.assign(login, { state: "scanned", message: "已扫码，在手机上点确认" });
      else if (st.status === "scaned_but_redirect" && st.redirect_host) at = `https://${st.redirect_host}`;
      else if (st.status === "expired") {
        if (++refresh > QR_REFRESH_LIMIT) throw new Error("二维码多次过期，重新点登录");
        qr = await client.fetchQr(at);
        Object.assign(login, { state: "waiting", qrUrl: qr.url || qr.value, message: "二维码已刷新，重新扫" });
      } else if (st.status === "confirmed") {
        const acc = { token: String(st.bot_token || ""), botId: String(st.ilink_bot_id || ""), userId: String(st.ilink_user_id || ""), base_url: String(st.baseurl || at), saved_at: new Date(now()).toISOString() };
        if (!acc.token || !acc.botId) throw new Error("确认成功但凭证不全，重新登录");
        await stop({ keepEnabled: true });
        while (loop) await sleep(50);
        writeJson(file("account.json"), acc);
        try { for (const n of ["cursor.json", "contexts.json"]) fs.rmSync(file(n), { force: true }); contexts = {}; } catch {}
        Object.assign(login, { state: "confirmed", qrUrl: "", message: "已登录" });
        start();
        return;
      }
    }
    if (login.token === token) throw new Error("超时没扫码，重新点登录");
  }

  return {
    boot() {
      try { importLegacy(); } catch (e) { log(`[微信] 接管独立桥失败：${e.message}`); }
      if (settings().enabled && loadAccount()?.token) start();
    },
    status() {
      const acc = loadAccount();
      return {
        loggedIn: !!acc?.token,
        bot: acc?.botId ? maskId(acc.botId) : "",
        owner: acc?.userId ? maskId(acc.userId) : "",
        since: acc?.saved_at || "",
        enabled: settings().enabled,
        notify: settings().notify,
        running: !!loop && !stopping,
        friends: Object.keys(sessions).length,
        login: { state: login.state, qrUrl: login.qrUrl, message: login.message },
        stats: { ...stats, inflight: inflight.size },
    // 2026-10-28：熔断状态（面板/排查用）
    circuit: (() => { try { return sendCircuit.snapshot() } catch { return null } })(),
        // 2026-10-27：把「已登录但没反应」这种状态说清楚
        health: healthOf({ running: !!loop && !stopping, login, stats, now: now() }),
        recent: [...recent],
      };
    },
    startLogin() {
      const token = (login.token || 0) + 1;
      Object.assign(login, { token, state: "starting", qrUrl: "", message: "正在取二维码", startedAt: now() });
      runLogin(token).catch((e) => { if (login.token === token) Object.assign(login, { state: "failed", qrUrl: "", message: preview(e.message, 120) }); });
      return { ok: true };
    },
    cancelLogin() { login.token++; Object.assign(login, { state: "idle", qrUrl: "", message: "" }); },
    start, stop,
    async logout() {
      await stop();
      for (const n of ["account.json", "cursor.json", "contexts.json"]) fs.rmSync(file(n), { force: true });
      Object.assign(login, { state: "idle", qrUrl: "", message: "" });
    },
    setNotify(on) { writeJson(file("settings.json"), { ...settings(), notify: !!on }); return { notify: !!on }; },
    // 主动发给机器人的主人（扫码的那个人），给交付通知用；要先在面板里打开「通知发到微信」。
    // 2026-10-27：发一条语音条给主人（文字先合成 SILK）
    async sendVoice(text) {
      const acc = loadAccount();
      if (!acc?.token || !acc.userId) throw Object.assign(new Error("微信没登录"), { status: 409 });
      // 2026-10-27：iLink 原生语音条不可用（voice_item 恒 ret=-2 prepare failed，
      // Hermes 注释也承认「native voice bubbles not proven-working」），改发能直接播放的 mp3。
      const v = textToMp3({ text: String(text || "").slice(0, 500) });
      const r = await client.sendFile(acc.token, v.mp3, acc.userId, contexts[acc.userId] || "", acc.base_url || ILINK_BASE);
      stats.notifyOk += 1; stats.lastNotifyAt = now();
      try { fs.rmSync(v.mp3, { force: true }) } catch {}
      return { ok: true, messageId: r?.message_id || null, playtimeMs: v.durationMs, bytes: v.bytes };
    },
    // 2026-11-07：回给某个具体的人/群（订阅直通的 relay 用）。
    // 不受「通知发到微信」开关影响——那个开关管的是主动打扰，这里回的是别人问过的话。
    async sendTo(to, text) {
      const acc = loadAccount();
      const target = String(to || "").trim();
      const body = String(text || "").trim();
      if (!acc?.token) throw Object.assign(new Error("微信没登录"), { status: 409 });
      if (!target) throw Object.assign(new Error("缺少目标会话"), { status: 400 });
      if (!body) return { ok: false, detail: "内容为空" };
      const r = await reply(acc, target, body, contexts[target] || "", "", "");
      stats.lastNotifyAt = now();
      if (r && r.failedText > 0) {
        stats.notifyFailed++;
        stats.lastNotifyError = preview(String(r.error || "未送达"), 160);
        return { ok: false, detail: String(r.error || "未送达") };
      }
      stats.notifyOk++;
      return { ok: true, detail: "已回复" };
    },
    async notifyOwner(text, imagePath, filePath, { verbatim = false } = {}) {
      const acc = loadAccount();
      if (!acc?.token || !acc.userId) throw Object.assign(new Error("微信没登录"), { status: 409 });
      if (!settings().notify) throw Object.assign(new Error("没打开「通知发到微信」"), { status: 409 });
      const contextToken = contexts[acc.userId] || "";
      // 定时原文只排一条文本，不能让通用回复把正文里的本地路径变成附件。
      if (verbatim && (typeof text !== "string" || !text.trim() || text.length > MAX_TEXT || imagePath || filePath))
        throw Object.assign(new Error("原文通知只支持一条非空纯文本"), { status: 400 });
      const result = verbatim
        ? await enqueue(acc, [{ to: acc.userId, text, contextToken }], true)
        : await reply(acc, acc.userId, text || "", contextToken, imagePath || "", filePath || "", true);
      const detail = result.failedText > 0 ? String(result.error || "未送达") : "";
      stats.lastNotifyAt = now();
      if (detail) {
        stats.notifyFailed++;
        stats.lastNotifyError = preview(detail, 160);
        throw Object.assign(new Error(`微信发送失败：${detail}`), { status: 502, partial: result.sent > 0, unconfirmed: result.unconfirmed });
      }
      stats.notifyOk++;
      stats.lastNotifyError = "";
      return { ok: true };
    },
    _waitIdle: async () => { while (loop || sendTail) await sleep(10); },
  };
}
