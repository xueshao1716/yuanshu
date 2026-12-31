// 安装版（离线包）的在线更新：和源码版同样从 Gitee / GitHub 拉，只是第一次要把 app/ 变成 git 仓库。
//
// 安装包里的 app/ 只有 git 已跟踪文件的一个子集（不含测试、安卓、前端源码等），没有 .git。
// 第一次更新用安装时的提交建立稀疏索引，不覆盖已有文件。后续只允许无冲突快进。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { atomicWriteJson } from './atomic-io.mjs';

export const BUILD_INFO = '.yuanshu-build.json';
const NPM_MIRROR = process.env.YUANSHU_NPM_REGISTRY || 'https://registry.npmmirror.com';
// 国内装机为主，Gitee 在前；两个仓库内容一致（git push origin 双推）
export const UPDATE_SOURCES = [
  'https://gitee.com/linxinyu520xue/yuanshu.git',
  'https://github.com/xueshao1716/yuanshu.git',
];

// 进安装包 / 稀疏检出的规则。installer/build.mjs 也用它挑文件，两边必须同源，否则更新会多出或删掉文件。
export const EXCLUDE_PREFIX = ['tests/', 'bench/', 'android/', 'app/', 'docs/', 'output/', 'installer/', '.superpowers/', '.impeccable/', 'public-backup-'];
const EXCLUDE_ROOT_GLOBS = ['AGENTS.md', 'CHANGES-*', 'capacitor.config.ts', 'cross-review.py', 'server-new.mjs', 'install*.ps1', 'autostart.ps1', '*.cmd', '.gitignore'];
const EXCLUDE_FILE = /^(AGENTS\.md|CHANGES-.*|capacitor\.config\.ts|cross-review\.py|server-new\.mjs|install.*\.ps1|autostart\.ps1|.*\.cmd|\.gitignore)$/;

export function keepRepoFile(f) {
  if (f.startsWith('frontend/')) return f.startsWith('frontend/dist/');
  if (EXCLUDE_PREFIX.some((p) => f.startsWith(p))) return false;
  if (!f.includes('/') && EXCLUDE_FILE.test(f)) return false;
  return true;
}

// 尚未提交的运行时依赖按明确清单补齐，避免把 engine 内的本地草稿一起分发。
const runtimeModules = [
  'telemetry', 'feedback', 'feedback-analysis', 'feedback-intake', 'crash-event', 'crash-report-spec',
  'feedback-ticket', 'atomic-io', 'install-update', 'companion-gallery', 'portrait-presets',
].map(name => 'engine/' + name + '.mjs');

export function assertRuntimeFiles(root) {
  for (const file of runtimeModules) {
    if (!fs.existsSync(path.join(root, file))) throw new Error('安装目录缺少运行模块 ' + file);
  }
}

export function installerFiles(gitList, root) {
  assertRuntimeFiles(root);
  return [...new Set([...gitList([]), ...runtimeModules])].filter(keepRepoFile);
}

export function sparsePatterns() {
  const dirs = EXCLUDE_PREFIX.map((p) => (p.endsWith('/') ? `!/${p}` : `!/${p}*/`));
  return ['/*', ...dirs, ...EXCLUDE_ROOT_GLOBS.map((g) => `!/${g}`), '!/frontend/', '/frontend/dist/'].join('\n') + '\n';
}

export function readBuildInfo(root) {
  try { return JSON.parse(fs.readFileSync(path.join(root, BUILD_INFO), 'utf8')); } catch { return null; }
}

// 2026-10-18：安装版更新成功后必须刷新构建标记。
// 之前这个文件只在"安装那一刻"写一次，之后 reset --hard 更新完也不改 →
// 设置页永远显示安装当天的旧 SHA，于是「发现新版本」一直弹（真实用户也会遇到）。
export function writeBuildInfo(root, commit, at = new Date()) {
  const sha = String(commit || "").trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) return { ok: false, reason: "bad_commit" };
  try {
    const versionFile = path.join(root, "version.json");
    const version = fs.existsSync(versionFile) ? JSON.parse(fs.readFileSync(versionFile, "utf8")).version : undefined;
    atomicWriteJson(path.join(root, BUILD_INFO), { commit: sha, version, builtAt: at.toISOString() });
    return { ok: true, commit: sha };
  } catch (e) { return { ok: false, reason: String(e?.message || e).slice(0, 80) }; }
}

