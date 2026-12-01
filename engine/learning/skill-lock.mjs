// ===== skill-lock.mjs —— 技能锁（2026-12-01，参考 Hermes `curator lock`）=====
//
// 锁 = 技能目录里一个 `.locked` 标记文件。锁住后：
//   - write/edit 工具：isProtectedPath 认它（security.mjs 调这里），整个技能目录只读；
//   - bash/pwsh：命令里带着锁住的技能目录、又像是写操作 → 拒绝；
//   - installSkill（造技能/技能候选安装）：同名技能锁住就不覆盖。
// 解锁只走 HTTP 接口（用户在面板点），模型改不了 `.locked`（它本身也在锁住的目录里）。
// 只依赖 fs/path，security.mjs 能放心引用，不会循环依赖。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const LOCK_FILE = ".locked";
export const REPO_SKILLS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "skills");
const WS_SKILL_DIRS = ["技能", "skills", "插件"];

const isSkillDir = (dir) => {
  try { return fs.existsSync(path.join(dir, "SKILL.md")) } catch { return false }
};
const isLockedDir = (dir) => {
  try { return fs.existsSync(path.join(dir, LOCK_FILE)) && isSkillDir(dir) } catch { return false }
};

/** 路径落在某个锁住的技能目录里（含目录本身、SKILL.md、.locked、子文件）→ 返回该技能目录，否则 ""。 */
export function lockedSkillDirOf(p) {
  if (!p) return "";
  let dir = path.resolve(String(p));
  try { if (!fs.statSync(dir).isDirectory()) dir = path.dirname(dir) } catch { dir = path.dirname(dir) }
  for (let i = 0; i < 6; i++) {
    if (isLockedDir(dir)) return dir;
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return "";
}

export function isLockedSkillPath(p) {
  return !!lockedSkillDirOf(p);
}

export function skillRootsFor(wsRoot) {
  const roots = [];
  if (wsRoot) for (const rel of WS_SKILL_DIRS) roots.push(path.join(String(wsRoot), rel));
  roots.push(REPO_SKILLS_DIR);
  return roots.filter((r) => { try { return fs.statSync(r).isDirectory() } catch { return false } });
}

/** 列出所有技能（工作区在前，内置兜底），带锁状态。 */
export function listSkillsWithLocks(wsRoot) {
  const out = [];
  for (const root of skillRootsFor(wsRoot)) {
    let ents = [];
    try { ents = fs.readdirSync(root, { withFileTypes: true }) } catch { continue }
    for (const d of ents) {
      if (!d.isDirectory()) continue;
      const dir = path.join(root, d.name);
      if (!isSkillDir(dir)) continue;
      let meta = {};
      try { meta = JSON.parse(fs.readFileSync(path.join(dir, LOCK_FILE), "utf8")) } catch {}
      out.push({
        name: d.name,
        root: root === REPO_SKILLS_DIR ? "内置" : path.basename(root),
        dir,
        locked: isLockedDir(dir),
        lockedAt: meta.at || null,
      });
    }
  }
  return out;
}

export function findSkillDir(wsRoot, name, root = "") {
  const n = String(name || "").trim();
  if (!n || /[\\/]|\.\./.test(n)) return "";
  const hit = listSkillsWithLocks(wsRoot).find((s) => s.name === n && (!root || s.root === root));
  return hit ? hit.dir : "";
}

export function setSkillLock(wsRoot, name, locked, { root = "", at = new Date().toISOString() } = {}) {
  const dir = findSkillDir(wsRoot, name, root);
  if (!dir) return { ok: false, error: `找不到技能 ${name}` };
  const file = path.join(dir, LOCK_FILE);
  try {
    if (locked) fs.writeFileSync(file, JSON.stringify({ at, by: "user" }, null, 2), "utf8");
    else fs.rmSync(file, { force: true });
    return { ok: true, name, dir, locked: !!locked };
  } catch (e) {
    return { ok: false, error: String(e?.message || e).slice(0, 160) };
  }
}

// 像写操作的命令片段：重定向、原地改、移动/复制/删除、PowerShell 写文件、git 还原
const WRITE_CMD_RE = /(>>?|\bsed\s+-i|\btee\b|\bmv\b|\bcp\b|\brm\b|\bunlink\b|\btouch\b|\bln\b|Set-Content|Add-Content|Out-File|Remove-Item|Move-Item|Copy-Item|Rename-Item|New-Item|\bgit\s+(checkout|restore|rm|mv)\b|writeFile|open\([^)]*['"][wa])/i;

/** 终端命令碰到锁住的技能且像写操作 → 返回技能名，否则 ""。 */
export function commandTouchesLockedSkill(cmd, wsRoot) {
  const text = String(cmd || "");
  if (!text || !WRITE_CMD_RE.test(text)) return "";
  const norm = text.replace(/\\\\?/g, "/");
  for (const s of listSkillsWithLocks(wsRoot)) {
    if (!s.locked) continue;
    const tail = `${path.basename(path.dirname(s.dir))}/${s.name}`;
    if (norm.includes(tail) || norm.includes(s.dir.replace(/\\/g, "/"))) return s.name;
  }
  return "";
}
