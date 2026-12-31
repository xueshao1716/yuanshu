// 自动补丁收尾：状态判定 + 够不够格 + 默认不自动合并（2026-10-27）
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { describePatch, syncPatches, readConfig, readPatchState, patchLine, isMerged, CONFIG_FILE } from "../../engine/autopatch-track.mjs";
import * as proposals from "../../engine/capability-proposal.mjs";

function gitRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aptrack-"));
  const git = (...args) => execFileSync("git", ["-c", "core.autocrlf=false", "-c", "user.name=t", "-c", "user.email=t@t",
    "-c", `safe.directory=${root.replace(/\\/g, "/")}`, ...args], { cwd: root, encoding: "utf8", windowsHide: true });
  git("init", "-q");
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "base");
  git("branch", "-M", "main");
  fs.writeFileSync(path.join(root, "a.mjs"), "// a\n", "utf8");
  git("add", "-A");
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "add a");
  return { root, git };
}

function makeBranch({ git, root: gitRepoRoot }, name, { files = 1, protectedFile = false } = {}) {
  git("checkout", "-q", "-b", name, "main");
  for (let i = 0; i < files; i += 1) {
    const f = protectedFile && i === 0 ? "记忆/工作记忆.md" : `patch-${i}.mjs`;
    const abs = path.join(gitRepoRoot, f);   // 必须写进临时仓库
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, `// patch ${i}\n`, "utf8");
  }
  git("add", "-A");
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", `patch ${name}`);
  git("checkout", "-q", "main");
}

test("默认配置不自动合并（红线：默认只提醒）", () => {
  const cfg = readConfig(fs.mkdtempSync(path.join(os.tmpdir(), "cfg-")));
  assert.equal(cfg.autoMerge, false);
  assert.equal(cfg.maxAgeDays, 7);
});

test("分支状态：待合并 / 已合并", () => {
  const { root, git } = gitRepo();
  const cfg = { autoMerge: false, maxAgeDays: 7, maxFiles: 3 };
  makeBranch({ root, git }, "auto/capability-x");

  const before = describePatch(root, "auto/capability-x", { config: cfg });
  assert.equal(before.state, "awaiting_review");
  assert.equal(before.ready, false, "配置没开自动合并时永远不 ready");

  git("merge", "--no-ff", "-q", "-m", "merge", "auto/capability-x");
  const after = describePatch(root, "auto/capability-x", { config: cfg });
  assert.equal(after.state, "merged");
  assert.equal(isMerged(root, "auto/capability-x"), true);
});

test("改动过大 / 碰保护文件 → 不够格，且给出原因", () => {
  const { root, git } = gitRepo();
  const cfg = { autoMerge: true, maxAgeDays: 7, maxFiles: 2 };

  makeBranch({ root, git }, "auto/capability-big", { files: 4 });
  const big = describePatch(root, "auto/capability-big", { config: cfg });
  assert.equal(big.ready, false);
  assert.ok(big.reasons.some((r) => /文件过多/.test(r)), JSON.stringify(big.reasons));

  makeBranch({ root, git }, "auto/capability-prot", { files: 1, protectedFile: true });
  const prot = describePatch(root, "auto/capability-prot", { config: cfg });
  assert.equal(prot.ready, false);
  assert.ok(prot.reasons.some((r) => /保护文件/.test(r)), JSON.stringify(prot.reasons));
});

test("syncPatches 落状态文件；环境事实一行可读", () => {
  const { root, git } = gitRepo();
  makeBranch({ root, git }, "auto/capability-y");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "ws-"));

  const out = syncPatches({ wsRoot: ws, repoRoot: root, doAutoMerge: false });
  assert.equal(out.awaiting, 1, JSON.stringify(out.patches));
  const state = readPatchState(ws);
  assert.ok(state.branches["auto/capability-y"]);

  const line = patchLine(ws);
  assert.match(line, /【自动补丁】/);
  assert.match(line, /auto\/capability-y/);
});

test("没有补丁时环境事实为空", () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "ws2-"));
  assert.equal(patchLine(ws), "");
});

function fixture() {
  const repo = gitRepo();
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), "patch-check-"));
  const branch = "auto/capability-check";
  makeBranch(repo, branch);
  const card = {
    id: "check", title: "修复音轨", state: "patch_ready", patchBranch: branch,
    patchCommit: repo.git("rev-parse", "--short", branch).trim(), attempts: 2,
    evidence: [{ source: "feedback", id: "f1" }], note: "原始记录", test: "验收建议",
  };
  proposals.writeProposals(wsRoot, { items: [card] });
  return { wsRoot, repoRoot: repo.root, git: repo.git, branch, card };
}

