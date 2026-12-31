import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { keepRepoFile, assertRuntimeFiles } from '../engine/install-update.mjs';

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

export function assertBananaReport(tap) {
  const counts = Object.fromEntries([...tap.matchAll(/^# (tests|pass|fail|cancelled|skipped|todo) (\d+)\r?$/gm)]
    .map(([, key, count]) => [key, Number(count)]));
  if (!(counts.tests >= 6 && counts.pass === counts.tests &&
    ['fail','cancelled','skipped','todo'].every(key => counts[key] === 0)))
    throw Error('Banana 绘图回归不完整，禁止打包');
}

export function checkRelease(repo = root) {
  const git = (...args) => execFileSync('git', args, { cwd:repo, encoding:'utf8', maxBuffer:64 << 20 });
  const tracked = git('ls-files','-z').split('\0').filter(Boolean);
  const files = tracked.filter(keepRepoFile);
  const read = f => fs.readFileSync(path.join(repo,f),'utf8');
  const version = JSON.parse(read('version.json')).version;
  assertRuntimeFiles(repo);
  const mirrored = new Set(['frontend/dist/index.html']);
  const entry = assertBundle(files, read, version, mirrored);
  for (const file of tracked.filter(f => f.startsWith('app/startup/')).concat([...mirrored])) {
    const dest = file.replace(/^(app\/startup|frontend\/dist)\//, 'app/dist/');
    if (!tracked.includes(dest) || read(file).replaceAll('\r\n','\n') !== read(dest).replaceAll('\r\n','\n'))
      throw Error('客户端资源未同步：' + dest);
  }
  if (git('status','--porcelain','--untracked-files=normal').trim()) throw Error('发布工作树有未提交文件，禁止打包');
  const suite = 'tests/unit/banana-routing.test.mjs';
  if (!tracked.includes(suite)) throw Error('缺少 Banana 绘图回归，禁止打包');
  const report = execFileSync(process.execPath, ['--test','--test-reporter=tap',suite],
    {cwd:repo, encoding:'utf8', windowsHide:true, timeout:30000});
  assertBananaReport(report);
  const governance = [
    'governance-boundaries.test.mjs', 'idea-goals.test.mjs', 'autopatch-track.test.mjs',
    'vitality.test.mjs', 'runtime-health.test.mjs', 'admission-bypass.test.mjs',
  ];
  for (const name of governance) {
    const file = 'tests/unit/' + name;
    if (!tracked.includes(file)) throw Error('缺少治理回归：' + file);
    const tap = execFileSync(process.execPath, ['--test','--test-reporter=tap',file],
      {cwd:repo, encoding:'utf8', windowsHide:true, timeout:60000});
    if (!/^# pass [1-9]\d*\s*$/m.test(tap) || !['fail','cancelled','skipped','todo'].every(
      key => new RegExp('^# ' + key + ' 0\\s*$', 'm').test(tap)))
      throw Error('治理回归不完整：' + file);
  }
  return {version, entry, commit:git('rev-parse','HEAD').trim()};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(checkRelease());
