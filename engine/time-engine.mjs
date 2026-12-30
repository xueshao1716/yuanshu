// 时间引擎 v2：任务中心（2026-08-25，MyAgents 任务系统路线）
// 升级点：
//   ① 状态机：active（调度中）/ paused（暂停）/ done（一次性完成）/ archived（归档）——只调度 active
//   ② queueId 执行身份：每次执行一个唯一 ID；stop 拿到业务确认才算成功，失败保留 stopped 投影
//   ③ 运行历史：每任务最近 20 条 {queueId, startedAt, durationMs, status, result}——追踪复盘的基础
//   ④ 原子持久化；旧格式自动迁移（无 state 的任务补 active）
// 兼容：register/remove/list/check/_isDue 签名不变，server 与前端平滑升级
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { randomUUID } from "node:crypto";
import { atomicWriteJson } from "./atomic-io.mjs";
import { deriveRunTitle } from "./run-title.mjs";
import { deliveryReceipt } from "./delivery-receipt.mjs";
import { eveningRecovery } from "./evening-recovery.mjs";
import { reminderError, reminderOf, runReminder } from "./time-reminder.mjs";

const DEFAULT_TASKS_FILE = path.join(os.homedir(), ".pi", "agent", "time-tasks.json");
const CHECK_MS = 20_000;
const HISTORY_CAP = 20;
const RESULT_CAP = 16000; // 反思/长输出要能复盘，200 字会把正文裁没

