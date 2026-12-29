// engine/notifier.mjs —— 主动通知中枢：长任务做完 / 智能体想主动告诉用户时，统一从这里发。
// 扇出：全局 SSE（网页、桌面客户端、手机客户端各自订阅后弹系统通知）+ 微信（面板里打开了「通知发到微信」才会真发）+ 落盘（离线补读）。
// 为什么要有：会话 SSE 只有“正在看这个会话”的页面才收得到，任务在没人看的时候做完，用户永远不知道。
import fs from "node:fs";
import { safeText } from "./dynamic-snapshot.mjs";
import { formatWechatPush } from './wechat/push-format.mjs';
import path from "node:path";
import { randomUUID } from "node:crypto";
import { readToken as ppReadToken, send as ppSend } from "./notify-channel.mjs";
import { readConfig as qqReadConfig, sendQq } from "./qq-channel.mjs";
// 2026-11-09：退化自救的全局暂停闸。闸开时**外发全停**（微信 / PushPlus），
// 站内 SSE 与落盘照旧——它们不是"往外发"，本地界面还得看得见发生了什么。
import { readPauseGate } from "./degradation.mjs";

const RING = 100;
const LONG_RUN_MS = Number(process.env.YUANSHU_NOTIFY_LONG_RUN_MS) || 45_000;

