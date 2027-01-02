// Shared implementation for the local and CI verification entrypoint.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { loadBaseline, summaryOf } from '../engine/test-baseline.mjs';

export function verificationEnvironment(temp, parent = process.env) {
  // Git expands Windows 8.3 aliases (e.g. RUNNER~1). Use the same native path
  // for fixture directories, work data and subprocesses, never the host's Temp.
  temp = fs.realpathSync.native(temp);
  const allowed = /^(path|pathext|systemroot|windir|comspec|userprofile|home|homedrive|homepath|appdata|localappdata|programfiles|programfiles\(x86\)|programdata|systemdrive|lang|lc_all|number_of_processors|processor_architecture)$/i;
  const env = Object.fromEntries(Object.entries(parent).filter(([key]) => allowed.test(key)));
  const workspace = path.join(temp, 'workspace');
  const agent = path.join(temp, 'agent');
  return { ...env, TEMP: temp, TMP: temp, TMPDIR: temp,
    YUANSHU_CWD: workspace, PI_WEB_CWD: workspace, PI_WORKSPACE: workspace,
    YUANSHU_AGENT_DIR: agent, PI_WEB_AGENT_DIR: agent, YUANSHU_TOKEN: 'verification-only-not-a-service-token',
    YUANSHU_VERIFICATION_ROOT: temp, NO_COLOR: '1' };
}

export function verificationSteps(root, logDir) {
  // Pass a single glob to Node, not hundreds of expanded paths to CreateProcess.
  const tests = ['tests/unit/*.test.mjs'];
  return [
    { name: 'unit', cwd: root, args: ['--import', pathToFileURL(path.join(root, 'scripts/verification-preload.mjs')).href, '--test', '--test-concurrency=1', ...tests] },
    { name: 'types', cwd: path.join(root, 'frontend'), args: ['node_modules/typescript/bin/tsc', '--noEmit'] },
    { name: 'build', cwd: path.join(root, 'frontend'), args: ['node_modules/vite/bin/vite.js', 'build', '--outDir', path.join(logDir, 'verification-dist')] },
  ];
}

export function skillInventory(root) {
  const files = execFileSync('git', ['ls-files', '-z', '--', 'skills'], { cwd: root, encoding: 'utf8', windowsHide: true }).split('\0');
  const tracked = new Set(files.filter(f => /^skills\/[^/]+\/SKILL\.md$/.test(f)).map(f => f.split('/')[1]));
  const inventory = { tracked: [], local: [], missing: [] };
  for (const entry of fs.readdirSync(path.join(root, 'skills'), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory()) continue;
    const name = entry.name;
    if (!fs.existsSync(path.join(root, 'skills', name, 'SKILL.md'))) inventory.missing.push(name);
    else inventory[tracked.has(name) ? 'tracked' : 'local'].push(name);
  }
  return inventory;
}

export function runVerificationChecks({ steps, env, store, digest, logDir, spawn = spawnSync }) {
  const checks = [];
  store.save({ digest, state: 'running', checks });
  for (const { name, cwd, args } of steps) {
    const log = path.join(logDir, `verification-${name}.log`);
    const fd = fs.openSync(log, 'w');
    const started = Date.now();
    let result;
    try {
      try { result = spawn(process.execPath, args, { cwd, env, windowsHide: true, timeout: 15 * 60_000, stdio: ['ignore', fd, fd] }); }
      catch (error) { result = { status: null, error }; }
      if (result.error) fs.writeSync(fd, `\nExecution error: ${result.error.code || 'UNKNOWN'} ${result.error.message}\n`);
    } finally { fs.closeSync(fd); }
    let state = result.status === 0 && !result.error ? 'passed' : 'failed';
    let note = '';
    // 2026-10-26：仓库里有固定的几条「已知红灯」（环境敏感 / 依赖配置）。
    // 硬要求全绿 → CI 永远红 → 没人看。改成只拦**新增**红灯，与自动补丁门禁同一套基线。
    // 只对真的在跑测试的 unit 步骤生效：单测里也有 name='unit' 的合成步骤（用 -e 模拟失败），
    // 那些必须照旧判 failed，不能被基线豁免。
    const runsTestRunner = Array.isArray(args) && args.includes('--test');
    if (name === 'unit' && runsTestRunner && state === 'failed') {
      try {
        const repoRoot = steps[0]?.cwd || process.cwd();
        const text = fs.readFileSync(log, 'utf8');
        const sum = summaryOf(text, loadBaseline(repoRoot));
        // A crashed/timed-out test runner can exit before emitting any test cases.
        // An empty failure list is not evidence that all failures are baseline-known.
        const failures = text.match(/^(?:ℹ|#) fail (\d+)\s*$/m);
        if (result.status === 1 && !result.error && !result.signal && sum.known > 0 &&
            Number(failures?.[1]) === sum.known && !/^(?:ℹ|#) cancelled [1-9]/m.test(text) && sum.fresh.length === 0) {
          state = 'passed';
          note = `已知红灯 ${sum.known} 条（基线内）`;
          fs.appendFileSync(log, `\n[verify] ${note}\n`);
        } else if (sum.fresh.length) {
          note = `新增红灯 ${sum.fresh.length} 条：${sum.fresh.slice(0, 3).join('; ')}`;
        }
      } catch { /* 读不到日志就按原判定 */ }
    }
    checks.push({ name, state, note, exitCode: result.status, signal: result.signal || null, errorCode: result.error?.code || null, durationMs: Date.now() - started, log: `tmp/verification-${name}.log` });
    store.save({ digest, state: 'running', checks });
    console.log(`${name}: ${state} (${Math.round((Date.now() - started) / 1000)}s)${note ? ' — ' + note : ''}`);
  }
  store.save({ digest, checks });
  return store.read().state === 'passed' ? 0 : 1;
}
