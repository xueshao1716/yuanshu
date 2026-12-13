import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { createTimeEngine } from "../../engine/time-engine.mjs";
import { composeTimeTaskMessages } from "../../engine/time-task-run.mjs";
import { duePromises, reapPromises, runDuePromises } from "../../engine/promise-runner.mjs";
import { promisePaths, loadPromises, closePromise } from "../../engine/promises.mjs";
import { MEMORY_FILES, memoryRepoDir, commitMemory, rollbackMemory } from "../../engine/memory/versioning.mjs";

function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ys-schedule-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

for (const type of ["daily", "weekly"]) {
  test(type + ": manual runs neither consume nor reset the scheduled slot", async t => {
    const file = path.join(temp(t), "tasks.json");
    const calls = [];
    const runner = task => calls.push(task.trigger);
    const te = createTimeEngine(runner, { file });
    const { id } = te.register({ type, at: "00:00", day: new Date().getDay() || 7, prompt: "test" });
    te.find(id).created = "2020-01-01";
    await te.runNow(id);
    await te.check();
    await te.runNow(id);
    await te.check();
    const next = createTimeEngine(runner, { file });
    next.start(); next.stop();
    await next.check();
    assert.deepEqual(calls, ["manual", "schedule", "manual"]);
    assert.deepEqual(next.find(id).history.map(h => h.trigger), calls);
    assert.equal(next.find(id).scheduledRun.status, "ok");
  });
}

test("interrupted slot stays visible without dispatching a second notification", async t => {
  const file = path.join(temp(t), "tasks.json");
  let sends = 0;
  const te = createTimeEngine(() => {}, { file });
  const { id } = te.register({ at: "00:00", prompt: "daily", notify: true });
  const task = te.find(id);
  task.created = "2020-01-01";
  task.scheduledRun = { startedAt: new Date().toISOString(), status: "started", queueId: "old" };
  fs.writeFileSync(file, JSON.stringify({ tasks: [task] }));
  const next = createTimeEngine(() => { sends++; }, { file });
  next.start(); next.stop();
  await next.check();
  assert.equal(sends, 0);
  assert.equal(next.find(id).scheduledRun.status, "interrupted");
  assert.equal(next.find(id).history[0].status, "interrupted");
});

test("expired once remains available for review without replay", async t => {
  const file = path.join(temp(t), "tasks.json");
  const te = createTimeEngine(null, { file });
  const { id } = te.register({ type: "once", date: "2020-10-01", prompt: "test" });
  await te.check(); await te.check();
  assert.equal(te.find(id).state, "archived");
  assert.equal(te.find(id).history[0].status, "missed");
});

test("only reflection consumes private session material and asks for actions", t => {
  const ctx = { wsRoot: temp(t) };
  for (const label of ["早报", "晚报", "普通任务"]) {
    const msg = composeTimeTaskMessages({ label, prompt: "整理周报" }, ctx)[0].content;
    assert.match(msg, /整理周报/);
    assert.doesNotMatch(msg, /昨日会话|"actions"/);
    if (label !== "普通任务") assert.match(msg, /只输出正文/);
  }
  assert.match(composeTimeTaskMessages({ label: "自我反思" }, ctx)[0].content, /"actions"/);
});

function seed(root, rows) {
  const { file, dir } = promisePaths(root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(rows.map((r,i) => ({
    id: String(i), text: "test", status: "pending", due: new Date(Date.now()-5000).toISOString(), ...r,
  }))));
}
test("human decisions are never dispatched or expired automatically", t => {
  const wsRoot = temp(t);
  seed(wsRoot, [{kind:"ask"}, {kind:"ask", due:"2000-01-01"}]);
  assert.equal(duePromises({ wsRoot }).length, 0);
  assert.equal(reapPromises({ wsRoot }).reaped, 0);
});
test("reap failed attempts once, respecting manual closure", t => {
  const wsRoot = temp(t);
  const failed = { firedAt: new Date().toISOString(), firedPhase: "failed", firedError: "timeout" };
  seed(wsRoot, [failed, { ...failed, status:"kept" }]);
  assert.equal(reapPromises({ wsRoot }).reaped, 1);
  assert.equal(reapPromises({ wsRoot }).reaped, 0);
  assert.deepEqual(loadPromises(wsRoot).map(p => p.status), ["missed", "kept"]);
  assert.equal(loadPromises(wsRoot)[0].firedError, "timeout");
});
test("overlapping sweeps cannot run a second promise in the same workspace", async t => {
  const wsRoot = temp(t);
  seed(wsRoot, [{}, {}]);
  let calls = 0;
  const opts = { wsRoot, limit:1, run: async () => { calls++; return "ok"; }, send: async () => {} };
  await Promise.all([runDuePromises(opts), runDuePromises(opts)]);
  assert.equal(calls, 1);
  await runDuePromises(opts);
  assert.equal(calls, 2);
});

test("manual closure during a run wins over a late result", async t => {
  const wsRoot = temp(t);
  seed(wsRoot, [{}]);
  let sent = 0;
  await runDuePromises({ wsRoot, run: async () => {
    closePromise(wsRoot, "0", { status: "dropped", evidence: "cancelled" });
    return "late";
  }, send: async () => { sent++; } });
  assert.equal(loadPromises(wsRoot)[0].status, "dropped");
  assert.equal(sent, 0);
});

test("persist delivery evidence independently of task success", async t => {
  const file = path.join(temp(t), "tasks.json");
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const te = createTimeEngine(() => "done", { file, onTaskFinished: () => gate });
  const { id } = te.register({ at: "00:00", prompt: "x", notify:true });
  te.find(id).created = "2020-01-01";
  await te.check();
  const saved = () => JSON.parse(fs.readFileSync(file,"utf8")).tasks[0].history[0];
  assert.equal(saved().delivery?.status, "unconfirmed");
  release({ wechat:"failed: unavailable", pushplus:"skipped", id:"local" });
  await new Promise(r => setImmediate(r));
  assert.equal(saved().status, "ok");
  assert.equal(saved().delivery.status, "failed");
  assert.equal(saved().delivery.wechat, "failed");
});

test("task history renders trigger and delivery independently", () => {
  const view = fs.readFileSync(new URL("../../frontend/src/pages/Tasks.tsx", import.meta.url), "utf8").split("\n");
  for (const [field, label] of [["h.trigger", "手动"], ["h.delivery", "通知"], ["missed:", "错过"], ["interrupted:", "中断"]]) {
    assert.ok(view.some(line => line.includes(field) && line.includes(label)), "missing UI state: " + field);
  }
});

test("nested memory snapshots track only declared files and can restore them", t => {
  const wsRoot = temp(t);
  for (const f of [...MEMORY_FILES, "记忆/运行时/private.txt", "other.txt"]) {
    fs.mkdirSync(path.dirname(path.join(wsRoot,f)), {recursive:true});
    fs.writeFileSync(path.join(wsRoot,f), "first");
  }
  const first = commitMemory({ wsRoot });
  assert.ok(first.committed, first.reason);
  const tracked = execFileSync("git", ["--git-dir",memoryRepoDir(wsRoot),"ls-files","-z"], { cwd:wsRoot, encoding:"utf8" });
  assert.deepEqual(tracked.split("\0").filter(Boolean).sort(), [...MEMORY_FILES].sort());
  const nested = path.join(wsRoot, MEMORY_FILES[1]);
  fs.writeFileSync(nested, "second");
  assert.ok(commitMemory({ wsRoot }).committed);
  assert.ok(rollbackMemory({ wsRoot, commit:first.commit }).ok);
  assert.equal(fs.readFileSync(nested,"utf8"), "first");
});
