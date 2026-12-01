// 技能锁：锁住后 write/edit/终端/安装都改不了，只能用户解锁（2026-12-01）
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  lockedSkillDirOf, isLockedSkillPath, listSkillsWithLocks, setSkillLock, commandTouchesLockedSkill, LOCK_FILE,
} from "../../engine/learning/skill-lock.mjs";
import { isProtectedPath } from "../../engine/tools/security.mjs";
import { installSkill } from "../../engine/learning/skill-author.mjs";

function makeWs() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "sklock-"));
  const dir = path.join(ws, "技能", "web-to-weekly");
  fs.mkdirSync(path.join(dir, "refs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "SKILL.md"), "# web-to-weekly\n", "utf8");
  return { ws, dir };
}

const goodSkill = [
  "# web-to-weekly", "", "## 何时用", "用户给网页链接要整理成周报时用，适用于单个或多个链接的情况。", "",
  "## 怎么做", "1. 抓取网页正文并去掉导航和广告。", "2. 按项目、成果、风险三段归类整理。", "3. 输出 markdown 文件到生成物目录，并把路径告诉用户。", "",
  "## 边界", "网页需要登录或抓取失败时，直接告诉用户换一个链接或贴正文，不要编造内容。内容过长时先分段摘要再合并，最后统一检查一遍格式和错别字再交付。",
].join("\n");

test("没锁时不受保护；锁上后目录内所有路径都受保护", () => {
  const { ws, dir } = makeWs();
  assert.equal(isLockedSkillPath(path.join(dir, "SKILL.md")), false);
  assert.equal(setSkillLock(ws, "web-to-weekly", true).ok, true);
  assert.ok(fs.existsSync(path.join(dir, LOCK_FILE)));
  for (const p of [dir, path.join(dir, "SKILL.md"), path.join(dir, LOCK_FILE), path.join(dir, "refs", "new.md")]) {
    assert.equal(lockedSkillDirOf(p), dir, p);
    assert.equal(isProtectedPath(p), true, `isProtectedPath 应认锁：${p}`);
  }
  assert.equal(isLockedSkillPath(path.join(ws, "技能", "other", "SKILL.md")), false);
});

test("列表带锁状态；解锁后恢复可写", () => {
  const { ws, dir } = makeWs();
  setSkillLock(ws, "web-to-weekly", true);
  const s = listSkillsWithLocks(ws).find((x) => x.name === "web-to-weekly" && x.root === "技能");
  assert.equal(s.locked, true);
  assert.equal(setSkillLock(ws, "web-to-weekly", false).ok, true);
  assert.equal(isProtectedPath(path.join(dir, "SKILL.md")), false);
  assert.equal(setSkillLock(ws, "../etc", true).ok, false, "名字不能带路径");
});

test("终端命令：写锁住的技能拒绝，只读放行", () => {
  const { ws } = makeWs();
  setSkillLock(ws, "web-to-weekly", true);
  assert.equal(commandTouchesLockedSkill("echo x > 技能/web-to-weekly/SKILL.md", ws), "web-to-weekly");
  assert.equal(commandTouchesLockedSkill("sed -i 's/a/b/' 技能\\web-to-weekly\\SKILL.md", ws), "web-to-weekly");
  assert.equal(commandTouchesLockedSkill("Remove-Item 技能/web-to-weekly/.locked", ws), "web-to-weekly");
  assert.equal(commandTouchesLockedSkill("cat 技能/web-to-weekly/SKILL.md", ws), "", "只读不拦");
  assert.equal(commandTouchesLockedSkill("echo x > 技能/other/SKILL.md", ws), "", "别的技能不拦");
});

test("installSkill 不覆盖锁住的技能", () => {
  const { ws } = makeWs();
  setSkillLock(ws, "web-to-weekly", true);
  const r = installSkill(ws, { name: "web-to-weekly", content: goodSkill });
  assert.equal(r.ok, false);
  assert.match(r.errors.join(""), /已锁定/);
  setSkillLock(ws, "web-to-weekly", false);
  assert.equal(installSkill(ws, { name: "web-to-weekly", content: goodSkill }).ok, true);
});

test("工具层接入（静态检查）", () => {
  const src = fs.readFileSync(new URL("../../engine/tools/unified-tools.mjs", import.meta.url), "utf8");
  assert.equal((src.match(/commandTouchesLockedSkill\(cmd, getCwd\(\)\)/g) || []).length, 2, "bash 和 pwsh 都要拦");
  assert.equal((src.match(/\[技能锁\]：技能/g) || []).length, 2, "write 和 edit 都要给专门提示");
});
