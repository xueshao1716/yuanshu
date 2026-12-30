// 通知的数字、名称与状态由程序确定。没有查询结果不等于查实为零。
const clip = (value, limit = 24) => {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text.length > limit ? text.slice(0, limit - 1) + "…" : text;
};
const names = values => Array.isArray(values)
  ? values.filter(v => typeof v === "string").map(v => clip(v, 42)).filter(Boolean) : [];
const count = n => Number.isSafeInteger(n) && n >= 0 ? n : null;
const askPath = "事务台 → 高级 → 待你拍板";

function currentAsks(pending, now) {
  return pending.filter(a => a?.state === "pending" && (!a.expiresAt || a.expiresAt > now))
    .map(a => clip(a.text || a.reason || a.id)).filter(Boolean);
}

export function morningFacts(items, pending = [], now = Date.now()) {
  const askTitles = currentAsks(pending, now);
  if (!Array.isArray(items) || !items.every(x => x && typeof x === "object" && !Array.isArray(x))) {
    return { pending: null, askTitles };
  }
  const open = items.filter(x => !x.done);
  return { pending: open.length, first: clip(open[0]?.text || open[0]?.title, 30), askTitles };
}

export function coldWakeFacts({ now, hours, tasks = [], ledger = [], pending = [] }) {
  const since = now - hours * 3600000;
  const recent = at => at >= since && at <= now;
  const done = [];
  for (const task of tasks) {
    const row = task?.history?.[0];
    if (task?.running || row?.status !== "ok" || !Number.isFinite(row.startedAt)) continue;
    if (row.durationMs != null && count(row.durationMs) == null) continue;
    if (!recent(row.startedAt + (row.durationMs ?? 0))) continue;
    const name = clip(task.label || task.title || task.id);
    if (name) done.push(name);
  }
  const blocked = [];
  for (const row of ledger) {
    const at = Number(row?.at) || Date.parse(row?.at);
    if (!recent(at) || row?.verdict !== "RED") continue;
    blocked.push(clip(row.runId, 12) + "：" + (clip(row.summary, 28) || "交付检查未通过"));
  }
  const askTitles = currentAsks(pending, now);
  if (!done.length && !blocked.length && !askTitles.length) return null;
  return { away: hours + " 小时", done, blocked, asks: askTitles.length, askTitles };
}

function away({ away, done, blocked, asks, askTitles, source }) {
  const d = names(done), b = names(blocked), a = count(asks), titles = names(askTitles);
  const parts = [];
  if (a) parts.push(a + " 件等你拍板" + (titles.length ? "：" + titles[0] : "") + "（" + askPath + "）");
  if (b.length) parts.push(b.length + " 件卡住：" + b.slice(0, 2).join("、") + (b.length > 2 ? " 等" : ""));
  if (d.length) parts.push("做完 " + d.length + " 件：" + d.slice(0, 3).join("、") + (d.length > 3 ? " 等" : ""));
  if (!parts.length) return "已经 " + (away || "一阵子") + " 没聊了。我在，不用特意回。";
  return (away ? "近 " + away + "：" : "") + parts.join("；") + "。" + (source ? "（来源：" + clip(source) + "）" : "");
}

function reflection({ events, winner, report, learned }) {
  const parts = [];
  if (report) parts.push("读到了复盘报告");
  else if (count(events)) {
    parts.push("回放 " + events + " 条轨迹");
    if (winner) parts.push("选中策略「" + clip(winner) + "」");
  }
  if (count(learned)) parts.push("经验库记录 " + learned + " 条");
  return parts.length ? parts.join("，") + "。" : "这次没有足够的复盘依据。";
}

function night({ events, learned, work }) {
  const parts = work?.length ? ['今日进展：'+work.join('；')] : [];
  if (count(events) !== null) parts.push("今天有 " + events + " 个会话更新");
  if (count(learned)) parts.push("经验库记录 " + learned + " 条");
  return parts.length ? parts.join("，") + "。" : "今晚还没有可核实的统计。";
}

function morning({ pending, first, askTitles, work }) {
  const titles = names(askTitles);
  const todo = count(pending) === null ? (titles.length ? "" : "未能读取待办清单。")
    : "今天有 " + pending + " 件待办" + (pending && first ? "，第一件是「" + clip(first, 30) + "」" : "") + "。";
  const asks = titles.length ? titles.length + " 件待确认：" + titles[0] + "（" + askPath + "）。" : "";
  return "早，" + (work?.length ? '昨日进展：'+work.join('；')+'。' : '') + todo + asks;
}

export const factNotices = Object.freeze({
  away, reflection, night, morning,
  ask: ({ what }) => "待确认：" + (clip(what, 50) || "请查看原始请求") + "（" + askPath + "）。",
});
