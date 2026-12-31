// 只回到上一次已核验更新的起点，保留当前分支，以便之后继续快进。
import { execFile } from 'node:child_process';
import { json } from './http-utils.mjs';
import { readBuildInfo, writeBuildInfo } from './install-update.mjs';
import { createUpdateRestart } from './update-restart.mjs';
import { checkHistory, checkTree, dependencyDirs } from './update-rollback-checks.mjs';
import { consumeAnchor, markRollback, readUpdateState } from './update-rollback-state.mjs';
export { statePath, readUpdateState, recordPreUpdate, validLegacyState } from './update-rollback-state.mjs';

function run(file, args, options) {
  return new Promise(resolve => {
    execFile(file, args, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, ...options }, (error, stdout, stderr) => {
      resolve({ ok: !error, out: stdout, err: error ? String(stderr || error.message).slice(-300) : '' });
    });
  });
}

export function createRollbackHandler({ root, platform = process.platform, execute = run,
  lock = { busy: false }, classify, preflight, verify, scheduleRestart = createUpdateRestart({ root }) }) {
  const git = args => execute('git', ['-C', root, '-c', 'http.proxy=', '-c', 'https.proxy=', ...args],
    { cwd: root, timeout: 60000, windowsHide: true });
  const npm = (cwd, kind) => {
    const args = ['install', '--no-save', '--no-audit', '--no-fund', kind === 'install' ? '--omit=dev' : '--include=dev'];
    return execute(platform === 'win32' ? 'cmd.exe' : 'npm',
      platform === 'win32' ? ['/d', '/s', '/c', 'npm ' + args.join(' ')] : args,
      { cwd, timeout: 300000, windowsHide: true });
  };
  return async function handleRollback(res) {
    if (lock.busy) return json(res, 409, { error: '已有更新或回滚进行中，请勿重复操作', restartScheduled: false });
    lock.busy = true;
    let restartScheduled = false, codeUpdated = false, stage = 'preflight';
    try {
      const kind = classify?.(root);
      if (!['source', 'install'].includes(kind)) throw Error('无法确认运行环境，禁止自动回滚');
      const state = readUpdateState(root);
      const target = state?.previousSha;
      const ctx = { root, kind, git, target, state };
      const head = await checkTree(ctx);
      if (head === target && state.rollbackStarted !== true) throw Error('当前已经是旧版本，没有中断的回滚可重试');
      const restoreStamp = kind === 'install' || !!readBuildInfo(root);
      const snapshot = await preflight?.(ctx);
      await checkTree(ctx, head);
      if (head !== target) {
        await checkHistory(ctx);
        markRollback(root, state);
        stage = 'checkout';
        const moved = await git(['reset', '--keep', target]);
        if (!moved.ok) throw Error('无法安全切换版本，请核对现场：' + moved.err);
      }
      codeUpdated = true;
      await checkTree(ctx, target);
      stage = 'dependencies';
      for (const dir of await dependencyDirs(ctx)) {
        const installed = await npm(dir, kind);
        if (!installed.ok) throw Error('依赖重装失败：' + installed.err);
      }
      stage = 'verify';
      await verify?.({ ...ctx, snapshot });
      await checkTree(ctx, target);
      if (restoreStamp) {
        stage = 'stamp';
        const stamp = writeBuildInfo(root, target);
        const result = readBuildInfo(root);
        if (!stamp.ok || result?.commit !== target || result.version !== state.previousVersion) throw Error('恢复安装版本标记失败');
      }
      stage = 'restart';
      restartScheduled = (await scheduleRestart()) !== false;
      stage = 'archive';
      consumeAnchor(root, state);
      const next = restartScheduled ? '已安排重启' : '请手动重启';
      return json(res, 200, { ok: true, restartScheduled, codeUpdated, version: state.previousVersion,
        message: '已回到 ' + state.previousVersion + '，' + next + '。旧版可能再次静默更新，请核对更新设置。' });
    } catch (error) {
      const next = restartScheduled ? '已安排重启，请核对留档' :
        codeUpdated ? '代码已回退，未重启，请核对后重试' : '未重启，请核对后重试';
      return json(res, stage === 'preflight' ? 409 : 500, { stage, codeUpdated, restartScheduled,
        error: '回滚失败：' + String(error?.message || error).slice(0, 320) + '；' + next });
    } finally {
      if (!restartScheduled) lock.busy = false;
    }
  };
}
