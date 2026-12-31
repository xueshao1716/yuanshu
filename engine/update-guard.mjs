import fs from 'node:fs';
import path from 'node:path';
import { BUILD_INFO, readBuildInfo } from './install-update.mjs';
import * as rollback from './update-rollback-state.mjs';
import { isImportant } from './auto-update.mjs';

export const updateLock = { busy: false };

export async function cleanSource(root, git) {
  const state = await git(['status', '--porcelain', '--untracked-files=normal', '-z']);
  if (!state.ok) throw Error('无法核实工作区状态，已停止更新: ' + state.err);
  // 只接受未跟踪的、格式可信的旧版元数据；不能放行同名受跟踪改动。
  for (const row of state.out.split('\0').filter(Boolean)) {
    if (row === '?? .yuanshu-update-state.json' && rollback.validLegacyState(root)) continue;
    if (row === '?? ' + BUILD_INFO && fs.lstatSync(path.join(root, BUILD_INFO)).isFile()
      && /^[a-f0-9]{40}$/.test(readBuildInfo(root)?.commit || '')) continue;
    throw Error('存在本地改动或未跟踪文件，已停止更新，请先备份并核对。');
  }
}

export async function revision(git, ref) {
  const result = await git(['rev-parse','--verify',ref]);
  const sha = result.out?.trim();
  if (!result.ok || !/^[a-f0-9]{40}$/.test(sha)) throw Error('无法核实更新提交：' + ref);
  return sha;
}

export function createGuard({root, kind, git, body, preflight, verify, record,
  discard = rollback.discardFailedUpdate, confirm = rollback.confirmUpdate}) {
  let snapshot, target, anchor;
  return {
    async before(sha) {
      target = sha;
      const previousSha = await revision(git, 'HEAD');
      if (body?.expectedSha && (!/^[a-f0-9]{7,40}$/.test(body.expectedSha) || !sha.startsWith(body.expectedSha)))
        throw Error('远端版本已变化，请重新检测并确认。');
      if (body?.automatic) {
        if (!body.expectedSha || kind !== 'install') throw Error('只能自动安装已核实的安装版更新');
        const meta = await git(['show', sha + ':version.json']);
        const local = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
        if (!meta.ok || isImportant(local.version, JSON.parse(meta.out))) throw Error('此版本需要人工确认');
      }
      snapshot = await preflight({root,kind,git,target});
      if (kind === 'source') await cleanSource(root,git);
      if (await revision(git,'HEAD') !== previousSha) throw Error('核验期间本地提交发生变化');
      if (previousSha !== target) {
        anchor = record(root, undefined, {kind,previousSha,targetSha:target});
        if (!anchor) throw Error('无法留存回滚锚点，请先核对上次更新或回滚');
      } else if (rollback.readUpdateState(root)?.pending) {
        anchor = rollback.readUpdateState(root);
      }
    },
    async merge() {
      const result = await git(['merge','--ff-only','--no-overwrite-ignore',target]);
      if (!result.ok && anchor && !discard(root,anchor))
        throw Error('快进失败且无法确认回滚记录，请核对当前提交和留档。');
      return result;
    },
    complete() {
      if (anchor && !confirm(root,target)) throw Error('无法确认更新留档，请核对或回滚');
    },
    async after() {
      if (await revision(git,'HEAD') !== target) throw Error('更新后提交与目标不符');
      await verify({root,kind,git,target,snapshot});
      if (kind === 'source') await cleanSource(root,git);
    },
  };
}
