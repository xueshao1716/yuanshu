// ===== skill-curator.mjs —— 技能整理员（2026-12-01，参考 Hermes curator）=====
//
// 零 token：只看「多久没用 + 多久前建的 + 锁没锁」，不调模型。
//   - 只整理工作区自己的技能根（技能/、skills/）；内置技能和插件商店装的不碰；
//   - 锁住的技能永远跳过；
//   - 只「建议」，用户在面板点了才归档；归档 = 挪进 <根>/.归档/<名>@<日期>，随时可恢复，绝不删除。
// 用量来源：dream 的 skill-match 记录（activate_skill 时在线记，2026-09-18 起）；
// 没记录的按 SKILL.md 修改时间兜底，所以刚装/刚改的技能不会被误判。
import fs from "node:fs";
import path from "node:path";
import { listSkillsWithLocks } from "./skill-lock.mjs";
import { loadEpisodes } from "../dream.mjs";

export const STALE_DAYS = 60;
export const ARCHIVE_DIR = ".归档";
const CURATED_ROOTS = new Set(["技能", "skills"]);
const DAY = 86400e3;

/** 每个技能最后一次被加载的时间（ms）。 */
export function skillLastUsedMap(wsRoot, { episodes } = {}) {
  const map = new Map();
  const list = episodes || loadEpisodes(wsRoot, { kind: "skill-match" });
  for (const e of list) {
    const at = Date.parse(e?.at || "");
    if (!Number.isFinite(at)) continue;
    const names = new Set([e.choice, ...(Array.isArray(e.choices) ? e.choices : [])].filter(Boolean));
    for (const n of names) if (!(map.get(n) >= at)) map.set(n, at);
  }
  return map;
}

function mtimeMs(file) {
  try { return fs.statSync(file).mtimeMs } catch { return 0 }
}

/** 建议归档的技能清单（不动任何文件）。 */
export function findStaleSkills(wsRoot, { now = Date.now(), staleDays = STALE_DAYS, episodes } = {}) {
  const used = skillLastUsedMap(wsRoot, { episodes });
  const cutoff = now - staleDays * DAY;
  const out = [];
  for (const s of listSkillsWithLocks(wsRoot)) {
    if (!CURATED_ROOTS.has(s.root) || s.locked) continue;
    const lastUsedAt = used.get(s.name) || 0;
    const touchedAt = mtimeMs(path.join(s.dir, "SKILL.md"));
    if (Math.max(lastUsedAt, touchedAt) > cutoff) continue;
    out.push({
      name: s.name,
      root: s.root,
      lastUsedAt: lastUsedAt ? new Date(lastUsedAt).toISOString() : null,
      modifiedAt: touchedAt ? new Date(touchedAt).toISOString() : null,
      idleDays: Math.floor((now - Math.max(lastUsedAt, touchedAt)) / DAY),
    });
  }
  return out.sort((a, b) => b.idleDays - a.idleDays);
}

const safeName = (n) => {
  const s = String(n || "").trim();
  return s && !/[\\/]|\.\./.test(s) ? s : "";
};

/** 归档一个技能（用户在面板确认后调）。锁住的、内置/插件的一律拒绝。 */
export function archiveSkill(wsRoot, name, { root = "", now = Date.now() } = {}) {
  const n = safeName(name);
  if (!n) return { ok: false, error: "技能名不合法" };
  const s = listSkillsWithLocks(wsRoot).find((x) => x.name === n && CURATED_ROOTS.has(x.root) && (!root || x.root === root));
  if (!s) return { ok: false, error: `找不到可整理的技能 ${n}（内置/插件技能不归档）` };
  if (s.locked) return { ok: false, error: `技能「${n}」已锁定，不归档` };
  const date = new Date(now).toISOString().slice(0, 10);
  const archRoot = path.join(path.dirname(s.dir), ARCHIVE_DIR);
  let dest = path.join(archRoot, `${n}@${date}`);
  for (let i = 2; fs.existsSync(dest); i++) dest = path.join(archRoot, `${n}@${date}-${i}`);
  try {
    fs.mkdirSync(archRoot, { recursive: true });
    fs.renameSync(s.dir, dest);
    return { ok: true, name: n, root: s.root, archivedAs: path.basename(dest) };
  } catch (e) {
    return { ok: false, error: String(e?.message || e).slice(0, 160) };
  }
}

/** 已归档的技能（跨所有可整理根）。 */
export function listArchivedSkills(wsRoot) {
  const out = [];
  for (const rel of CURATED_ROOTS) {
    const archRoot = path.join(String(wsRoot || ""), rel, ARCHIVE_DIR);
    let ents = [];
    try { ents = fs.readdirSync(archRoot, { withFileTypes: true }) } catch { continue }
    for (const d of ents) {
      if (!d.isDirectory() || !fs.existsSync(path.join(archRoot, d.name, "SKILL.md"))) continue;
      const m = d.name.match(/^(.+)@(\d{4}-\d{2}-\d{2})(?:-\d+)?$/);
      out.push({ id: d.name, name: m ? m[1] : d.name, root: rel, archivedOn: m ? m[2] : null });
    }
  }
  return out.sort((a, b) => String(b.archivedOn).localeCompare(String(a.archivedOn)));
}

/** 恢复：挪回原根；同名技能已存在就拒绝（不覆盖）。 */
export function restoreSkill(wsRoot, id, { root = "" } = {}) {
  const key = safeName(id);
  if (!key) return { ok: false, error: "归档名不合法" };
  const hit = listArchivedSkills(wsRoot).find((a) => a.id === key && (!root || a.root === root));
  if (!hit) return { ok: false, error: `找不到归档 ${key}` };
  const base = path.join(String(wsRoot), hit.root);
  const dest = path.join(base, hit.name);
  if (fs.existsSync(dest)) return { ok: false, error: `已有同名技能「${hit.name}」，先改名或删掉再恢复` };
  try {
    fs.renameSync(path.join(base, ARCHIVE_DIR, key), dest);
    return { ok: true, name: hit.name, root: hit.root };
  } catch (e) {
    return { ok: false, error: String(e?.message || e).slice(0, 160) };
  }
}
