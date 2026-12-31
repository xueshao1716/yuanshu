// 补丁对账是只读 Git 快照。能力卡是原始凭证，补丁状态文件只保存可重算的核对结果。
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { gitBin } from "./repo-root.mjs";

export const STATE_FILE = path.join("记忆", "运行时", "自动补丁.json");

export function readPatchState(wsRoot) {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(wsRoot, STATE_FILE), "utf8"));
    if (raw?.branches && typeof raw.branches === "object" && !Array.isArray(raw.branches)) {
      return { ...raw, reconciliation: Array.isArray(raw.reconciliation) ? raw.reconciliation : [] };
    }
  } catch {}
  return { v: 1, updatedAt: 0, branches: {}, reconciliation: [] };
}

/** 用同一组完整 SHA 算分支状态、文件和卡片证据。Git 失败不能解释成「没有分支」。 */
export function inspectRepo(repoRoot) {
  if (typeof repoRoot !== "string" || !path.isAbsolute(repoRoot) || !fs.statSync(repoRoot).isDirectory()) {
    throw new Error("源码仓路径无效");
  }
  const cwd = fs.realpathSync.native(repoRoot);
  const bin = gitBin() || "git";
  function git(...args) {
    const r = spawnSync(bin, ["-c", "core.quotePath=false", "-c", `safe.directory=${cwd.replace(/\\/g, "/")}`, ...args],
      { cwd, encoding: "utf8", timeout: 30000, windowsHide: true });
    if (r.status === 1 && args[0] === "merge-base" && !r.stderr && !r.error) return false;
    // 损坏的引用可能只在 stderr 警告，退出码仍是零，不能据此认定分支丢失。
    if (r.error || r.status !== 0 || r.stderr) throw new Error(`Git ${args[0]} 核对失败`);
    return r.stdout.trim();
  }
  const top = git("rev-parse", "--show-toplevel");
  if (!top || path.relative(cwd, fs.realpathSync.native(top))) throw new Error("不是源码仓根目录");
  const main = git("rev-parse", "--verify", "refs/heads/main^{commit}");
  const refs = git("for-each-ref", "--format=%(refname:lstrip=2) %(objectname) %(committerdate:unix)", "refs/heads/auto/capability-*");
  const branches = new Map();
  for (const line of refs.split(/\r?\n/).filter(Boolean)) {
    const [branch, head, time] = line.split(" ");
    if (!head || !time || !Number.isFinite(Number(time))) throw new Error("补丁分支读取失败");
    branches.set(branch, { branch, head, at: Number(time) * 1000 });
  }
  const contains = (sha, tip = main) => git("merge-base", "--is-ancestor", sha, tip) !== false;
  function resolveCommit(sha) {
    // 旧卡只存短 SHA。拒绝歧义、非提交对象与任意 Git revision 表达式。
    if (typeof sha !== "string" || !/^[a-f0-9]{4,64}$/i.test(sha)) return null;
    const oid = git("rev-parse", `--disambiguate=${sha}`);
    if (!oid || oid.includes("\n") || git("cat-file", "-t", oid) !== "commit") return null;
    return oid;
  }
  function names(head) {
    return git("diff", "--name-only", "-z", `${main}...${head}`, "--").split("\0").filter(Boolean);
  }
  return { branches, contains, resolveCommit, names };
}

export function reconcileCards(repo, items) {
  return items.filter(p => p.state === "patch_ready" ||
    (["shipped", "verified"].includes(p.state) && (p.patchBranch || p.patchCommit))).map(p => {
    const branch = p.patchBranch || "";
    const commit = p.patchCommit || "";
    const head = repo.branches.get(branch)?.head || null;
    const sha = repo.resolveCommit(commit);
    const evidence = {
      id: p.id, title: p.title || "", branch, commit, head, branchExists: !!head,
      proposalState: p.state, version: p.version || "", releaseCommit: p.commit || "", test: p.test || "",
    };
    const review = (state, reason) => ({ ...evidence, state, needsReview: true, reason });
    if (sha && repo.contains(sha)) {
      // 合并 ≠ 发布。必须有原始交付记录，且发布提交确实包含此补丁并在主线上。
      if (["shipped", "verified"].includes(p.state) && String(p.version || "").trim() && String(p.test || "").trim()) {
        const release = repo.resolveCommit(p.commit);
        if (release && repo.contains(release) && repo.contains(sha, release)) {
          return { ...evidence, state: "shipped", needsReview: false, reason: "已有发布记录，提交包含此补丁" };
        }
      }
      return review("merged", "已合并到 main，待复评发布证据");
    }
    if (!head) return review("missing_branch", sha ? "分支丢失，原提交未合并，待复评" : "分支丢失且提交无法核实，待复评");
    if (!sha) return review("missing_commit", "原提交缺失或不唯一，待复评");
    if (head !== sha) return review("commit_mismatch", "分支已换头，与原提交不符，待复评");
    if (p.state !== "patch_ready") return review("release_unverified", "已有发布记录，但原提交未进主线，待复评");
    return { ...evidence, state: "ready", needsReview: false, reason: "分支与原提交一致，待人工审阅" };
  });
}
