// 自动补丁必须在**源码仓**里跑，而不是安装目录（2026-10-26）
//
// 真机根因：服务从安装目录启动（__dirname = C:\...\Programs\Yuanshu\app），
// 而 repoRoot 直接用了 __dirname → 门禁在安装包里跑测试。
// 安装包没有 frontend/src/ 与 .git，于是：
//   · 4 个读前端源码的测试必然 ENOENT（被误判成"补丁引入的新红灯"）
//   · 就算通过也无法建分支/提交
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

/** 只认显式指定的独立开发仓，不猜盘符、不把运行目录当作源码。 */
export function candidateRepos({ env = process.env } = {}) {
  return [...new Set([env.YUANSHU_REPO_ROOT, env.PI_CODE_ROOT].map(v => v?.trim()).filter(Boolean))];
}

export function requiresCodeRoot(route, method) {
  if (method === "GET" && ["/api/selfchange/proposals", "/api/self-change/admissions",
    "/api/self-change/bypasses", "/api/autopatch/tokens"].includes(route)) return false;
  return /^\/api\/(?:self-?change|autopatch)\//.test(route) ||
    (method === "POST" && ["/api/capability/autopatch", "/api/learning/cases/run"].includes(route));
}

/**
 * 找到可用的 git 可执行文件。
 * 2026-10-26 真机：服务进程的 PATH 里没有 git，spawn("git") 直接失败，
 * 于是"源码仓存在却判不出来"，自动补丁全线停摆（日志里 tried 三个路径全被否定）。
 */
export function gitBin() {
  const cands = [
    process.env.YUANSHU_GIT,
    "git",
    "C:\\Program Files\\Git\\cmd\\git.exe",
    "C:\\Program Files (x86)\\Git\\cmd\\git.exe",
  ].filter(Boolean);
  for (const c of cands) {
    const r = spawnSync(c, ["--version"], { encoding: "utf8", timeout: 10000, windowsHide: true });
    if (r.status === 0 || /git version/i.test(String(r.stdout || ""))) return c;
  }
  return null;
}

function inside(parent, child) {
  const rel = path.relative(parent, child);
  return !path.isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + path.sep);
}

export function resolveRepoRoot({ env = process.env, dirname, wsRoot } = {}) {
  const tried = candidateRepos({env});
  const fail = reason => ({root:null, tried, reason});
  if (tried.length !== 1 || !path.isAbsolute(tried[0]))
    return fail("请用 YUANSHU_REPO_ROOT 指定唯一独立源码仓绝对路径（检查旧 PI_CODE_ROOT 是否冲突）");
  try {
    const root = fs.realpathSync(tried[0]);
    const runtime = fs.realpathSync(dirname);
    for (const other of [runtime, fs.realpathSync(wsRoot)]) {
      if (inside(other,root) || inside(root,other)) return fail("源码仓不能与运行区或工作数据重叠");
    }
    const version = p => JSON.parse(fs.readFileSync(path.join(p,"version.json"),"utf8"));
    const current = version(runtime), source = version(root);
    if (!current.version || current.productEn !== "Yuanshu" || source.productEn !== current.productEn ||
        source.version !== current.version) return fail("源码仓与运行区产品或版本不一致");
    if (!["tests/unit","frontend/src"].every(f=>fs.statSync(path.join(root,f)).isDirectory()) ||
        !fs.statSync(path.join(root,"server.mjs")).isFile()) return fail("缺少元枢源码或测试");
    const git = gitBin();
    if (!git) return fail("找不到 Git，无法验证源码仓");
    const top = spawnSync(git,["rev-parse","--show-toplevel"],{cwd:root,encoding:"utf8",timeout:10000,windowsHide:true});
    if (top.status !== 0 || path.relative(root,fs.realpathSync(top.stdout.trim())) !== "")
      return fail("无法验证源码仓 Git 根目录");
    return {root,tried,version:current.version};
  } catch { return fail("无法验证源码、版本或目录边界，已停用代码操作"); }
}
