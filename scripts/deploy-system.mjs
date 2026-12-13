// scripts/deploy-system.mjs —— 把仓库代码部署到装机副本（2026-12-09）
//
// 为什么要有这个脚本：
//   仓库（D:\pi-web）和装机副本（...\Programs\Yuanshu\app）是两份代码。
//   sync-frontend.mjs 只同步到**仓库自己**的 public/ 与 app/dist/，
//   release-restart.mjs 只负责重启、不复制文件。
//   结果：在仓库里"升级 + 重启"一切正常，装机副本却停在旧版本——
//   2026-11-15 到 12-09 期间装机副本停在 2.214.0，而仓库已到 2.241.0，
//   期间还出现过两份副本抢 8787 端口互踢（crash.log 的 exit code=78）。
//
// 用法：
//   node scripts/deploy-system.mjs                # 只体检（默认，什么都不改）
//   node scripts/deploy-system.mjs --apply        # 真部署：镜像 → 构建前端 → 盖章 → 重启 → 验版本
//   node scripts/deploy-system.mjs --apply --skip-build     # 前端不重建（只同步已有 dist）
//   node scripts/deploy-system.mjs --apply --force          # 版本相同也强制重推
//
// 退出码：0 一致/成功；1 体检发现漂移；2 参数错误；3 部署后版本或健康不符

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import http from "node:http";

const args = process.argv.slice(2);
const argOf = (name, dflt = "") => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt;
};
const has = (name) => args.includes(`--${name}`);

const REPO = path.resolve(argOf("repo", "D:\\pi-web"));
const INSTALL = path.resolve(argOf("dir", "C:\\Users\\xuexiaofeng\\AppData\\Local\\Programs\\Yuanshu\\app"));
const PORT = Number(argOf("port", "8787"));
const APPLY = has("apply");
const FORCE = has("force");
const SKIP_BUILD = has("skip-build");
const NO_RESTART = has("no-restart");

// 需要镜像的目录（源码性质，仓库为准；装机副本里的 记忆/生成物/文档 不在其中，不会被碰）
const MIRROR_DIRS = ["engine", "scripts", "public"];
// 需要覆盖的根文件
const ROOT_FILES = ["server.mjs", "package.json", "version.json"];
// 前端产物要从仓库刷到装机副本的两处
const DIST_PAIRS = [
  ["frontend/dist", "frontend/dist"],
  ["app/dist", "app/dist"],
];

const say = (msg) => console.log(`[deploy] ${msg}`);

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; }
}
function headCommit() {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO, encoding: "utf8", windowsHide: true }).trim();
  } catch { return ""; }
}
function safeStat(p) {
  try { return fs.statSync(p); } catch { return null; }
}
function dirFileCount(dir) {
  let n = 0;
  const walk = (d) => {
    let list = [];
    try { list = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      if (e.name === "node_modules" || e.name === ".git") continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else n++;
    }
  };
  walk(dir);
  return n;
}

// 纯函数：判定装机副本与仓库是否一致（便于单测）
export function compareBuild({ repoVersion, repoCommit, installVersion, stamp }) {
  const problems = [];
  const stampVersion = stamp?.version || "";
  const stampCommit = String(stamp?.commit || "").slice(0, 7);
  const shortRepo = String(repoCommit || "").slice(0, 7);
  if (!installVersion) problems.push("装机副本缺 version.json");
  else if (installVersion !== repoVersion) problems.push(`版本不一致：仓库 ${repoVersion} vs 装机 ${installVersion}`);
  if (!stamp) problems.push("装机副本缺 .yuanshu-build.json（没有盖章记录）");
  else {
    if (stampVersion && installVersion && stampVersion !== installVersion) {
      problems.push(`盖章版本与 version.json 不符：${stampVersion} vs ${installVersion}`);
    }
    if (shortRepo && stampCommit && stampCommit !== shortRepo) {
      problems.push(`盖章提交落后：仓库 ${shortRepo} vs 装机 ${stampCommit}`);
    }
  }
  return { ok: problems.length === 0, problems };
}