export function createTimeEngine(runner, opts = {}) {
  const taskFile = opts.file || DEFAULT_TASKS_FILE;
  const onTaskFinished = opts.onTaskFinished || null; // 主动通知钩子：每次终态（含失败/停止）都回调，fire-and-forget
  const onTaskDone = opts.onTaskDone || null; // 技能沉淀钩子（09-03）：任务成功完成后 fire-and-forget，不阻塞
  // 2026-11-07：她自己发起的这次执行也要有可追 id + 名字（内部 run，复用 run-store）。
  // 没注入就保持旧行为——调度语义与测试都不受影响。
  const rounds = opts.rounds && typeof opts.rounds.begin === "function" ? opts.rounds : null;
  let tasks = [];
  let timer = null;
  const running = new Map(); // taskId → queueId（执行身份）
  const controllers = new Map(); // taskId → AbortController（真正取消 runner）
  const stopRequested = new Set();

  function migrate(t) {
    if (!t.state) t.state = "active";
    if (!Array.isArray(t.history)) t.history = [];
    return t;
  }
  function load() {
    try {
      if (fs.existsSync(taskFile)) {
        const d = JSON.parse(fs.readFileSync(taskFile, "utf8"));
        tasks = (Array.isArray(d.tasks) ? d.tasks : []).map(migrate);
        let changed = false;
        for (const t of tasks) {
          const run = t.scheduledRun;
          if (run?.status !== "started") continue;
          run.status = "interrupted";
          const startedAt = Date.parse(run.startedAt);
          recordRun(t, run.queueId, Number.isFinite(startedAt) ? startedAt : Date.now(),
            "interrupted", "服务重启，执行和通知结果未确认；未自动重跑", run.runId, "schedule");
          t.history[0].durationMs = null;
          if (t.type === "once" && t.state === "active") t.state = "archived";
          changed = true;
        }
        if (changed) save();
      }
    } catch { tasks = []; }
  }
  function save() {
    try {
      fs.mkdirSync(path.dirname(taskFile), { recursive: true });
      atomicWriteJson(taskFile, { tasks, updatedAt: new Date().toISOString() });
      return true;
    } catch { return false; }
  }

  // 注册：type=once(需 date+at) / daily(at) / weekly(day+at, 周一=1)
  function register({ type = "daily", at = "09:00", day, date, prompt = "", label = "", notify = false, model = "", title = "", reminderText, alarmAt }) {
    const error = reminderError({ type, at, reminderText, alarmAt });
    if (error) return { error };
    if (type === "weekly" && reminderText) {
      if (typeof day === "string" && /^[1-7]$/.test(day)) day = Number(day);
      if (!Number.isInteger(day)) return { error: "weekly 提醒需要整数 day（1-7，周一=1）" };
    }
    if (reminderText) prompt ||= reminderText;
    if (!prompt) return { error: "缺少任务描述 prompt" };
    if (!/^\d{2}:\d{2}$/.test(at)) return { error: "at 格式应为 HH:MM（如 09:00）" };
    // 2026-11-07：任务也带一个给人看的名字（派活传任务名，定时任务用 label 推导）；
    // 只加字段，调度语义不变。没给 label/title 的老任务保持不写，显示时仍用 label。
    const named = String(title || "").trim() || (label ? deriveRunTitle({ label }) : "");
    const t = { id: randomUUID().slice(0, 8), type, at, day: day ?? null, date: date ?? null, prompt, label, created: new Date().toISOString(), lastRun: null, runs: 0, state: "active", history: [], notify: notify === true };
    if (named) t.title = named;
    if (reminderText) t.reminderText = reminderText;
    if (alarmAt) t.alarmAt = alarmAt;
    // 2026-10-22：允许按任务钉模型（夜间反思走有额度的通道），空 = 跟随默认
    if (model) t.model = String(model).slice(0, 80);
    if (type === "once" && !/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return { error: "once 任务需要 date（YYYY-MM-DD）" };
    if (type === "once" && reminderText) {
      // 只在登记时检查，重启后仍允许当天已登记的提醒补跑。
      const stamp = date + "T" + at;
      const slot = new Date(stamp);
      if (typeof date !== "string" || localStamp(slot) !== stamp) return { error: "提醒日期或时间不存在" };
      if (slot.getTime() < Date.parse(t.created)) return { error: "一次性提醒时间已过，请指定未来时间" };
    }
    if (type === "weekly" && !(day >= 1 && day <= 7)) return { error: "weekly 任务需要 day（1-7，周一=1）" };
    tasks.push(t);
    if (!save()) {
      tasks.pop();
      return { error: "任务保存失败，未注册" };
    }
    return { id: t.id };
  }
  // 只改模型，不动调度
  function setModel(id, model) {
    const t = find(id);
    if (!t) return { error: "任务不存在" };
    const m = String(model || "").trim();
    if (m) t.model = m.slice(0, 80); else delete t.model;
    save();
    return { ok: true, id, model: t.model || "" };
  }

  function remove(id) {
    const before = tasks.length;
    tasks = tasks.filter(t => t.id !== id);
    const changed = tasks.length !== before;
    if (changed) { running.delete(id); save(); }
    return { removed: changed };
  }
  function list() { return tasks.map(t => ({ ...t, running: running.has(t.id) })); }
  function find(id) { return tasks.find(t => t.id === id); }

  // ── 状态机：active ⇄ paused；active/done → archived；once 跑完自动 done ──
  function setState(id, state) {
    const t = find(id);
    if (!t) return { error: "任务不存在" };
    const allowed = { active: ["paused", "archived"], paused: ["active", "archived"], done: ["archived"], archived: [] };
    if (!(allowed[t.state] || []).includes(state)) return { error: `不允许 ${t.state} → ${state}` };
    t.state = state; save();
    return { ok: true, state };
  }
  function pause(id) { return setState(id, "paused"); }
  function resume(id) { return setState(id, "active"); }
  function archive(id) { return setState(id, "archived"); }

  // ── 执行身份与运行历史 ──
  function recordRun(t, queueId, startedAt, status, result, runId = "", trigger) {
    t.history = t.history || [];
    // runId = 内部 run 的可追 id（看门狗/审计行用它指认这次执行）；老记录没有这个字段也不影响读取。
    const text = String(result || "");
    t.history.unshift({ queueId, runId, startedAt, durationMs: Date.now() - startedAt, status, result: text.slice(0, RESULT_CAP), resultTruncated: text.length > RESULT_CAP, ...(trigger ? { trigger } : {}) });
    if (t.history.length > HISTORY_CAP) t.history.length = HISTORY_CAP;
  }

  // 执行一次（调度到期 or 手动 runNow 共用）；返回 queueId
  async function execute(t, trigger = "schedule", slotDay = "") {
    const queueId = randomUUID().slice(0, 12);
    const startedAt = Date.now();
    const previousStart = t.lastStart;
    const previousSchedule = t.scheduledRun;
    // Legacy timestamps do not identify the trigger. Keep their conservative
    // dedupe decision, but never use a new manual run as schedule evidence.
    if (trigger === "manual" && !Object.hasOwn(t, "scheduledRun")) {
      const legacy = legacyStart(t);
      t.scheduledRun = legacy ? { startedAt: legacy.toISOString(), status: "legacy" } : null;
    }
    t.lastStart = new Date(startedAt).toISOString();
    if (trigger === "schedule") {
      t.scheduledRun = { slotDay, queueId, startedAt: t.lastStart, status: "started" };
    }
    // A run that can send notifications or mutate files needs a durable claim.
    if (!save()) {
      if (previousSchedule === undefined) delete t.scheduledRun;
      else t.scheduledRun = previousSchedule;
      if (previousStart === undefined) delete t.lastStart;
      else t.lastStart = previousStart;
      return { error: "任务启动记录写入失败，未执行", status: "error" };
    }
    const controller = new AbortController();
    // 先建内部轮次：成功/失败/取消都要在 finally 收尾（不能只有开始）。
    const round = rounds ? rounds.begin({
      kind: "time",
      refId: t.id,
      title: t.title || "",
      label: t.label || "",
      surface: "cron",
      meta: { queueId, trigger },
    }) : null;
    running.set(t.id, queueId);
    controllers.set(t.id, controller);
    stopRequested.delete(t.id);
    const decide = claim => eveningRecovery({ tasks, task:t, day:slotDay, localYmd, running, resultCap:RESULT_CAP, claim });
    const reminder = reminderOf(t);
    const recovery = !reminder && trigger === "schedule" ? decide() : null;
    const notify = t.notify === true && !recovery;
    // 占位与兜底终态一次原子写入。即使发送后崩溃，也不会自动再投。
    const claim = recovery?.row && onTaskFinished ? {
      taskId:recovery.taskId, day:slotDay, queueId:recovery.row.queueId, attemptId:queueId,
      delivery:{ status:"unconfirmed" },
    } : null;
    if (claim) recovery.row.redelivery = claim;
    let status = "ok", result = "", reminderStatus = "";
    try {
      const runOnce = () => {
        const task = { ...t, firedAt: new Date().toISOString(), queueId, trigger, internalRunId: round?.runId || "" };
        if (reminder) {
          if (!opts.reminder) throw new Error("未接入微信提醒通道");
          return runReminder(reminder, task, controller.signal, opts.reminder);
        }
        return runner?.(task, controller.signal);
      };
      // round.enter 用 AsyncLocalStorage 把这一轮的 id/title 带进工具审计；
      // 没有内部轮次（未注入 rounds 或写盘失败）就跑原来的路径。
      const out = recovery ? recovery.result : round ? await round.enter(runOnce) : await runOnce();
      if (reminder && !recovery) reminderStatus = out?.reminderStatus || "";
      result = typeof out === "string" ? out : (out?.text ?? out?.result ?? "");
    } catch (e) {
      status = "error";
      result = String(e?.message || e).slice(0, 200);
      console.log(`[time-engine] 任务 ${t.id} 执行失败: ${result.slice(0, 150)}`);
    } finally {
      // stop 已把该 queueId 从 running 移除 → 本次结果标记 stopped（业务确认语义）
      const confirmed = running.get(t.id) === queueId;
      if (confirmed) running.delete(t.id);
      controllers.delete(t.id);
      if (stopRequested.delete(t.id) || controller.signal.aborted) status = "stopped";
      else if (!confirmed) status = status === "error" ? "error" : "stopped";
      t.lastRun = new Date(startedAt).toISOString();
      t.runs = (t.runs || 0) + 1;
      recordRun(t, queueId, startedAt, status, result, round?.runId || "", trigger);
      const historyRow = t.history[0];
      if (status === "ok" && reminderStatus) historyRow.reminderStatus = reminderStatus;
      const expectsNotice = !!onTaskFinished && (status === "error" || (status === "ok" && (notify || claim)));
      if (expectsNotice) historyRow.delivery = { status: "unconfirmed" };
      if (trigger === "schedule") {
        t.scheduledRun.status = status;
        t.scheduledRun.finishedAt = new Date().toISOString();
      }
      if (t.type === "once" && t.state === "active") t.state = "done"; // 一次性完成自动入档
      const saved = save();
      // 收尾内部 run：ok→completed、error→failed、stopped→stopped（取消也写终态）。
      if (round) {
        const finalStatus = status === "ok" ? "completed" : status === "stopped" ? "stopped" : "failed";
        round.finish(finalStatus, { error: finalStatus === "completed" ? "" : result });
      }
      if (onTaskFinished && saved) {
        const finish = async () => {
          try {
            const current = claim && status === "ok" && localYmd(new Date()) === slotDay ? decide(claim) : null;
            const retry = current?.row === recovery?.row && claim && current?.row?.redelivery === claim
              && current.taskId === claim.taskId && current.row.queueId === claim.queueId
              && current.notice.body === recovery.notice.body
              && current.notice.allowedChannels.every(k => recovery.notice.allowedChannels.includes(k));
            const receipt = await onTaskFinished({
              id: t.id, queueId,
              // 原文只经过专用纯文本通道；通用结果通知的标题会再次解析附件。
              label: reminder ? "微信提醒" : t.label || String(t.prompt || "").slice(0, 60),
              title: reminder ? "" : t.title || "",
              status, result:historyRow.result, notify:notify || !!retry, trigger,
              ...(historyRow.reminderStatus ? { reminderStatus:historyRow.reminderStatus } : {}),
              ...(retry ? { redelivery:current.notice } : {}),
            });
            if (!expectsNotice || !receipt) return;
            historyRow.delivery = deliveryReceipt(receipt);
            if (retry) claim.delivery = historyRow.delivery;
            save();
          } catch (e) {
            console.log(`[time-engine] 任务 ${t.id} 通知结果未确认：${String(e?.message || e).slice(0, 100)}`);
          }
        };
        void finish();
      } else if (!saved) {
        console.log(`[time-engine] 任务 ${t.id} 结束记录写入失败，保留启动记录，不发送完成通知`);
      }
      // 技能自主沉淀钩子：任务成功且有实质结果 → 异步评估是否值得沉淀为技能（Hermes 闭环）
      if (onTaskDone && status === "ok" && result && result.length >= 120) {
        try { Promise.resolve(onTaskDone({ label: t.label || t.prompt?.slice(0, 60), result: String(result).slice(0, 4000), trigger: "time-task", taskId: t.id })).catch(() => {}); } catch {}
      }
    }
    return { queueId, status };
  }

  // 手动立即执行（不受 active 校验限制，但 paused/archived 不自动跑）
  async function runNow(id) {
    const t = find(id);
    if (!t) return { error: "任务不存在" };
    if (running.has(t.id)) return { error: "任务正在执行中", queueId: running.get(t.id) };
    const { queueId, error } = await execute(t, "manual");
    return error ? { error } : { ok: true, queueId };
  }

  // stopRun：请求停止当前执行。拿到业务确认（running 移除该 queueId）才算成功；
  // 实际的 Promise 中断由 runner 层配合（本层负责身份核销与 stopped 投影）
  // ⚠️ 不能叫 stop——与定时器 stop() 撞名会被函数声明覆盖
  function stopRun(id) {
    const qid = running.get(id);
    if (!qid) return { stopped: false, reason: "未在执行" };
    stopRequested.add(id);
    controllers.get(id)?.abort();
    const t = find(id);
    if (t) { recordRun(t, qid, Date.now(), "stop_requested", ""); save(); }
    return { stopped: false, stopping: true, queueId: qid };
  }

  // 判断任务在 now 是否到期（含防重复）
  const localYmd = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  function legacyStart(t) {
    const stamps = [t.lastRun, t.lastStart].map(s => Date.parse(s)).filter(Number.isFinite);
    return stamps.length ? new Date(Math.max(...stamps)) : null;
  }
  // 到点之后当天都算到期（不再要求恰好在那一分钟）：服务在 at 那分钟宕机或重启，
  // 起来后当天补跑一次。当天新建/在 at 之后才建的任务不补跑，免得一建就触发。
  function isDue(t, now) {
    if (t.state !== "active") return false;
    const [hh, mm] = String(t.at || "").split(":").map(Number);
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return false;
    const slot = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm);
    if (now < slot) return false;
    const today = localYmd(now);
    const created = t.created ? new Date(t.created) : null;
    if (created && localYmd(created) === today && created > slot) return false;
    const scheduled = t.scheduledRun;
    const startedAt = Object.hasOwn(t, "scheduledRun")
      ? (scheduled?.startedAt ? new Date(scheduled.startedAt) : null)
      : legacyStart(t);
    const lastDay = scheduled?.slotDay || (startedAt && localYmd(startedAt));
    if (t.type === "once") {
      if (t.date !== today) return false;
      if (startedAt || (t.runs || 0) > 0) return false;
      return true;
    }
    if (t.type === "daily") {
      if (lastDay === today) return false;
      return true;
    }
    if (t.type === "weekly") {
      const dow = now.getDay() || 7;
      if (dow !== t.day) return false;
      if (lastDay === today) return false;
      return true;
    }
    return false;
  }

  // 中断不是完成。只报告站内异常，不走关单、授权回收或微信发送回调。
  const reporting = new WeakSet();
  const retryAfter = new WeakMap();
  async function reportGap(t, row) {
    if (!opts.onScheduleGap || row?.trigger !== "schedule" ||
        !["missed","interrupted"].includes(row.status) || row.delivery?.status === "in-app" ||
        reporting.has(row) || Date.now() < (retryAfter.get(row) || 0)) return;
    const key = `schedule-gap:${t.id}:${row.queueId || row.startedAt}`;
    const missed = row.status === "missed";
    const when = row.queueId ? localStamp(row.startedAt).replace("T"," ") : `${t.date} ${t.at}`;
    reporting.add(row);
    try {
      row.delivery = { status:"unconfirmed" };
      if (!save()) return;
      const receipt = await opts.onScheduleGap({
        kind:"task", key, incidentId:key, pending:true, internalOnly:true,
        title:`${t.title || t.label || t.id} · 定时任务${missed ? "错过" : "中断"}`,
        body:`${when} · ${row.result}。请在任务中心核对执行记录和通知回执，避免重复执行。`,
      });
      if (receipt?.ok && receipt.id && !receipt.historyFailed) {
        row.delivery = { status:"in-app", eventId:receipt.id };
        save();
      }
    } catch { console.warn("[time-engine] 中断提醒待重试",t.id); }
    finally {
      reporting.delete(row);
      if (row.delivery?.status === "unconfirmed") retryAfter.set(row,Date.now()+30*60_000);
    }
  }

  async function check() {
    // 同轮到期时先投递原文提醒，避免排在耗时的模型任务后；同类仍按登记顺序。
    const first = [], others = [];
    for (const t of tasks) (t.state === "active" && reminderOf(t) ? first : others).push(t);
    for (const t of [...first, ...others]) {
      if (running.has(t.id) || find(t.id) !== t) continue;
      const now = new Date();
      if (t.type === "once" && t.state === "active" && /^\d{4}-\d{2}-\d{2}$/.test(t.date) && t.date < localYmd(now)) {
        t.state = "archived";
        recordRun(t, "", now.getTime(), legacyStart(t) ? "interrupted" : "missed",
          "已过一次性任务日期；未自动重跑", "", "schedule");
        save();
      }
      for (const row of t.history) {
        if (row.delivery?.status === "unconfirmed" || (t.state !== "paused" && row === t.history[0])) void reportGap(t,row);
      }
      if (isDue(t, now)) {
        const run = await execute(t, "schedule", localYmd(now));
        if (run.error) console.log(`[time-engine] 任务 ${t.id}：${run.error}`);
      }
    }
  }

  function start() {
    if (timer) return;
    load();
    console.log(`[time-engine] 任务中心已启动（${tasks.filter(t => t.state === "active").length} 个调度中 / 共 ${tasks.length} 个，每 ${CHECK_MS / 1000}s 检查）`);
    // 按墙钟的 :00 / :20 / :40 对齐，避免从进程启动秒数起永久偏移。
    function arm() {
      timer = setTimeout(() => {
        arm();
        void check();
      }, CHECK_MS - Date.now() % CHECK_MS);
    }
    arm();
    check(); // 启动立即检查一次（补跑重启期间到点的任务）
  }
  function stop() { if (timer) { clearTimeout(timer); timer = null; } }

  return { start, stop, stopRun, register, setModel, remove, list, check, pause, resume, archive, setState, runNow, find, _isDue: isDue, _file: taskFile };
}

// 时间感知文本：统一由 yuanshu-seams 的 promptTimeText 产出（含"过了多久"）。
// 这里原本还有一个 nowContext()，与它是重复实现（三份时间格式化里的两份），
// 且**全仓零调用者**，2026-09-14 删除——避免第三套时钟各说各话。

// 2026-11-05：时间戳只留一份实现，server 不再内联拼 getFullYear。
// 返回本地时区的 YYYY-MM-DDTHH:MM（time-engine 的 date/at 字段就吃这个格式）。
export function localStamp(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