test("路径、Git 或提案读取失败时不改写上一份快照", () => {
  const f = fixture();
  syncPatches(f);
  const previous = readPatchState(f.wsRoot);
  assert.ok(previous.branches[f.branch]);
  function check(repoRoot) {
    const out = syncPatches({ ...f, repoRoot });
    assert.deepEqual(readPatchState(f.wsRoot), previous);
    assert.equal(out.ok, false);
    assert.ok(out.error);
    assert.equal(out.patches[0].branch, f.branch);
  }
  for (const root of [{ root: f.repoRoot }, "", path.join(f.wsRoot, "absent"), f.wsRoot, path.join(f.repoRoot, ".git")]) check(root);
  f.git("branch", "-m", "other");
  check(f.repoRoot);
  f.git("branch", "-m", "main");
  fs.writeFileSync(path.join(f.wsRoot, proposals.FILE), "{");
  check(f.repoRoot);
});

test("即使有旧自动合并配置也只对账；分支丢失时原卡待复评，可恢复，旧结果不覆盖新提交", () => {
  const f = fixture();
  assert.match(proposals.proposalsLine(f.wsRoot), /待核对/);
  const original = fs.readFileSync(path.join(f.wsRoot, proposals.FILE));
  fs.writeFileSync(path.join(f.wsRoot, CONFIG_FILE), '{"autoMerge":true}');
  const before = f.git("rev-parse", "main");
  const ok = syncPatches({ ...f, doAutoMerge: true });
  assert.equal(f.git("rev-parse", "main"), before);
  assert.deepEqual(ok.autoMerged, []);
  assert.equal(ok.reconciliation[0].state, "ready");
  assert.match(proposals.proposalsLine(f.wsRoot), /已就绪/);
  f.git("branch", "-D", f.branch);
  const gone = syncPatches(f);
  assert.equal(gone.ok, true);
  assert.equal(gone.needsReview, 1);
  assert.equal(gone.reconciliation[0].state, "missing_branch");
  assert.equal(gone.reconciliation[0].branchExists, false);
  assert.deepEqual(readPatchState(f.wsRoot).reconciliation, gone.reconciliation);
  assert.match(patchLine(f.wsRoot), /待复评/);
  assert.match(proposals.proposalsLine(f.wsRoot), /待复评/);
  assert.doesNotMatch(proposals.proposalsLine(f.wsRoot), /已就绪/);
  assert.deepEqual(proposals.readReconciledProposals(f.wsRoot).items[0], { ...f.card, patchReview: gone.reconciliation[0] });
  f.git("branch", f.branch, f.card.patchCommit);
  assert.equal(syncPatches(f).needsReview, 0);
  assert.deepEqual(fs.readFileSync(path.join(f.wsRoot, proposals.FILE)), original);
  proposals.writeProposals(f.wsRoot, { items: [{ ...f.card, patchCommit: "deadbeef" }] });
  assert.equal(proposals.readReconciledProposals(f.wsRoot).items[0].patchReview, undefined);
  assert.equal(syncPatches(f).reconciliation[0].state, "missing_commit");
});

test("同名分支换头不能替代原提交，缺失或非法提交不可当作就绪", () => {
  const f = fixture();
  f.git("branch", "-f", f.branch, "main");
  proposals.writeProposals(f.wsRoot, { items: [f.card, { ...f.card, id: "bad", patchCommit: "--help" }] });
  assert.deepEqual(syncPatches(f).reconciliation?.map(r => r.state), ["commit_mismatch", "missing_commit"]);
});

test("原卡声明已发布但补丁未进主线，必须复评，不能提醒直接合并", () => {
  const f = fixture();
  proposals.markProposal(f.wsRoot, f.card.id, {
    state: "shipped", commit: f.card.patchCommit, version: "1.0.0", test: "audio.test.mjs",
  });
  const out = syncPatches(f);
  assert.equal(out.needsReview, 1);
  assert.equal(out.reconciliation[0].state, "release_unverified");
  assert.match(patchLine(f.wsRoot), /待复评/);
  assert.doesNotMatch(patchLine(f.wsRoot), /待合并/);
});

test("合并后删分支：只认主线提交，不以合并冒充发布；发布记录必须含补丁提交", () => {
  const f = fixture();
  const base = f.git("rev-parse", "main").trim();
  f.git("-c", "user.name=t", "-c", "user.email=t@t", "merge", "--no-ff", "-q", "-m", "merge", f.branch);
  f.git("branch", "-d", f.branch);
  const row = syncPatches(f).reconciliation?.[0];
  assert.equal(row?.state, "merged");
  assert.match(row.reason, /发布/);
  assert.equal(row.needsReview, true);
  assert.equal(proposals.readProposals(f.wsRoot).items[0].state, "patch_ready");
  const release = { state: "shipped", version: "1.0.0", test: "audio.test.mjs" };
  proposals.markProposal(f.wsRoot, f.card.id, { ...release, commit: base });
  assert.equal(syncPatches(f).reconciliation[0].state, "merged");
  proposals.markProposal(f.wsRoot, f.card.id, { ...release, commit: f.git("rev-parse", "main").trim() });
  const done = syncPatches(f);
  assert.equal(done.reconciliation[0].state, "shipped");
  assert.equal(done.needsReview, 0);
  assert.equal(patchLine(f.wsRoot), "");
});