export function createNotifier({ file, center, workspace, wechat = null, now = Date.now, log = console, wsRoot = "D:/pi-workspace" } = {}) {
  let seq = 0;
  let events = [];
  const subs = new Set();

  try {
    if (file && fs.existsSync(file)) {
      const saved = JSON.parse(fs.readFileSync(file, "utf8"));
      if (Array.isArray(saved?.events)) { events = saved.events.slice(-RING); seq = Number(saved.seq) || events.reduce((m, e) => Math.max(m, e.seq || 0), 0); }
    }
  } catch { /* 坏文件当空处理，通知不是关键数据 */ }

  const persist = () => {
    if (!file) return;
    try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify({ seq, events })); }
    catch (e) { log.warn?.(`[notifier] 落盘失败: ${String(e?.message || e).slice(0, 80)}`); }
  };

  const send = (sub, ev) => { try { sub.write(`event: notify\ndata: ${JSON.stringify(ev)}\n\n`); } catch { /* 订阅端已断开 */ } };

  async function notify({ kind = "agent", title = "", body = "", sessionId = "", key = "", incidentId, pending, status, toWechat = false, allowedChannels, internalOnly = false, sender = "", summary = "", facts = [] } = {}) {
    let t = String(title || "").trim().slice(0, 80) || "元枢";
    const report = ['task', 'morning', 'night', 'run', 'watchdog'].includes(kind);
    let b = String(body || "").trim().slice(0, report ? 16000 : 600);
    if (report && !center) b = safeText(b, 16000, true);
    if (!b && !title) return { ok: false, error: "通知内容为空" };
    const ev = { id: randomUUID(), seq: ++seq, ts: now(), kind, title: t, body: b, sessionId: String(sessionId || ""), key: String(key || "") };
    if (center) {
      Object.assign(ev,{ workspace, incidentId, pending, status })
      try {
        const row = center.append(ev)
        t = row.title
        b = row.body
        if (kind === "run" && !row.summaryOnly) {
          summary = row.status
          facts = row.durationMs == null ? [] : [`用时 ${Math.round(row.durationMs/1000)} 秒`]
        }
      } catch {
        ev.historyFailed = true
        t = safeText(t,80)
        b = "历史保存异常 · " + safeText(b,16000,true)
        log.warn?.("[动态] 保存失败，将从通知缓存补写")
      }
      Object.assign(ev,{title:t,body:b})
    }
    events.push(ev);
    if (events.length > RING) events.splice(0, events.length - RING);
    persist();
    for (const sub of subs) send(sub, ev);
    const result = { ok: true, id: ev.id, seq: ev.seq, clients: subs.size, wechat: "skipped" };
    if (ev.historyFailed) result.historyFailed = true;
    if (internalOnly) return result;
    // ⓪ 退化自救的全局暂停闸：外发（微信 / PushPlus）只记不发；站内 SSE 与落盘不受影响。
    let gate = { on: false, reason: "" };
    try { gate = readPauseGate(wsRoot); } catch { /* 读不到闸就当没暂停 */ }
    if (gate.on) {
      result.paused = true;
      result.pauseReason = gate.reason || "";
      result.wechat = "paused";
      result.pushplus = "paused";
      result.qq = "paused";
      log.warn?.(`[notifier] 全局暂停中，只记不发：${kind}`);
      return result;
    }
    const allowed = channel => allowedChannels == null || allowedChannels.includes(channel);
    if (allowed("wechat") && toWechat && wechat?.notifyOwner) {
      try {
        // 桥接层完成排版后再统一分段、编号，并汇总整次发送结果。
        const receipt = await wechat.notifyOwner(formatWechatPush({ title: t, body: b, kind, sender, summary, facts }));
        if (receipt?.ok === false) throw Object.assign(new Error(receipt.detail || '未送达'), {
          partial:receipt.partial, unconfirmed:receipt.unconfirmed !== false,
        });
        result.wechat = "sent"; log.info?.(`[notifier] 微信已发：${kind}`);
      }
      catch (e) {
        const state = e?.partial ? "partial"
          : kind === "task" && e?.status === 409 ? "skipped"
          : e?.unconfirmed || e?.code || e?.name === "TimeoutError" ? "unconfirmed"
          : kind === "task" && e?.unconfirmed !== false ? "unconfirmed" : "failed";
        result.wechat = state === "failed" ? `failed: ${String(e?.message || e).slice(0, 80)}` : state;
        log.warn?.(`[notifier] 微信通知未完整确认: ${result.wechat}`);
      }
    }
    // PushPlus 支路（独立并行，不影响微信通道）
    {
      const ppToken = allowed("pushplus") && ppReadToken(wsRoot);
      if (ppToken) {
        try {
          await ppSend(ppToken, t, b.slice(0, 600));
          result.pushplus = "sent";
        } catch (e) {
          result.pushplus = /^HTTP 4\d\d\b/.test(e?.message) ? "failed" : "unconfirmed";
        }
      } else {
        result.pushplus = "skipped";
      }
    }
    // QQ 支路（2026-12-22：微信老限流，QQ 作独立兜底；未配置时跳过）
    {
      try {
        if (allowed("qq") && qqReadConfig(wsRoot)) {
          try {
            await sendQq(wsRoot, `${t}${b ? `\n${b.slice(0, 600)}` : ""}`);
            result.qq = "sent";
            log.info?.(`[notifier] QQ 已发：${kind}`);
          } catch (e) {
            result.qq = /^(Qmsg|OneBot) (200|4\d\d)\b/.test(e?.message) ? `failed: ${String(e?.message || e).slice(0, 80)}` : "unconfirmed";
            log.warn?.(`[notifier] QQ 通知失败: ${result.qq}`);
          }
        } else {
          result.qq = "skipped";
        }
      } catch { result.qq = "skipped"; }
    }
    return result;
  }

  // 长对话 run 终态：只对“跑了一阵子、用户大概率已经走开”的跑完/失败发，短问答不打扰。
  // 2026-11-05：不该通知的分支必须**同步**返回 null。原来是 async 函数，
  // 连"短问答不打扰"这种情况也返回 Promise，调用方拿到的既不是 null 也不好判断。
  function runFinished(run, { minMs = LONG_RUN_MS, toWechat = false, compose = null } = {}) {
    if (!run || run.kind === "internal") return null;
    try { center?.refreshRun?.(run) } catch { log.warn?.("[动态] 未能更新关联告警") }
    if (!["completed", "failed"].includes(run.status)) return null;
    const _start = Date.parse(run.startedAt || run.createdAt || "");
    const _end = Date.parse(run.completedAt || run.failedAt || "") || now();
    if (!Number.isFinite(_start) || _end - _start < minMs) return null;
    return runFinishedNotify(run, { minMs, toWechat, compose });
  }

  async function runFinishedNotify(run, { minMs = LONG_RUN_MS, toWechat = false, compose = null } = {}) {
    if (!run || !["completed", "failed"].includes(run.status)) return null;
    const start = Date.parse(run.startedAt || run.createdAt || "");
    const end = Date.parse(run.completedAt || run.failedAt || "") || now();
    if (!Number.isFinite(start) || end - start < minMs) return null;
    const secs = Math.round((end - start) / 1000);
    const failed = run.status === "failed";
    let title = failed ? "元枢 · 任务失败" : "元枢 · 任务完成";
    let body = failed ? `${String(run.error || "未知原因").slice(0, 160)}（已运行 ${secs} 秒）` : `已运行 ${secs} 秒，回到元枢查看结果`;
    let sender = "", summary = "", facts = [];
    // 2026-10-31：她说要把结果推到手机/微信（之前只发应用内，微信收不到）
    let silent = false
    if (typeof compose === "function") {
      try {
        const c = await compose({ run, secs, failed });
        silent = c === null
        if (c) { title = c.title || title; body = c.body || body; sender = c.sender || ""; summary = c.summary || ""; facts = Array.isArray(c.facts) ? c.facts : [] }
      } catch { /* 写作失败用默认文案 */ }
    }
    if (silent) {
      if (!center) return null
      const id = randomUUID()
      try {
        const row = center.append({ workspace, id, ts: now(), kind: "run", title, body,
          sessionId: run.sessionId, key: `run:${run.id}` })
        return { ok: !!row, id, clients: 0, wechat: "skipped" }
      } catch { log.warn?.("[动态] 静默记录保存失败"); return { ok: false } }
    }
    return notify({
      kind: "run", sessionId: run.sessionId, key: `run:${run.id || run.sessionId}`,
      title, body, sender, summary, facts, toWechat,
    });
  }

  const visible = e => !workspace || e.workspace === workspace
  function subscribe(res, req, after, canView = () => true) {
    res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    let hb
    const close = () => { clearInterval(hb); subs.delete(sub) }
    const sub = { write: (s) => {
      if (res.writableEnded) return close()
      let ok = false
      try { ok = canView() } catch {}
      if (!ok) { close(); res.end(); return }
      res.write(s)
    } };
    subs.add(sub)
    hb = setInterval(() => { try { sub.write(": ping\n\n"); } catch { close() } }, 20000);
    hb.unref?.();
    req.on("close", close);
    // after 缺省 = 只看以后的；显式给了游标才补发（重连不丢）
    if (Number.isInteger(after)) for (const ev of events) if (ev.seq > after && visible(ev)) send(sub, {...ev,replay:true});
    try { sub.write(`event: subscribed\ndata: ${JSON.stringify({ lastSeq: seq })}\n\n`); } catch { close() }
  }

  return { notify, runFinished, subscribe, importHistory: () => center.importEvents(events),
    list: (after = 0) => events.filter((e) => e.seq > after && visible(e)), get lastSeq() { return seq; }, get clients() { return subs.size; } };
}

