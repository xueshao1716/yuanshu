#!/usr/bin/env node
// scripts/check-secrets.mjs —— 公开仓库提交前的密钥/隐私扫描（2026-12-15）
//
// 用途：把个人工作区里的技能、模板、文档搬进公开仓库前，确认没有把真密钥或本机隐私带出去。
//
//   node scripts/check-secrets.mjs              # 扫 git 已跟踪文件
//   node scripts/check-secrets.mjs --staged     # 只扫暂存区（适合 pre-commit）
//   node scripts/check-secrets.mjs --all        # 扫工作区所有非忽略文件
//
// 判定分两级：
//   SECRET（退出码 1）：高置信度的密钥/私钥（sk-、ghp_、AKIA、PRIVATE KEY、API_KEY=…）
//   WARN（退出码 0）：本机用户名路径、邮箱、手机号——可能是文档示例，但值得看一眼
//
// 设计取舍：宁可多报不误放行密钥；个人路径类只警告，否则公开文档里正常的示例路径会让脚本没法用。

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = new Set(process.argv.slice(2));
const MODE = args.has("--staged") ? "staged" : args.has("--all") ? "all" : "tracked";

const SKIP_EXT = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".bmp", ".svg",
  ".mp3", ".mp4", ".wav", ".ogg", ".webm", ".mov", ".avi",
  ".pdf", ".zip", ".7z", ".gz", ".tar", ".tgz", ".rar",
  ".woff", ".woff2", ".ttf", ".otf", ".eot",
  ".exe", ".dll", ".node", ".asar", ".db", ".sqlite", ".sqlite3", ".zst",
  ".pyc", ".class", ".jar", ".so", ".dylib",
]);
const MAX_BYTES = 2 * 1024 * 1024;

// 高置信度密钥形态。命中即失败。
const SECRET_RULES = [
  ["openai/sk key", /\bsk-(?:proj-|ant-|live-|test-)?[A-Za-z0-9_-]{24,}\b/g],
  ["github token", /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g],
  ["github fine-grained token", /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g],
  ["slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g],
  ["aws access key", /\bAKIA[0-9A-Z]{16}\b/g],
  ["private key block", /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/g],
  ["env api key assignment", /\b(?:DEEPSEEK|AIKENHAN|OPENAI|ANTHROPIC|BRAVE|GEMINI|OPENROUTER|OPENCODE)_API_KEY\s*=\s*["']?[A-Za-z0-9_-]{16,}/g],
  ["bearer token", /\bAuthorization\s*[:=]\s*["']?Bearer\s+[A-Za-z0-9._-]{24,}/g],
];

// 个人隐私形态：只警告（公开文档里常见示例）。
const WARN_RULES = [
  ["local user path", /[A-Za-z]:\\Users\\(?!Public|Default|All Users|WDAGUtilityAccount|user\b)[A-Za-z0-9._-]+/g],
  ["email", /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g],
  ["cn mobile", /\b1[3-9]\d{9}\b/g],
];

function listFiles() {
  try {
    if (MODE === "staged") {
      return execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"], { cwd: ROOT, encoding: "utf8" })
        .split("\0").filter(Boolean);
    }
    if (MODE === "all") {
      return execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { cwd: ROOT, encoding: "utf8" })
        .split("\0").filter(Boolean);
    }
    return execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" }).split("\0").filter(Boolean);
  } catch {
    // 没有 git 时退回遍历（跳过依赖与构建产物）
    const out = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.name === ".git" || e.name === "node_modules" || e.name === "dist" || e.name === ".cache") continue;
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else out.push(path.relative(ROOT, p).replace(/\\/g, "/"));
      }
    };
    walk(ROOT);
    return out;
  }
}

const skipFile = (rel) => {
  const ext = path.extname(rel).toLowerCase();
  if (SKIP_EXT.has(ext)) return true;
  // 第三方/生成产物：不是我们写的，但也不默认跳过——只有明确生成目录才跳过
  return /^(?:public\/assets|app\/dist|frontend\/dist|node_modules|\.git)\//.test(rel);
};

const files = listFiles().filter((f) => !skipFile(f));
const secrets = [];
const warnings = [];
let scanned = 0;

for (const rel of files) {
  const abs = path.join(ROOT, rel);
  let stat;
  try { stat = fs.statSync(abs); } catch { continue; }
  if (!stat.isFile() || stat.size === 0 || stat.size > MAX_BYTES) continue;
  let text;
  try { text = fs.readFileSync(abs, "utf8"); } catch { continue; }
  if (text.includes("\u0000")) continue;
  scanned++;
  const lines = text.split(/\r?\n/);
  // 测试与夹具里的 key 基本是假的（脱敏逻辑测试用），降级为警告；真有真密钥混进测试也能看见。
  const isTestFixture = /^(?:tests\/|scripts\/.*\.test\.|.*\.(?:test|spec)\.mjs$)/.test(rel);
  for (const [name, re] of SECRET_RULES) {
    re.lastIndex = 0;
    for (let i = 0; i < lines.length; i++) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(lines[i])) !== null) {
        const hit = m[0];
        const masked = hit.length > 12 ? `${hit.slice(0, 6)}…（${hit.length} 字符）` : "…";
        if (isTestFixture) warnings.push({ rel, line: i + 1, name: `${name}·test-fixture`, masked });
        else secrets.push({ rel, line: i + 1, name, masked });
        if (re.lastIndex === m.index) re.lastIndex++;
      }
    }
  }
  for (const [name, re] of WARN_RULES) {
    re.lastIndex = 0;
    for (let i = 0; i < lines.length; i++) {
      re.lastIndex = 0;
      if (re.test(lines[i])) {
        if (!isTestFixture) warnings.push({ rel, line: i + 1, name });
        break; // 每个文件每类最多 1 条，避免刷屏
      }
    }
  }
}
// 按 key 去重，避免同一行重复警告
const seenWarning = new Set();
const dedupedWarnings = warnings.filter((w) => {
  const k = `${w.rel}:${w.line}:${w.name}`;
  if (seenWarning.has(k)) return false;
  seenWarning.add(k);
  return true;
});
warnings.length = 0;
warnings.push(...dedupedWarnings);

const out = [];
out.push(`check-secrets: mode=${MODE}，扫描 ${scanned} 个文本文件`);
if (secrets.length) {
  out.push(`✗ 发现 ${secrets.length} 条疑似密钥：`);
  for (const s of secrets.slice(0, 40)) out.push(`  ${s.rel}:${s.line}  [${s.name}]  ${s.masked}`);
  if (secrets.length > 40) out.push(`  …还有 ${secrets.length - 40} 条`);
} else {
  out.push("✓ 没有发现高置信度密钥");
}
if (warnings.length) {
  const byName = new Map();
  for (const w of warnings) byName.set(w.name, (byName.get(w.name) || 0) + 1);
  out.push(`⚠ 个人隐私形态 ${warnings.length} 处（示例/文档可忽略，提交前看一眼）：${[...byName].map(([k, v]) => `${k}×${v}`).join("、")}`);
  for (const w of warnings.slice(0, 10)) out.push(`  ${w.rel}:${w.line}  [${w.name}]`);
  if (warnings.length > 10) out.push(`  …还有 ${warnings.length - 10} 处`);
}
console.log(out.join("\n"));
process.exit(secrets.length ? 1 : 0);
