// 技能候选：成功一次 → 记候选（零 token），起草/安装要用户点（2026-12-01）
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  judgeSkillCandidate, recordSkillCandidate, listSkillCandidates, updateSkillCandidate,
  buildDraftMessages, parseDraft, DAILY_LIMIT,
} from "../../engine/learning/skill-candidates.mjs";

const ws = () => fs.mkdtempSync(path.join(os.tmpdir(), "skcand-"));
const ev = (name, ok = true, args = {}) => ({ type: "tool", name, ok, args });
const goodRun = () => [ev("read"), ev("bash", true, { command: "npm test" }), ev("edit"), ev("bash")];
const userText = "把这个网页整理成周报发给我";

test("多步成功、有实际动作 → 值得固化", () => {
  const r = judgeSkillCandidate({ userText, toolEvents: goodRun() });
  assert.equal(r.ok, true);
  assert.match(r.signature, /read>bash>edit>bash/);
});

test("不值得固化的几种情况", () => {
  assert.equal(judgeSkillCandidate({ userText, toolEvents: goodRun(), verdictKind: "negative" }).ok, false);
  assert.equal(judgeSkillCandidate({ userText, toolEvents: goodRun().slice(0, 3) }).ok, false, "步数不够");
  assert.equal(judgeSkillCandidate({ userText: "好", toolEvents: goodRun() }).ok, false, "原话太短");
  assert.equal(judgeSkillCandidate({ userText, toolEvents: [...goodRun(), ev("bash", false)] }).ok, false, "最后一步失败");
  assert.equal(judgeSkillCandidate({ userText, toolEvents: [ev("read"), ev("grep"), ev("ls"), ev("read")] }).ok, false, "只查不做");
  const messy = [ev("bash", false), ev("bash", false), ev("bash", false), ...goodRun()];
  assert.equal(judgeSkillCandidate({ userText, toolEvents: messy }).ok, false, "失败太多");
});

test("记录、去重、每日上限", () => {
  const root = ws();
  const now = new Date("2026-12-01T10:00:00Z");
  const a = recordSkillCandidate(root, { userText, toolEvents: goodRun(), reply: "好了", now });
  assert.equal(a.recorded, true);
  assert.equal(a.candidate.status, "pending");
  assert.equal(a.candidate.steps.length, 4);
  const dup = recordSkillCandidate(root, { userText, toolEvents: goodRun(), now: new Date(now.getTime() + 1000) });
  assert.equal(dup.recorded, false, "同类不重复提");
  for (let i = 1; i < DAILY_LIMIT; i++) {
    const r = recordSkillCandidate(root, { userText: `第${i}件不同的事情要做`, toolEvents: goodRun(), now: new Date(now.getTime() + i * 1000) });
    assert.equal(r.recorded, true);
  }
  const over = recordSkillCandidate(root, { userText: "再来一件完全不同的事", toolEvents: goodRun(), now: new Date(now.getTime() + 9000) });
  assert.equal(over.recorded, false, "超出每日上限");
  assert.equal(listSkillCandidates(root).length, DAILY_LIMIT);
});

test("更新状态、起草消息、解析草稿", () => {
  const root = ws();
  const { candidate } = recordSkillCandidate(root, { userText, toolEvents: goodRun(), reply: "周报已生成" });
  updateSkillCandidate(root, candidate.id, { status: "dismissed" });
  assert.equal(listSkillCandidates(root, { status: "dismissed" }).length, 1);
  const msgs = buildDraftMessages(candidate);
  assert.match(msgs[1].content, /何时用/);
  assert.match(msgs[1].content, /npm test/);
  const d = parseDraft("```markdown\n# 网页 转周报\n## 何时用\nx\n```");
  assert.equal(d.name, "网页-转周报");
  assert.ok(d.content.startsWith("# 网页"));
});

test("收轮接入：关系判定之后记候选（静态检查）", () => {
  const src = fs.readFileSync(new URL("../../engine/unified-chat.mjs", import.meta.url), "utf8");
  assert.match(src, /recordSkillCandidate\(_cwd, \{ userText: message, toolEvents: antiPatternEvents/);
});
