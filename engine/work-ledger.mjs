import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { normalizeWork, noticeId, noticeWork, timestamp } from "./work-ledger-event.mjs";
export { cleanWorkText } from "./work-ledger-event.mjs";

export const WORK_LEDGER_DIR = "记忆/运行时/工作台账";

function filename(item) {
  const key = JSON.stringify([item.id, item.eventId]);
  return createHash("sha256").update(key).digest("hex") + ".json";
}

function readEvent(dir, name) {
  const file = path.join(dir, name);
  if (!fs.lstatSync(file).isFile()) throw new Error("工作事件不是普通文件");
  const event = normalizeWork(JSON.parse(fs.readFileSync(file, "utf8")));
  if (filename(event) !== name) throw new Error("工作事件编号不匹配");
  return event;
}

// 临时文件写完后以硬链接原子发布：同一事件只有一个写者能成功，重试不覆盖首次登记。
export function recordWork(root, event) {
  const item = normalizeWork(event);
  const dir = path.join(root, WORK_LEDGER_DIR);
  const name = filename(item);
  const tmp = path.join(dir, "." + randomUUID() + ".tmp");
  fs.mkdirSync(dir, { recursive: true });
  try {
    fs.writeFileSync(tmp, JSON.stringify(item, null, 2), { flag: "wx", mode: 0o600 });
    try {
      fs.linkSync(tmp, path.join(dir, name));
      return item;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      return readEvent(dir, name);
    }
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

function loadEvents(root, warnings) {
  const dir = path.join(root, WORK_LEDGER_DIR);
  const events = [];
  try {
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith(".json")) continue;
      try { events.push(readEvent(dir, name)); }
      catch { warnings.add("工作台账部分记录损坏或不可读"); }
    }
  } catch (error) {
    warnings.add(error.code === "ENOENT" ? "工作台账缺失" : "工作台账不可读");
  }
  return events;
}

function loadNotices(root, warnings) {
  const notices = new Map();
  try {
    const data = JSON.parse(fs.readFileSync(path.join(root, "记忆/运行时/投递.json"), "utf8"));
    if (!Array.isArray(data?.items)) throw new Error("投递记录格式异常");
    for (const entry of data.items) {
      try {
        const item = noticeWork(entry);
        if (item && item.at < (notices.get(item.id)?.at ?? Infinity)) notices.set(item.id, item);
      } catch { warnings.add("投递账部分记录损坏"); }
    }
  } catch (error) {
    warnings.add(error.code === "ENOENT" ? "投递账缺失" : "投递账损坏或不可读");
  }
  return notices;
}

function localDay(at) {
  const d = new Date(at);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

// 按本地自然日回放；查询昨日时，今天的登记不能改写昨天的历史。
export function readWorkLedger(root, { now = Date.now(), day = localDay(now), includeClosed = false } = {}) {
  timestamp(now);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || localDay(Date.parse(day + "T00:00:00")) !== day) {
    throw new Error("工作日期应为本地 YYYY-MM-DD");
  }
  const warnings = new Set();
  const visible = item => item.at <= now && localDay(item.at) <= day;
  const events = loadEvents(root, warnings).filter(visible);
  const notices = loadNotices(root, warnings);
  // 投递重试不产生新进展。登记与通报通过项目、版本和阶段对应，状态只以登记为准。
  const aliases = new Map();
  for (const item of events) {
    const key = noticeId(item);
    if (key) aliases.set(key, item.id);
  }
  for (const item of notices.values()) {
    if (visible(item)) events.push(item);
  }
  events.sort((a, b) => a.at - b.at || Number(b.source === "据通报") - Number(a.source === "据通报"));
  let last = null;
  const latest = new Map();
  for (const item of events) {
    const id = aliases.get(item.id) ?? item.id;
    if (item.source === "据通报" && latest.has(id)) continue;
    if (localDay(item.at) < day) last = item;
    latest.set(id, item);
  }
  const items = [], carry = [];
  for (const item of latest.values()) {
    if (localDay(item.at) === day) items.push(item);
    else if (item.status !== "done") carry.push(item);
  }
  const result = { items, warnings: [...warnings], carry, last };
  if (includeClosed) result.closed = new Map([...latest].filter(([,r])=>r.status==="done" && r.verified).map(([id,r])=>[id,r.at]));
  return result;
}
