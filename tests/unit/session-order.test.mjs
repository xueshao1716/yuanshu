import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  compareSessionTimes,
  initSessionFiles,
  getSessionList,
  invalidateSessionCache,
} from "../../engine/session/files.mjs";
import { ensureSessionSequence, handleDbList, initSessionDb } from "../../engine/session/db.mjs";

function sessionFile(dir, id, created, events = []) {
  const file = path.join(dir, `${id}.jsonl`);
  const lines = [
    { type: "session", id, timestamp: created, cwd: dir },
    { type: "session_info", name: id },
    ...events.map(timestamp => ({ type: "message", timestamp, message: { role: "user", content: timestamp } })),
  ];
  fs.writeFileSync(file, lines.map(line => JSON.stringify(line)).join("\n") + "\n");
  return file;
}

function captureJson() {
  let body = "";
  return {
    res: {
      writeHead() {},
      end(value) { body = String(value || ""); },
    },
    read() { return JSON.parse(body); },
  };
}

test("冷启动读取单个会话不在主线程解析无关文件，文件名不匹配时仍能自愈", async t => {
  const api = await import("../../engine/session/files.mjs");
  const lookup = api.findSessionAsync || api.findSession;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "yuanshu-cold-"));
  t.after(() => { invalidateSessionCache(); fs.rmSync(root, { recursive: true, force: true }); });
  const dir = path.join(root, "sessions");
  fs.mkdirSync(dir);
  initSessionFiles({ sessionsDir: dir });
  const other = sessionFile(dir, "other", 100);
  const target = sessionFile(dir, "target", 200);
  const read = t.mock.method(fs, "readFileSync");
  assert.equal((await lookup("target")).file, target);
  assert.ok(!read.mock.calls.some(c => c.arguments[0] === other));
  await api.getSessionListAsync();
  const older = path.join(dir, "legacy.jsonl");
  fs.renameSync(sessionFile(dir, "late", 300), older);
  assert.equal((await lookup("late")).file, older);
  assert.equal(await lookup("missing"), null);
});

test("冷启动会话列表让出主线程、共享扫描且失效后不回填旧结果", async t => {
  const api = await import("../../engine/session/files.mjs");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "yuanshu-list-"));
  t.after(() => { invalidateSessionCache(); fs.rmSync(root, { recursive: true, force: true }); });
  const dir = path.join(root, "sessions");
  fs.mkdirSync(dir);
  initSessionFiles({ sessionsDir: dir, workspaceCwd: dir });
  invalidateSessionCache();
  sessionFile(dir, "one", 100, [200]);
  let yielded = false;
  setImmediate(() => { yielded = true; });
  const first = (api.getSessionListAsync || getSessionList)();
  const second = (api.getSessionListAsync || getSessionList)();
  const result = await first;
  assert.ok(yielded);
  assert.equal(result, await second);
  assert.equal(result, getSessionList());
  assert.equal(result[0].messageCount, 1);
  invalidateSessionCache();
  const pending = api.getSessionListAsync();
  sessionFile(dir, "two", 300);
  invalidateSessionCache();
  await pending;
  assert.deepEqual((await api.getSessionListAsync()).map(r => r.id), ["two", "one"]);
});

test("会话列表使用可比较的时间排序，不能按 ISO 字符串字典序误排", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "pi-session-order-"));
  try {
    const sessions = path.join(root, "sessions");
    const workspace = path.join(root, "workspace");
    fs.mkdirSync(sessions);
    fs.mkdirSync(workspace);
    sessionFile(sessions, "older", "2026-09-02T23:59:00.000Z", ["2026-09-10T10:00:00+02:00"]);
    sessionFile(sessions, "newer", "2026-09-10T08:00:00.000Z", ["2026-09-10T09:00:00Z"]);
    initSessionFiles({ sessionsDir: sessions, workspaceCwd: workspace });
    invalidateSessionCache();
    assert.deepEqual(getSessionList().map(s => s.id), ["newer", "older"]);
    assert.ok(compareSessionTimes({ updatedAt: "2026-09-10T10:00:00+02:00" }, { updatedAt: "2026-09-10T09:00:00.000Z" }) > 0);
  } finally {
    invalidateSessionCache();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("会话数据库首次读取自动分配持久编号，不需要手动重建索引", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "pi-session-seq-"));
  try {
    const sessions = path.join(root, "sessions");
    const workspace = path.join(root, "workspace");
    const agentDir = path.join(root, "agent");
    fs.mkdirSync(sessions);
    fs.mkdirSync(workspace);
    fs.mkdirSync(agentDir);
    sessionFile(sessions, "old", "2026-09-01T00:00:00.000Z", ["2026-09-01T00:01:00.000Z"]);
    sessionFile(sessions, "new", "2026-09-02T00:00:00.000Z", ["2026-09-02T00:01:00.000Z"]);
    initSessionFiles({ sessionsDir: sessions, workspaceCwd: workspace });
    invalidateSessionCache();
    initSessionDb({ agentDir, cwd: workspace });

    const first = captureJson();
    handleDbList(first.res);
    const listed = first.read().sessions;
    assert.deepEqual(listed.map(s => s.id), ["new", "old"]);
    assert.deepEqual(Object.fromEntries(listed.map(s => [s.id, s.seq])), { old: 1, new: 2 });
    assert.ok(fs.existsSync(path.join(agentDir, "session-db.json")));
    assert.equal(ensureSessionSequence("created-after-open"), 3);

    const second = captureJson();
    handleDbList(second.res);
    assert.deepEqual(Object.fromEntries(second.read().sessions.map(s => [s.id, s.seq])), { old: 1, new: 2 });
    const persisted = JSON.parse(fs.readFileSync(path.join(agentDir, "session-db.json"), "utf8"));
    assert.equal(persisted.seqMap["created-after-open"], 3);
  } finally {
    invalidateSessionCache();
    fs.rmSync(root, { recursive: true, force: true });
  }
});
