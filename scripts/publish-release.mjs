#!/usr/bin/env node
// 把安卓安装包发到 GitHub Releases 和 Gitee 发行版（2026-11-24）：平台会统计每个附件的下载次数。
//
// 用法：node scripts/publish-release.mjs [版本号] [--only github|gitee] [--publish]
//   默认只预览，加 --publish 才真的公开发布。不写版本号 = 安装包目录里最新的 APK。
//   重复跑是安全的：发行版已存在就复用，同名附件已在就跳过。
//
// 令牌（只从本机读，不进仓库，不打印）：
//   环境变量 GITHUB_TOKEN / GITEE_TOKEN，或文件 ~/.pi/agent/release-tokens.json：{"github":"…","gitee":"…"}
//   GitHub：fine-grained 令牌，只给这个仓库 Contents 读写；Gitee：私人令牌勾 projects。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { assertAcceptance, checkRelease } from "./release-integrity.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APK_DIR = process.env.YUANSHU_APK_DIR || (fs.existsSync("E:/元枢/安装包") ? "E:/元枢/安装包" : "D:/pi-workspace/安装包");
const GH = "xueshao1716/yuanshu", GT = "linxinyu520xue/yuanshu";

const args = process.argv.slice(2);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : "";
if (only && !["github", "gitee"].includes(only)) throw new Error("--only 只能是 github 或 gitee");
const publish = args.includes("--publish");
const wanted = args.find(a => /^\d+\.\d+\.\d+$/.test(a));

function tokens() {
  let file = {};
  try { file = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".pi", "agent", "release-tokens.json"), "utf8")); } catch { }
  return { github: process.env.GITHUB_TOKEN || file.github || "", gitee: process.env.GITEE_TOKEN || file.gitee || "" };
}

function findApk() {
  const num = v => v.split(".").map(Number);
  const cmp = (a, b) => num(a).reduce((r, n, i) => r || n - num(b)[i], 0);
  const all = fs.readdirSync(APK_DIR).map(f => [f, f.match(/^元枢-v(\d+\.\d+\.\d+)-arm64\.apk$/)?.[1]]).filter(([, v]) => v);
  all.sort((a, b) => cmp(b[1], a[1]));
  const hit = wanted ? all.find(([, v]) => v === wanted) : all[0];
  if (!hit) throw new Error(wanted ? `安装包目录里没有 v${wanted} 的 APK` : "安装包目录里没有 APK");
  return { version: hit[1], file: path.join(APK_DIR, hit[0]) };
}

// 发行版标签指向这个版本的那次提交；找不到就停下，不拿别的提交凑数
function commitFor(version) {
  if (publish) {
    const release = checkRelease(ROOT);
    if (version !== release.version) throw Error("禁止跨版本发布 APK");
    const sha256 = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    const receipt = JSON.parse(fs.readFileSync(file + '.acceptance.json', 'utf8'));
    assertAcceptance(receipt, { version, commit: release.commit, sha256 });
    return release.commit;
  }
  const hash = execFileSync("git", ["log", "-1", "--format=%H", "--fixed-strings", `--grep=v${version}`], { cwd: ROOT, encoding: "utf8" }).trim();
  if (!hash) throw new Error(`git 记录里找不到 v${version} 的提交`);
  return hash;
}

function notesFor(version) {
  const log = fs.readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8").replace(/\r\n/g, "\n");
  const start = log.indexOf(`## [${version}]`);
  if (start < 0) return "";
  const rest = log.slice(start).split("\n").slice(1);
  const end = rest.findIndex(l => l.startsWith("## ["));
  return rest.slice(0, end < 0 ? undefined : end).join("\n").trim();
}

async function call(label, url, init) {
  const res = await fetch(url, init);
  const text = await res.text();
  let body; try { body = JSON.parse(text); } catch { body = text; }
  return { label, ok: res.ok, status: res.status, body };
}
const fail = r => new Error(`${r.label} 失败（HTTP ${r.status}）：${String(r.body?.message || "").slice(0, 200)}`);