// 构建章描述交付版本，不描述安装形态。源码部署也会盖章。
export function classifyUpdateRoot(root) {
  try {
    const stat = file => fs.lstatSync(path.join(root, file), { throwIfNoEntry: false });
    const repo = stat('.git');
    if (repo?.isFile()) return 'development'; // linked worktree / submodule
    if (repo && !repo.isDirectory()) return 'unknown';
    const git = (...args) => execFileSync('git', ['-C', root, ...args], {
      encoding:'utf8', windowsHide:true, timeout:5000, stdio:'pipe',
    }).trim();
    const sparse = repo && git('config','--bool','--default','false','core.sparseCheckout') === 'true';
    const dev = ['frontend/package.json','frontend/src','installer/build.mjs','AGENTS.md','tests'];
    const files = ['server.mjs','version.json','package.json','package-lock.json','frontend/dist/index.html','engine/install-update.mjs'];
    if (!files.every(f => stat(f)?.isFile())) return 'unknown';
    const stamp = stat(BUILD_INFO);
    const valid = stamp?.isFile() && /^[a-f0-9]{40}$/.test(readBuildInfo(root)?.commit || '');
    if (stamp && !valid) return 'unknown';
    if (repo && !sparse) {
      if (git('symbolic-ref','-q','HEAD') !== 'refs/heads/main') return 'development';
      if (stat('.git/info/sparse-checkout') || stat('.git/shallow')) return 'unknown';
      return dev.every(f => ['frontend/src','tests'].includes(f) ? stat(f)?.isDirectory() : stat(f)?.isFile())
        ? 'source' : 'unknown';
    }
    if (!valid || dev.some(f => stat(f))) return 'unknown';
    if (repo) {
      const patterns = fs.readFileSync(path.join(root,'.git/info/sparse-checkout'),'utf8');
      if (patterns.replaceAll('\r\n','\n') !== sparsePatterns()) return 'unknown';
      if (!['refs/heads/main','refs/heads/master'].includes(git('symbolic-ref','-q','HEAD'))) return 'development';
    }
    return 'install';
  } catch { return 'unknown'; }
}
export const isInstalledApp = root => classifyUpdateRoot(root) === 'install';

// 稀疏检出下，即使 merge --ff-only --no-overwrite-ignore 也可能覆盖未跟踪文件。
// 逐层检查以拦截文件与目录互换或本地符号链接；不追踪链接访问目录外的数据。
function conflictsWithAddition(root, relative) {
  let current = root;
  const parts = relative.split('/');
  for (const [i, part] of parts.entries()) {
    if (!part || part === '..' || part === '.' || path.isAbsolute(part)) return true;
    current = path.join(current, part);
    const stat = fs.lstatSync(current, { throwIfNoEntry: false });
    if (!stat) return false;
    if (!stat.isDirectory() || i === parts.length - 1) return true;
  }
  return false;
}

/**
 * 安装版更新：确保仓库 → 依次试更新源 → 快进到远端 main → 只装生产依赖 → 盖章。
 * git/npm 由调用方注入（和 online-update.mjs 共用执行器与超时）。
 * 返回 { ok, source? , error?, stage? }，不负责响应和重启。
 */
