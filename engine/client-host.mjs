import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { fingerprint, outputFile } from './client-evidence.mjs';

const source = fileURLToPath(new URL('../', import.meta.url));
const regressions = ['mobile-continuity', 'app-update-download', 'auto-update', 'app-release'];
const execute = promisify(execFile);

// The adapter's declarations are necessary but not sufficient for Android.
// Verify the final bytes against an independently configured certificate.
async function verifyAndroid(job, proof, root, options) {
  const fail = key => ({ ...proof, checks: { ...proof.checks, [key]: false } });
  if (!/^[a-f0-9]{64}$/i.test(options().env.YUANSHU_APK_SIGNER_SHA256 || '')) return fail('signature');
  if (job.file !== outputFile(root, job.runId, 'android') || job.digest !== proof.digest
      || await fingerprint(job.file, options().signal) !== job.digest) throw Error('安卓包已变化');
  const ps = path.join(options().env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  try {
    const { stdout } = await execute(ps, ['-NoProfile', '-NonInteractive', '-File',
      path.join(source, 'scripts', 'verify-android-apk.ps1'), '-Apk', job.file, '-Version', job.version], options());
    if (!stdout.includes('APK ' + job.version + ' capability check passed (unsigned=False)')) return fail('signature');
  } catch (error) {
    if (error.name === 'AbortError' || error.killed) throw error;
    if (/Missing mobile capabilities/.test(error.stderr)) return fail('nativeCapabilities');
    return fail('signature');
  }
  try {
    await execute(process.execPath, ['--test', ...regressions.map(name => 'tests/unit/' + name + '.test.mjs')], options());
  } catch (error) {
    if (error.name === 'AbortError' || error.killed) throw error;
    return fail('workbench');
  }
  return proof;
}

// Deployment opt-in only. Never accept a command, script or root from chat.
// Execute the verified bytes rather than reopening a script after validation.
export function clientHost(env = process.env) {
  const root = env.YUANSHU_CLIENT_OUTPUT;
  const adapter = env.YUANSHU_CLIENT_ADAPTER;
  const pinned = env.YUANSHU_CLIENT_ADAPTER_SHA256;
  return { root, async run(job, { signal, deadline } = {}) {
    if (!adapter || !pinned || !root) return null;
    if (!path.isAbsolute(adapter) || !fs.lstatSync(adapter).isFile() || fs.statSync(adapter).size > 12000)
      throw Error('构建适配器路径或体积无效');
    const script = fs.readFileSync(adapter);
    if (createHash('sha256').update(script).digest('hex') !== pinned) throw Error('构建适配器指纹不匹配');
    const end = Math.min(Date.now() + 1800000, deadline ?? Infinity);
    const childEnv = Object.fromEntries(Object.entries(env).filter(([k]) =>
      /^(?:path|pathext|systemroot|windir|temp|tmp|userprofile|home|android_home|java_home|yuanshu_apk_signer_sha256)$/i.test(k)));
    function options() {
      const timeout = end - Date.now();
      if (timeout <= 0) throw Error('已到执行时限');
      return { cwd: source, signal, timeout, windowsHide: true, maxBuffer: 65536, env: childEnv };
    }
    const { stdout } = await execute(process.execPath,
      ['--input-type=module', '--eval', script.toString('utf8'), '--', JSON.stringify(job)],
      { ...options(), cwd: root });
    const proof = JSON.parse(stdout);
    return proof && job.id === 'android' && job.action === 'inspect'
      ? verifyAndroid(job, proof, root, options) : proof;
  } };
}
