import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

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
    const timeout = Math.min(1800000, (deadline || Date.now() + 1800000) - Date.now());
    if (timeout <= 0) throw Error('已到执行时限');
    const { stdout } = await promisify(execFile)(process.execPath,
      ['--input-type=module', '--eval', script.toString('utf8'), '--', JSON.stringify(job)],
      { cwd: root, signal, timeout, windowsHide: true, maxBuffer: 65536,
        env: Object.fromEntries(Object.entries(env).filter(([k]) =>
          /^(?:path|pathext|systemroot|windir|temp|tmp|userprofile|home|android_home|java_home|yuanshu_apk_signer_sha256)$/i.test(k))) });
    return JSON.parse(stdout);
  } };
}
