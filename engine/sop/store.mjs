// engine/sop/store.mjs —— 流程定义的持久化（2026-12-13）
//
// 为什么需要：流程已经是数据（engine/sop/*），但只有代码能改。要让用户自己编排，
// 得先把"存在哪、怎么读、怎么校验后保存"定下来。
//
// 存储：`<wsRoot>/记忆/流程/<sopId>.json`（与 记忆/运行时 分开：那是运行时台账，这是用户资产）。
// 写：原子写（temp + rename）+ 保存前强校验（validateSop 不过就拒，不落半成品）。
// 读：单文件、上限 2MB，损坏时返回 errors 而不是抛错（一张坏文件不该让列表整页打不开）。

import fs from "node:fs";
import path from "node:path";
import { normalizeSop, validateSop, describeSop } from "./model.mjs";
import { walkDefaults, renderPath } from "./graph.mjs";

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const SOP_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;

export function sopDir(wsRoot) {
  return path.join(wsRoot || ".", "记忆", "流程");
}
export function sopPath(wsRoot, sopId) {
  const id = String(sopId || "").trim();
  if (!SOP_ID_RE.test(id)) return "";
  return path.join(sopDir(wsRoot), `${id}.json`);
}

function atomicWrite(file, data) {
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  fs.renameSync(tmp, file);
}

/** 列出全部流程（只读摘要，不返回整图，避免列表就把上下文撑爆）。 */
export function listSops({ wsRoot } = {}) {
  const dir = sopDir(wsRoot);
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return { ok: true, items: [] }; }
  const items = [];
  for (const e of entries) {
    if (!e.isFile() || !e.name.endsWith(".json")) continue;
    const id = e.name.slice(0, -5);
    if (!SOP_ID_RE.test(id)) continue;
    const file = path.join(dir, e.name);
    try {
      const st = fs.statSync(file);
      if (st.size > MAX_FILE_BYTES) { items.push({ sopId: id, error: "文件过大，未加载" }); continue; }
      const raw = JSON.parse(fs.readFileSync(file, "utf8"));
      const v = validateSop(raw);
      const d = describeSop(v.sop);
      items.push({ ...d, valid: v.ok, errors: v.errors.length, warnings: v.warnings.length, updatedAt: st.mtime.toISOString() });
    } catch (err) {
      items.push({ sopId: id, error: String(err?.message || err).slice(0, 120) });
    }
  }
  items.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  return { ok: true, items };
}

/** 读单个流程（整图 + 校验 + 默认路径预览）。 */
export function getSop({ wsRoot, sopId } = {}) {
  const file = sopPath(wsRoot, sopId);
  if (!file) return { ok: false, error: "sopId 不合法（只允许字母数字下划线短横线，≤64）" };
  let raw;
  try {
    const st = fs.statSync(file);
    if (st.size > MAX_FILE_BYTES) return { ok: false, error: "文件过大" };
    raw = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    return { ok: false, error: `读取失败：${String(e?.message || e).slice(0, 120)}` };
  }
  const v = validateSop(raw);
  return {
    ok: true,
    sop: v.sop,
    valid: v.ok,
    errors: v.errors,
    warnings: v.warnings,
    preview: { path: renderPath(v.sop), steps: walkDefaults(v.sop) },
  };
}

/** 校验（不落盘）：保存前先让用户看到问题。 */
export function validateOnly({ sop } = {}) {
  const v = validateSop(sop || {});
  return { ok: true, valid: v.ok, errors: v.errors, warnings: v.warnings, summary: describeSop(v.sop) };
}

/** 保存（校验不过就拒；覆盖前不自动备份，靠 git/备份策略）。 */
export function saveSop({ wsRoot, sop } = {}) {
  const v = validateSop(sop || {});
  const id = v.sop.sopId;
  const file = sopPath(wsRoot, id);
  if (!file) return { ok: false, error: "sopId 不合法" };
  if (!v.ok) return { ok: false, error: "校验未通过，未保存", errors: v.errors, warnings: v.warnings };
  try {
    atomicWrite(file, v.sop);
  } catch (e) {
    return { ok: false, error: `保存失败：${String(e?.message || e).slice(0, 160)}` };
  }
  return { ok: true, sopId: id, file, warnings: v.warnings, summary: describeSop(v.sop) };
}

/** 从仓库存量导出（天团流水线）写进用户流程目录，给"先看内置长什么样"用。 */
export function seedBuiltinSops({ wsRoot, sops = [] } = {}) {
  const out = [];
  for (const s of sops) {
    const r = saveSop({ wsRoot, sop: s });
    out.push({ sopId: s?.sopId || "", ok: r.ok, error: r.error || "" });
  }
  return { ok: true, results: out };
}

/** 删除（不存在算成功）。 */
export function deleteSop({ wsRoot, sopId } = {}) {
  const file = sopPath(wsRoot, sopId);
  if (!file) return { ok: false, error: "sopId 不合法" };
  try { fs.unlinkSync(file); return { ok: true }; }
  catch (e) { return e?.code === "ENOENT" ? { ok: true } : { ok: false, error: String(e?.message || e).slice(0, 120) }; }
}