async function github(token, rel) {
  const h = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "yuanshu-release" };
  const api = `https://api.github.com/repos/${GH}`;
  let r = await call("GitHub 查发行版", `${api}/releases/tags/${rel.tag}`, { headers: h });
  if (r.status === 404) r = await call("GitHub 建发行版", `${api}/releases`, { method: "POST", headers: h, body: JSON.stringify({ tag_name: rel.tag, target_commitish: rel.commit, name: rel.name, body: rel.notes }) });
  if (!r.ok) throw fail(r);
  if ((r.body.assets || []).some(a => a.name === rel.asset)) return `${r.body.html_url}（附件已在，跳过上传）`;
  const up = await call("GitHub 上传 APK", `https://uploads.github.com/repos/${GH}/releases/${r.body.id}/assets?name=${encodeURIComponent(rel.asset)}`,
    { method: "POST", headers: { ...h, "Content-Type": "application/vnd.android.package-archive" }, body: fs.readFileSync(rel.file) });
  if (!up.ok) throw fail(up);
  return r.body.html_url;
}

async function gitee(token, rel) {
  const api = `https://gitee.com/api/v5/repos/${GT}`, q = `access_token=${encodeURIComponent(token)}`;
  let r = await call("Gitee 查发行版", `${api}/releases/tags/${rel.tag}?${q}`);
  // 没有这个发行版时 Gitee 可能回 404，也可能回 200 + null
  if (r.status === 404 || (r.ok && !r.body?.id)) r = await call("Gitee 建发行版", `${api}/releases`, { method: "POST", body: new URLSearchParams({ access_token: token, tag_name: rel.tag, target_commitish: rel.commit, name: rel.name, body: rel.notes }) });
  if (!r.ok || !r.body?.id) throw fail(r);
  const url = `https://gitee.com/${GT}/releases/tag/${rel.tag}`;
  const files = await call("Gitee 查附件", `${api}/releases/${r.body.id}/attach_files?${q}&per_page=100`);
  if (!files.ok) throw fail(files);
  if (Array.isArray(files.body) && files.body.some(f => f.name === rel.asset)) return `${url}（附件已在，跳过上传）`;
  const form = new FormData();
  form.append("access_token", token);
  form.append("file", new Blob([fs.readFileSync(rel.file)], { type: "application/vnd.android.package-archive" }), rel.asset);
  const up = await call("Gitee 上传 APK", `${api}/releases/${r.body.id}/attach_files`, { method: "POST", body: form });
  if (!up.ok) throw fail(up);
  return url;
}

const { version, file } = findApk();
execFileSync("powershell.exe", ["-NoProfile", "-File", path.join(ROOT,"scripts/verify-android-apk.ps1"), "-Apk", file, "-Version", version], {stdio:"inherit"});
// 平台会改写附件名里的中文，附件统一用英文名
const asset = `yuanshu-v${version}-arm64.apk`;
const rel = {
  file, asset, tag: `v${version}`, name: `元枢 v${version}`, commit: commitFor(version),
  notes: `${notesFor(version)}\n\n**安卓安装包**：下载 \`${asset}\`。电脑端安装见仓库 README。`.trim(),
};
console.log(`${publish ? "发布" : "预览"} ${rel.tag}（提交 ${rel.commit.slice(0, 9)}，${asset}，${(fs.statSync(file).size / 1048576).toFixed(1)}MB）`);
if (!publish) console.log(`\n${rel.notes}\n`);
const tk = tokens();
for (const [name, run] of [["github", github], ["gitee", gitee]]) {
  if (only && only !== name) continue;
  if (!tk[name]) { console.log(`- ${name}：没有令牌（见脚本开头说明）`); if (publish) process.exitCode = 1; continue; }
  if (!publish) { console.log(`- ${name}：令牌已就绪，加 --publish 发布`); continue; }
  try { console.log(`- ${name}：${await run(tk[name], rel)}`); }
  catch (e) { console.log(`- ${name}：${e.message}`); process.exitCode = 1; }
}
