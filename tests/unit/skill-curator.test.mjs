// 技能整理员：久没用的建议归档，锁住/内置不碰，归档可恢复、从不删除（2026-12-01）
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findStaleSkills, archiveSkill, listArchivedSkills, restoreSkill, skillLastUsedMap, ARCHIVE_DIR } from "../../engine/learning/skill-curator.mjs";
import { setSkillLock } from "../../engine/learning/skill-lock.mjs";

const DAY = 86400e3;
const NOW = Date.parse("2026-12-01T00:00:00Z");
function makeWs(names) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "skcur-"));
  for (const n of names) {
    const dir = path.join(ws, "技能", n);
    fs.mkdirSync(dir, { recursive: true });
    const f = path.join(dir, "SKILL.md");
    fs.writeFileSync(f, `# ${n}\n`, "utf8");
    const old = new Date(NOW - 100 * DAY);
    fs.utimesSync(f, old, old);
  }
  return ws;
}
const ep = (name, daysAgo) => ({ kind: "skill-match", input: "x", choice: name, at: new Date(NOW - daysAgo * DAY).toISOString() });

test("用量取最近一次；最近用过/刚改过/锁住/内置都不建议", () => {
  const ws = makeWs(["old", "used", "locked", "fresh"]);
  const episodes = [ep("used", 90), ep("used", 5), ep("old", 80)];
  assert.equal(skillLastUsedMap(ws, { episodes }).get("used"), NOW - 5 * DAY);
  setSkillLock(ws, "locked", true);
  fs.writeFileSync(path.join(ws, "技能", "fresh", "SKILL.md"), "# fresh\n");
  const stale = findStaleSkills(ws, { now: NOW, episodes });
  assert.deepEqual(stale.map((s) => s.name), ["old"]);
  assert.equal(stale[0].idleDays, 80);
  assert.ok(stale.every((s) => s.root !== "内置"));
});

test("归档 → 列出 → 恢复；锁住的拒绝；同名存在不覆盖", () => {
  const ws = makeWs(["old", "locked"]);
  setSkillLock(ws, "locked", true);
  assert.equal(archiveSkill(ws, "locked").ok, false);
  assert.equal(archiveSkill(ws, "../x").ok, false);
  const a = archiveSkill(ws, "old", { now: NOW });
  assert.equal(a.ok, true);
  assert.ok(fs.existsSync(path.join(ws, "技能", ARCHIVE_DIR, "old@2026-12-01", "SKILL.md")), "挪走不删");
  assert.ok(!fs.existsSync(path.join(ws, "技能", "old")));
  const arch = listArchivedSkills(ws);
  assert.deepEqual(arch.map((x) => [x.name, x.archivedOn]), [["old", "2026-12-01"]]);
  fs.mkdirSync(path.join(ws, "技能", "old"));
  assert.equal(restoreSkill(ws, arch[0].id).ok, false, "同名已存在");
  fs.rmdirSync(path.join(ws, "技能", "old"));
  assert.equal(restoreSkill(ws, arch[0].id).ok, true);
  assert.ok(fs.existsSync(path.join(ws, "技能", "old", "SKILL.md")));
  assert.equal(listArchivedSkills(ws).length, 0);
});