function deploy() {
  // 1) 体检
  const repoVersion = readJson(path.join(REPO, "version.json"))?.version || "";
  const installVersion = readJson(path.join(INSTALL, "version.json"))?.version || "";
  const stamp = readJson(path.join(INSTALL, ".yuanshu-build.json"));
  const repoCommit = headCommit();
  const verdict = compareBuild({ repoVersion, repoCommit, installVersion, stamp });

  say(`仓库   ${REPO}`);
  say(`      版本 ${repoVersion} · 提交 ${repoCommit.slice(0, 7) || "?"}`);
  say(`装机   ${INSTALL}`);
  say(`      版本 ${installVersion || "?"} · 盖章 ${(stamp?.commit || "?").slice(0, 7)} · ${stamp?.builtAt || "?"}`);
  for (const p of verdict.problems) say(`  ⚠ ${p}`);

  if (!verdict.ok && !safeStat(INSTALL)) {
    say("⛔ 装机目录不存在，先装 Windows 版再部署");
    return 2;
  }

  // 2026-12-13：现在元枢直接从仓库目录（D:\pi-web）跑，不再有"仓库 → 装机副本"这一步。
  // 此时"版本/盖章漂移"是正常的（仓库有未部署提交），不该报错，只需重启加载新代码。
  const sameAsRepo = (() => {
    try { return fs.realpathSync(INSTALL).toLowerCase() === fs.realpathSync(REPO).toLowerCase(); }
    catch { return false; }
  })();
  if (sameAsRepo) {
    say("运行目录 = 仓库目录：无需镜像/盖章，代码以仓库为准");
    if (!APPLY) { say("要重启加载新代码：加 --apply"); return 0; }
    if (NO_RESTART) { say("--no-restart：什么都没做"); return 0; }
    say("重启服务…");
    const rr = spawnSync("node", ["scripts/release-restart.mjs", "--dir", INSTALL, "--repo", REPO], { cwd: REPO, stdio: "inherit", windowsHide: true });
    if ((rr.status ?? 1) !== 0) { say(`⛔ 重启失败（exit ${rr.status}）`); return 3; }
    return verify(repoVersion);
  }

  if (!APPLY) {
    if (verdict.ok) { say("✓ 一致，无需部署"); return 0; }
    say("体检发现漂移；要真部署加 --apply");
    return 1;
  }
  if (verdict.ok && !FORCE) { say("✓ 已经一致；确要重推加 --force"); return 0; }

  // 2) 镜像源码目录
  for (const d of MIRROR_DIRS) {
    const src = path.join(REPO, d);
    const dst = path.join(INSTALL, d);
    if (!safeStat(src)) { say(`跳过（仓库无 ${d}）`); continue; }
    const r = spawnSync("robocopy", [src, dst, "/MIR", "/MT:32", "/NFL", "/NDL", "/NJH", "/NJS", "/NP", "/R:1", "/W:1"], { windowsHide: true });
    const code = r.status ?? 1;
    // robocopy: 0 无变化 / 1 有复制 / 2 有额外项 / 3 = 1+2 / >=8 出错
    if (code >= 8) { say(`⛔ 镜像 ${d} 失败（robocopy exit ${code}）`); return 3; }
    say(`镜像 ${d} ✓（${dirFileCount(dst)} 文件）`);
  }

  // 3) 根文件
  for (const f of ROOT_FILES) {
    const src = path.join(REPO, f);
    if (!safeStat(src)) continue;
    fs.copyFileSync(src, path.join(INSTALL, f));
  }
  say(`根文件 ✓（${ROOT_FILES.join(", ")}）`);

  // 4) 前端：构建后 public/ 会被重写，所以构建放在镜像之后再做一次 public 同步
  if (SKIP_BUILD) {
    say("跳过前端构建（--skip-build），只同步现有 dist");
  } else {
    say("构建前端…");
    const r = spawnSync("npm", ["run", "build:frontend"], { cwd: REPO, stdio: "inherit", windowsHide: true, shell: true });
    if ((r.status ?? 1) !== 0) { say("⛔ 前端构建失败，装机副本未改动前端"); return 3; }
    const sync = spawnSync("node", ["scripts/sync-frontend.mjs"], { cwd: REPO, stdio: "inherit", windowsHide: true });
    if ((sync.status ?? 1) !== 0) { say("⛔ 前端同步（仓库内）失败"); return 3; }
    // 构建会重写仓库 public/，再刷一次到装机副本
    const r2 = spawnSync("robocopy", [path.join(REPO, "public"), path.join(INSTALL, "public"), "/MIR", "/MT:32", "/NFL", "/NDL", "/NJH", "/NJS", "/NP", "/R:1", "/W:1"], { windowsHide: true });
    if ((r2.status ?? 0) >= 8) { say("⛔ 同步 public 到装机失败"); return 3; }
  }
  for (const [from, to] of DIST_PAIRS) {
    const src = path.join(REPO, from);
    if (!safeStat(src)) continue;
    const r = spawnSync("robocopy", [src, path.join(INSTALL, to), "/MIR", "/MT:32", "/NFL", "/NDL", "/NJH", "/NJS", "/NP", "/R:1", "/W:1"], { windowsHide: true });
    if ((r.status ?? 0) >= 8) { say(`⛔ 同步 ${from} 失败`); return 3; }
  }
  say("前端产物 ✓");

  // 5) 盖章（让装机副本自报的版本可信）
  const st = spawnSync("node", ["scripts/stamp-build.mjs", "--dir", INSTALL, "--repo", REPO], { cwd: REPO, stdio: "inherit", windowsHide: true });
  if ((st.status ?? 1) !== 0) { say("⛔ 盖章失败"); return 3; }

  if (NO_RESTART) { say("已部署；--no-restart 跳过重启（新代码下次重启生效）"); return 0; }

  // 6) 重启（复用 release-restart 的门禁 + 导入预检 + 实例指纹 + 健康等待）
  say("重启服务…");
  const rr = spawnSync("node", ["scripts/release-restart.mjs", "--dir", INSTALL, "--repo", REPO], { cwd: REPO, stdio: "inherit", windowsHide: true });
  if ((rr.status ?? 1) !== 0) { say(`⛔ 重启失败（exit ${rr.status}）`); return 3; }

  // 7) 部署后核对：跑着的版本必须等于仓库版本
  return verify(repoVersion);
}

