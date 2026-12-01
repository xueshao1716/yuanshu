// 统一前台优先：后台模型调用给前台让路，有上限不卡死，父会话不算（2026-12-01）
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { setForegroundProbe, isForegroundBusy, waitForegroundIdle } from "../../engine/foreground-gate.mjs";

test("没装探针 = 空闲；探针异常也当空闲", async () => {
  setForegroundProbe(null);
  assert.equal(isForegroundBusy(), false);
  assert.deepEqual(await waitForegroundIdle({ pollMs: 1 }), { waitedMs: 0, timedOut: false });
  setForegroundProbe(() => { throw new Error("x") });
  assert.equal(isForegroundBusy(), false);
});

test("前台忙就等，空闲后继续；父会话不算忙", async () => {
  let busyUntil = Date.now() + 30;
  setForegroundProbe((ex) => ex !== "parent" && Date.now() < busyUntil);
  assert.equal(isForegroundBusy("parent"), false);
  const r = await waitForegroundIdle({ pollMs: 5, maxWaitMs: 2000 });
  assert.equal(r.timedOut, false);
  assert.ok(r.waitedMs >= 20, String(r.waitedMs));
});

test("一直忙也只等到上限；取消立刻返回", async () => {
  setForegroundProbe(() => true);
  const r = await waitForegroundIdle({ pollMs: 5, maxWaitMs: 30 });
  assert.equal(r.timedOut, true);
  const ac = new AbortController();
  setTimeout(() => ac.abort(), 10);
  const t0 = Date.now();
  await waitForegroundIdle({ pollMs: 1000, maxWaitMs: 60000, signal: ac.signal });
  assert.ok(Date.now() - t0 < 500);
  setForegroundProbe(null);
});

test("接线（静态检查）：后台子代理让路，培养不接", () => {
  const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
  assert.match(read("../../engine/subagent-background.mjs"), /yieldForeground: true/);
  assert.match(read("../../engine/subagent.mjs"), /if \(yieldForeground\) \{\s*const w = await waitForegroundIdle/);
  const server = read("../../server.mjs");
  assert.match(server, /setForegroundProbe\(/);
  assert.match(server, /foregroundBusy: \(\) => voiceAdmission\.isActive\(\)/, "培养仍只给语音让路");
});