export async function updateInstalledApp({ root, git, npm, sources = UPDATE_SOURCES, guard }) {
  const bootstrap = path.join(root, '.git', 'yuanshu-first-update');
  const blocked = error => ({ ok: false, stage: 'preflight', error });
  const base = readBuildInfo(root)?.commit;
  if (!/^[0-9a-f]{40}$/.test(base)) return blocked('安装标记无效，已停止更新');
  if (!fs.existsSync(path.join(root, '.git'))) {
    for (const args of [
      ['init', '-q'],
      ['config', 'core.sparseCheckout', 'true'],
      // 安装包可来自 CRLF 工作树，比较原版时统一文本行尾，不转换二进制。
      ['config', 'core.autocrlf', 'input'],
      // 安装目录本身就长（AppData\Local\Programs\元枢\app\…），以后仓库加深路径也不至于检出失败
      ['config', 'core.longpaths', 'true'],
      ['config', 'remote.origin.url', sources[0]],
      ['config', 'remote.origin.promisor', 'true'],
      ['config', 'remote.origin.partialclonefilter', 'blob:none'],
    ]) {
      const r = await git(args);
      if (!r.ok) return { ok: false, stage: 'init', error: '初始化更新仓库失败，已保留现场: ' + r.err };
    }
    fs.mkdirSync(path.join(root, '.git', 'info'), { recursive: true });
    fs.writeFileSync(path.join(root, '.git', 'info', 'sparse-checkout'), sparsePatterns());
    fs.writeFileSync(bootstrap, base);
  }
  if (!fs.existsSync(bootstrap)) {
    const status = await git(['status', '--porcelain', '--untracked-files=no']);
    if (!status.ok || status.out.trim()) return blocked('安装目录有本地改动或状态未知，未拉取更新');
  }
  const errors = [];
  let source = '';
  // 实测遇到过 Gitee 连上了却一直不出数据、挂满 60 秒被杀，紧接着重试 2 秒就好：
  // 20 秒低于 1KB/s 就主动放弃，两个源各轮两次，而不是死等一次就判失败
  // 只拉最新一条历史无法验证快进。超过窗口或远端改写历史时拒绝覆盖。
  const fetchArgs = ['-c', 'http.lowSpeedLimit=1000', '-c', 'http.lowSpeedTime=20', 'fetch', '--depth=256', '--filter=blob:none', 'origin', 'main'];
  for (let round = 0; round < 2 && !source; round++) {
    for (const url of sources) {
      // 从哪个源拿到的就把 origin 指向哪个：之后按需补 blob 也走同一个源
      const configured = await git(['config', 'remote.origin.url', url]);
      if (!configured.ok) return blocked('更新源配置失败: ' + configured.err);
      const r = await git(fetchArgs);
      if (r.ok) { source = url; break; }
      errors.push(`${new URL(url).hostname}: ${String(r.err || '').split('\n').filter(Boolean).pop() || '超时'}`);
    }
  }
  if (!source) {
    await git(['config', 'remote.origin.url', sources[0]]);
    return { ok: false, stage: 'fetch', error: '两个更新源都连不上，稍后再试 — ' + [...new Set(errors)].join('；') };
  }
  if (fs.existsSync(bootstrap)) {
    // 初次 fetch 失败可重试。只允许在无索引、无引用的新仓库建立原版基线。
    if (fs.existsSync(path.join(root, '.git', 'index')) || fs.readFileSync(bootstrap, 'utf8') !== base)
      return blocked('初始化现场有变化，请先核对安装目录');
    const init = await git(['update-ref', 'HEAD', base, '0'.repeat(40)]);
    if (!init.ok) return blocked('无法确认原安装版本，已保留文件: ' + init.err);
    const index = await git(['reset', '--mixed', '-q', 'HEAD']);
    if (!index.ok) return blocked('建立原版索引失败: ' + index.err);
    fs.unlinkSync(bootstrap);
  }
  // 安装版的令牌、依赖和标记本身就是未跟踪文件；只阻止冲突，不阻止正常运行数据。
  const status = await git(['status', '--porcelain', '--untracked-files=no']);
  if (!status.ok || status.out.trim()) return blocked('无法确认安装目录干净，请先备份并核对本地改动');
  const fetched = await git(['rev-parse','--verify','FETCH_HEAD']);
  const target = fetched.out?.trim();
  if (!fetched.ok || !/^[a-f0-9]{40}$/.test(target)) return blocked('无法确认远端提交');
  const ancestor = await git(['merge-base', '--is-ancestor', 'HEAD', target]);
  if (!ancestor.ok) return blocked('无法证明是快进更新，请先核对本地提交与远端历史');
  const added = await git(['diff', '--name-status', '-z', '--no-renames', '--diff-filter=A', 'HEAD', target, '--']);
  if (!added.ok) return blocked('无法核对新增文件，请稍后重试');
  const entries = added.out.split('\0');
  for (let i = 0; i < entries.length - 1; i += 2) {
    const file = entries[i + 1];
    if (entries[i] !== 'A' || !file || (keepRepoFile(file) && conflictsWithAddition(root, file)))
      return blocked('新增路径与本地文件冲突，请先备份并核对安装目录: ' + file);
  }
  await guard?.before(target);
  const merged = guard ? await guard.merge() : await git(['merge', '--ff-only', '--no-overwrite-ignore', target]);
  if (!merged.ok) return { ok: false, stage: 'checkout', error: '检出新版本失败: ' + merged.err };
  for (const dir of [root, path.join(root, 'mcp-server')]) {
    if (!fs.existsSync(path.join(dir, 'package-lock.json'))) continue;
    // 锁文件里写的是 npmjs.org，npm 会按 --registry 换成镜像（replace-registry-host 默认行为）
    const r = await npm(['install', '--omit=dev', '--no-save', '--no-audit', '--no-fund', `--registry=${NPM_MIRROR}`], dir);
    if (!r.ok) return { ok: false, stage: 'dependencies', codeUpdated: true, error: `依赖安装失败，源码已更新但未重启，请重试: ${r.err}` };
  }
  try { await guard?.after(); }
  catch (e) { return { ok:false, stage:'verify', codeUpdated:true, error:'更新后核验失败，未重启，请核对或回滚：' + e.message }; }
  const head = await git(['rev-parse', 'HEAD']);
  const stamp = head.ok && head.out.trim() === target && writeBuildInfo(root, head.out);
  if (!stamp?.ok) return { ok: false, stage: 'stamp', codeUpdated: true,
    error: '记录安装版本失败，未重启，请重试: ' + (stamp?.reason || head.err) };
  return { ok: true, source };
}
