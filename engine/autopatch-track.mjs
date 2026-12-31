// 自动补丁对账只读 Git，不执行合并。旧配置保留用于显示审阅门槛。
import fs from "node:fs";
import path from "node:path";
import { atomicWriteJson } from "./atomic-io.mjs";
import { readProposals } from "./capability-proposal.mjs";
import { inspectRepo, reconcileCards, readPatchState, STATE_FILE } from "./autopatch-reconcile.mjs";
export { readPatchState, STATE_FILE };
export const CONFIG_FILE = path.join("记忆", "运行时", "自动合并.json");
export const DEFAULT_MAX_AGE_DAYS = 7;
export const DEFAULT_MAX_FILES = 3;

const configFile = (ws) => path.join(String(ws || "."), CONFIG_FILE);

export function readConfig(wsRoot) {
  try {
    const raw = JSON.parse(fs.readFileSync(configFile(wsRoot), "utf8"));
    return {
      autoMerge: raw?.autoMerge === true,
      maxAgeDays: Number(raw?.maxAgeDays) > 0 ? Number(raw.maxAgeDays) : DEFAULT_MAX_AGE_DAYS,
      maxFiles: Number(raw?.maxFiles) > 0 ? Number(raw.maxFiles) : DEFAULT_MAX_FILES,
    };
  } catch {
    return { autoMerge: false, maxAgeDays: DEFAULT_MAX_AGE_DAYS, maxFiles: DEFAULT_MAX_FILES };
  }
}

export function isMerged(repoRoot, branch) {
  try {
    const repo = inspectRepo(repoRoot);
    const ref = repo.branches.get(branch);
    return !!ref && repo.contains(ref.head);
  } catch { return false }
}

export function ageDaysOf(repoRoot, branch, now = Date.now()) {
  try {
    const ref = inspectRepo(repoRoot).branches.get(branch);
    return ref ? Math.max(0, (now - ref.at) / 86400000) : null;
  } catch { return null }
}

export function describePatch(repoRoot, branch, { config, now = Date.now() } = {}) {
  const repo = inspectRepo(repoRoot);
  const cfg = config || { autoMerge: false, maxAgeDays: DEFAULT_MAX_AGE_DAYS, maxFiles: DEFAULT_MAX_FILES };
  return describeRef(repo, repo.branches.get(branch), cfg, now);
}

function describeRef(repo, { branch, head, at }, cfg, now) {
  const ageDays = Math.max(0, (now - at) / 86400000);
  if (repo.contains(head)) return { branch, head, state: "merged", ready: false, reasons: ["已合并"], files: 0, ageDays };
  const names = repo.names(head);
  const files = names.length;
  const reasons = [];
  if (files === 0) reasons.push("没有实际改动");
  if (files > cfg.maxFiles) reasons.push(`改动文件过多（${files} > ${cfg.maxFiles}）`);
  if (ageDays !== null && ageDays > cfg.maxAgeDays) reasons.push(`躺了 ${Math.round(ageDays)} 天（上限 ${cfg.maxAgeDays}）`);
  const protectedHit = names.filter((n) => /(^|\/)(\.token|auth\.json|\.env)$|(^|\/)记忆\//.test(n));
  if (protectedHit.length) reasons.push(`碰到保护文件（${protectedHit.slice(0, 2).join("、")}）`);

  const state = ageDays !== null && ageDays > cfg.maxAgeDays ? "stale" : "awaiting_review";
  return {
    branch, head, state, ready: reasons.length === 0 && cfg.autoMerge,
    reasons, files, ageDays, names: names.slice(0, 8),
  };
}

function summary(state) {
  const patches = Object.entries(state.branches).map(([branch, info]) => ({ branch, ...info }));
  return {
    awaiting: patches.filter(p => p.state === "awaiting_review").length,
    merged: patches.filter(p => p.state === "merged").length,
    stale: patches.filter(p => p.state === "stale").length,
    patches, autoMerged: [], reconciliation: state.reconciliation,
    needsReview: state.reconciliation.filter(r => r.needsReview).length,
  };
}

/** 全部核实后一次性写入快照；失败时只返回上次结果，不覆盖原文件。 */
export function syncPatches({ wsRoot, repoRoot, now = Date.now() } = {}) {
  const prev = readPatchState(wsRoot);
  try {
    if (typeof wsRoot !== "string" || !path.isAbsolute(wsRoot) || !fs.statSync(wsRoot).isDirectory()) {
      throw new Error("工作区路径无效");
    }
    const repo = inspectRepo(repoRoot);
    const config = readConfig(wsRoot);
    const branches = {};
    for (const ref of repo.branches.values()) {
      const { branch, ...info } = describeRef(repo, ref, config, now);
      branches[branch] = { ...info, firstSeenAt: prev.branches[branch]?.firstSeenAt ?? now, lastSeenAt: now };
    }
    const { items } = readProposals(wsRoot, { strict: true });
    const reconciliation = reconcileCards(repo, items);
    const next = { ...prev, config, branches, reconciliation, updatedAt: now };
    atomicWriteJson(path.join(wsRoot, STATE_FILE), next);
    return { ok: true, ...summary(next) };
  } catch (err) {
    return { ok: false, error: String(err.message).slice(0, 180), ...summary(prev) };
  }
}

/** 环境事实一行。 */
export function patchLine(wsRoot, { maxItems = 3 } = {}) {
  const state = readPatchState(wsRoot);
  const reviews = state.reconciliation.filter(r => r.needsReview);
  const rows = Object.entries(state.branches || {})
    .filter(([branch, v]) => (v.state === "awaiting_review" || v.state === "stale") && !reviews.some(r => r.branch === branch))
    .sort((a, b) => (b[1].ageDays || 0) - (a[1].ageDays || 0));
  if (reviews.length) {
    const head = reviews.slice(0, maxItems).map(r => `${r.branch || r.id}（${r.reason}）`);
    return `【自动补丁】${reviews.length} 条待复评：${head.join("；")}${rows.length ? `；另有 ${rows.length} 个分支待审` : ""}`;
  }
  if (!rows.length) return "";
  const head = rows.slice(0, maxItems).map(([branch, v]) => {
    const tag = v.state === "stale" ? "过期" : "待合并";
    return `${branch}（${tag}${v.files ? `，${v.files} 个文件` : ""}）`;
  });
  return `【自动补丁】${rows.length} 个等你处理：${head.join("；")}——在「自动补丁」页看改动再合并，或直接丢弃。`;
}