export const NOTIFY_USER_TOOL = {
  type: "function",
  function: {
    name: "notify_user",
    description: "主动告诉用户一件事（会推到用户所有已打开的元枢：网页/电脑端/手机端系统通知，开了「通知发到微信」时也发微信）。"
      + "只在这些时候用：长任务/后台任务/定时任务做完或出了问题，用户很可能已经离开页面。"
      + "你答应过“做完告诉你”，就在做完时调用它，而不是只在对话里说一句。别用它闲聊或重复刚刚已经在对话里说过的话。",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "一句话标题，例如“视频已生成”" },
        body: { type: "string", description: "结果摘要（含关键产物位置或失败原因），不超过 200 字" },
        wechat: { type: "boolean", description: "是否同时发微信，默认发（用户没开微信通知时自动跳过）" },
      },
      required: ["title", "body"],
    },
  },
};

export async function execNotifyUser(notifier, args = {}, ctx = {}) {
  const title = String(args?.title || "").trim();
  const body = String(args?.body || "").trim();
  if (!title || !body) return { text: "notify_user 需要 title 和 body", isError: true };
  const r = await notifier.notify({ kind: "agent", title, body, sessionId: ctx.sessionId || "", key: ctx.sessionId ? `agent:${ctx.sessionId}` : "", toWechat: args?.wechat !== false });
  const wx = r.wechat === "sent" ? "，微信已发送" : r.wechat.startsWith("failed") ? `，微信没发出去（${r.wechat.slice(8)}）` : "";
  const reach = r.clients ? `已推到 ${r.clients} 个在线端` : "当前没有在线客户端，用户下次打开会看到";
  return { text: `已通知用户：${reach}${wx}`, isError: false };
}
