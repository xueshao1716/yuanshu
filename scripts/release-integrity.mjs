import fs from 'node:fs';
import os from 'node:os';
import { verificationEnvironment, verificationSteps } from './verification-runner.mjs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { keepRepoFile, assertRuntimeFiles } from '../engine/install-update.mjs';
import { assertHistoryBundle } from './frontend-history.mjs';

const root = path.resolve(import.meta.dirname, '..');
const ts = createRequire(path.join(root, 'frontend/package.json'))('typescript');

// 只认最终清单，不允许「本地文件存在」替代入包。用前端已锁定的 TS 解析字面量导入。
export function assertBundle(files, read, version, mirrored = new Set()) {
  const present = new Set(files), seen = new Set();
  function content(file) {
    if (!present.has(file)) throw Error('发布清单缺少 ' + file);
    return read(file);
  }
  function visit(file) {
    if (seen.has(file)) return;
    seen.add(file);
    if (file.startsWith('frontend/dist/')) mirrored.add(file);
    const text = content(file);
    if (!/\.[cm]?js$/.test(file)) return;
    const { importedFiles } = ts.preProcessFile(text, true, true);
    for (const {fileName} of importedFiles) {
      if (!/^\.\.?\//.test(fileName)) continue;
      const dep = path.posix.join(path.posix.dirname(file), fileName.split(/[?#]/)[0]);
      visit(dep);
    }
  }
  visit('server.mjs');
  for (const file of files) if (/^(engine|lib|mcp-server)\/.*\.mjs$/.test(file)) visit(file);
  const html = content('frontend/dist/index.html');
  const assets = [...html.matchAll(/(?:src|href)=["'](?:\.?\/)?(assets\/[^"']+)["']/g)].map(m => 'frontend/dist/'+m[1]);
  const entry = assets.find(f => /\/index-[\w-]+\.js$/.test(f));
  if (!entry || ![...content(entry).matchAll(/["'`](\d+\.\d+\.\d+)["'`]/g)].some(m => m[1] === version))
    throw Error('前端入口版本不匹配：' + version);
  assets.forEach(visit);
  return entry;
}

export function assertAcceptance(receipt, build) {
  if (!receipt?.device?.trim() || !['version','commit','sha256'].every(k => build[k] && receipt[k] === build[k]) ||
      !['upgrade','lockScreen','reconnect','logout','revoke'].every(k => receipt[k] === true))
    throw Error('缺少与本次提交和 APK 一致的真机验收回执，禁止正式发布');
}

export function assertSuiteReport(tap, name, minimum = 1) {
  const rows = [...tap.matchAll(/^# (tests|pass|fail|cancelled|skipped|todo) (\d+)\r?$/gm)];
  const counts = Object.fromEntries(rows.map(([, key, n]) => [key, Number(n)]));
  if (rows.length !== 6 || !(counts.tests >= minimum && counts.pass === counts.tests &&
    ['fail','cancelled','skipped','todo'].every(key => counts[key] === 0)))
    throw Error(name + ' 回归不完整，禁止打包');
  return counts.pass;
}

export function assertBananaReport(tap) {
  return assertSuiteReport(tap,'Banana 绘图',releaseSuites['banana-routing.test.mjs']);
}

// 每个文件单独验收，避免其他套件的通过数掩盖被删空的测试文件。
export const releaseSuites = Object.freeze({
  'frontend-history.test.mjs':11, 'prune-dist.test.mjs':4,
  'banana-routing.test.mjs':12, 'image-routing.test.mjs':19, 'image-batches.test.mjs':11,
  'yuanshu-loop.test.mjs':14, 'multi-image-turn.test.mjs':16, 'chat-stream-stop.test.mjs':5,
  'governance-boundaries.test.mjs':9, 'idea-goals.test.mjs':7,
  'autopatch-track.test.mjs':10, 'vitality.test.mjs':47, 'runtime-health.test.mjs':6,
  'admission-bypass.test.mjs':9, 'release-integrity.test.mjs':10,
  'app-release.test.mjs':2, 'app-update-download.test.mjs':2, 'app-update-notice.test.mjs':7,
  'app-channel.test.mjs':7, 'mobile-continuity.test.mjs':13, 'auto-update.test.mjs':7,
});

export function runReleaseSuites(repo, tracked) {
  const files = new Set(tracked);
  const suites = Object.keys(releaseSuites);
  for (const name of suites) {
    if (!files.has('tests/unit/' + name)) throw Error('缺少发布回归：' + name);
  }
  const results = {};
  for (const name of suites) {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-release-'));
    try {
      const args = verificationSteps(repo,temp)[0].args.slice(0,-1);
      const tap = execFileSync(process.execPath,[...args,'--test-reporter=tap','tests/unit/'+name],{
        cwd:repo, env:verificationEnvironment(temp), encoding:'utf8', windowsHide:true, timeout:90000,
        maxBuffer:8<<20, stdio:['ignore','pipe','pipe'],
      });
      results[name] = assertSuiteReport(tap,name,releaseSuites[name]);
    } catch {
      throw Error('发布回归失败或不完整：' + name);
    } finally {
      fs.rmSync(temp,{recursive:true,force:true,maxRetries:3});
    }
  }
  return results;
}

export function checkRelease(repo = root) {
  const git = (...args) => execFileSync('git', args, { cwd:repo, encoding:'utf8', maxBuffer:64 << 20 });
  const tracked = git('ls-files','-z').split('\0').filter(Boolean);
  const files = tracked.filter(keepRepoFile);
  const read = f => fs.readFileSync(path.join(repo,f),'utf8');
  const version = JSON.parse(read('version.json')).version;
  assertRuntimeFiles(repo);
  assertHistoryBundle(repo, new Set([...files, ...tracked.filter(f => f.startsWith('app/dist/'))]), { client: true });
  const mirrored = new Set(['frontend/dist/index.html']);
  const entry = assertBundle(files, read, version, mirrored);
  for (const file of tracked.filter(f => f.startsWith('app/startup/')).concat([...mirrored])) {
    const dest = file.replace(/^(app\/startup|frontend\/dist)\//, 'app/dist/');
    if (!tracked.includes(dest) || read(file).replaceAll('\r\n','\n') !== read(dest).replaceAll('\r\n','\n'))
      throw Error('客户端资源未同步：' + dest);
  }
  if (git('status','--porcelain','--untracked-files=normal').trim()) throw Error('发布工作树有未提交文件，禁止打包');
  runReleaseSuites(repo,tracked);
  return {version, entry, commit:git('rev-parse','HEAD').trim()};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(checkRelease());