// 独立复验：重新读仓库与装机的版本/盖章，判定是否真一致。与 --check 同一口径。
function postCheck() {
  const repoVersion = readJson(path.join(REPO, "version.json"))?.version || "";
  const installVersion = readJson(path.join(INSTALL, "version.json"))?.version || "";
  const stamp = readJson(path.join(INSTALL, ".yuanshu-build.json"));
  return compareBuild({ repoVersion, repoCommit: headCommit(), installVersion, stamp });
}

function httpGetJson(url, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      let raw = "";
      res.setEncoding("utf8");
      res.on("data", (c) => { raw += c; });
      res.on("end", () => {
        let body = null;
        try { body = JSON.parse(raw); } catch {}
        resolve({ status: res.statusCode || 0, body, raw });
      });
    });
    req.on("timeout", () => { req.destroy(new Error("timeout")); });
    req.on("error", reject);
  });
}

async function verify(expectedVersion) {
  const started = Date.now();
  let last = "";
  while (Date.now() - started < 60_000) {
    try {
      // 2026-12-13：不用 fetch——Node 25 下 undici 的连接池在进程退出时会触发
      // `Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)`，让"部署成功"变成 exit 1。
      const res = await httpGetJson(`http://127.0.0.1:${PORT}/api/health`, 3000);
      const body = res.body || {};
      last = `HTTP ${res.status} · version=${body.version || "?"}`;
      if (res.status === 200 && (!expectedVersion || body.version === expectedVersion)) {
        say(`✓ 运行版本已对齐：${body.version}（仓库 ${expectedVersion}）`);
        // 2026-12-10：跑起来不算完，再独立复验一次"文件层面是否真的一致"（等同 deploy:check）
        const post = postCheck();
        if (!post.ok) {
          for (const p of post.problems) say(`  ⛔ 复验：${p}`);
          say("⛔ 部署后复验不通过（运行版本对但文件盖章不一致）");
          return 3;
        }
        say("✓ 复验通过（版本、提交、盖章三者一致）");
        return 0;
      }
    } catch (e) { last = String(e?.message || e); }
    await new Promise((r) => setTimeout(r, 2000));
  }
  say(`⛔ 部署后核对不通过：期望 ${expectedVersion}，实际 ${last}`);
  return 3;
}

// 只有被直接执行时才跑主流程；被测试 import 时只导出 compareBuild（否则 import 会触发部署）
const invokedDirectly = (() => {
  try {
    const entry = String(process.argv[1] || "").replace(/\\/g, "/");
    return entry.endsWith("/deploy-system.mjs");
  } catch { return false; }
})();

if (invokedDirectly) {
  const code = await deploy();
  process.exit(code);
}
