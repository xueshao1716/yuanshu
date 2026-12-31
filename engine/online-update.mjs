// Online update orchestration; command execution is injectable for isolated verification.
import path from 'node:path';
import { execFile } from 'node:child_process';
import { json } from './http-utils.mjs';
import { classifyUpdateRoot, readBuildInfo, writeBuildInfo, updateInstalledApp } from './install-update.mjs';
import { createUpdateRestart } from './update-restart.mjs';
import { cleanSource, createGuard, revision, updateLock } from './update-guard.mjs';
import { recordPreUpdate } from './update-rollback-state.mjs';

const GIT_NO_PROXY = ['-c', 'http.proxy=', '-c', 'https.proxy='];
function execute(file, args, options) {
  return new Promise(resolve => {
    execFile(file, args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, ...options }, (error, stdout, stderr) => {
      resolve({ ok: !error, out: String(stdout || '').trimEnd(),
        err: error ? String(stderr || error.message).trim().slice(-500) : '' });
    });
  });
}

export function createUpdateHandler({ root, platform = process.platform, execute: run = execute,
  scheduleRestart, updateSources, classify = classifyUpdateRoot, lock = updateLock,
  record = recordPreUpdate, confirm, discard,
  preflight = async ctx => (await import('./update-inventory.mjs')).preflight(ctx),
  verify = async ctx => (await import('./update-inventory.mjs')).verify(ctx),
}) {
  const git = args => run('git', ['-C', root, ...GIT_NO_PROXY, ...args], { cwd: root, timeout: 60000, windowsHide: true });
  const npm = (args, cwd) => run(platform === 'win32' ? 'cmd.exe' : 'npm',
    platform === 'win32' ? ['/d', '/s', '/c', 'npm ' + args.join(' ')] : args,
    { cwd, timeout: 300000, windowsHide: true });

  return async function handleUpdateApply(res, body) {
    if (lock.busy) return json(res, 409, { error: '已有更新或回滚进行中，请勿重复操作' });
    lock.busy = true;
    let restartScheduled = false, codeUpdated = false, stage = 'preflight';
    const reject = (error, status = 409) => json(res, status, {stage, codeUpdated, restartScheduled:false, error});
    try {
      const kind = classify(root);
      if (!['source','install'].includes(kind)) return reject('开发工作树或目录形态无法确认，已禁止在线更新');
      if (body?.automatic && kind !== 'install') return reject('源码版仅自动检测，请手动确认更新。');
      const guard = createGuard({root,kind,git,body,preflight,verify,record,confirm,discard});
      let message;
      if (kind === 'install') {
        const r = await updateInstalledApp({ root, git, npm, guard, sources:updateSources });
        if (!r.ok) {
          stage = r.stage;
          codeUpdated = !!r.codeUpdated;
          return reject(r.error, stage === 'fetch' ? 502 : stage === 'preflight' ? 409 : 500);
        }
        codeUpdated = true;
        message = '程序已更新，来源 ' + new URL(r.source).hostname;
      } else {
        await cleanSource(root, git);
        const stamped = !!readBuildInfo(root);
        stage = 'fetch';
        const fetched = await git(['fetch', 'origin', 'main']);
        if (!fetched.ok) return reject('fetch 失败: ' + fetched.err,500);
        stage = 'preflight';
        const target = await revision(git, 'FETCH_HEAD');
        const ancestor = await git(['merge-base','--is-ancestor','HEAD',target]);
        if (!ancestor.ok) return reject('无法证明是快进更新，已保留本地提交。' + (ancestor.err || ''));
        await guard.before(target);
        stage = 'checkout';
        const merged = await guard.merge();
        if (!merged.ok) return reject('无法快进更新，已保留本地提交。' + merged.err);
        codeUpdated = true;
        stage = 'dependencies';
        // 不用 ci 清空运行中依赖。保留开发工具和已提交的锁文件。
        for (const [label, cwd] of [['服务端', root], ['前端', path.join(root, 'frontend')], ['MCP',path.join(root,'mcp-server')]]) {
          const installed = await npm(['install','--no-save','--no-audit','--no-fund','--include=dev'],cwd);
          if (!installed.ok) return reject(label + '依赖安装失败，源码已拉取但未重启，请修复或回滚: ' + installed.err,500);
        }
        if (body?.engine) {
          const engine = await npm(['install','-g','@earendil-works/pi-coding-agent@latest'],root);
          if (!engine.ok) return reject('引擎升级失败，未重启: ' + engine.err,500);
        }
        stage = 'verify';
        await guard.after();
        stage = 'stamp';
        if (stamped && !writeBuildInfo(root,target).ok) return reject('构建标记更新失败，未重启，请核对或回滚',500);
        message = '源码及依赖已更新';
      }
      stage = 'archive';
      guard.complete();
      stage = 'restart';
      const restart = scheduleRestart ?? createUpdateRestart({root,kind,log:console.log,onCancel:()=>{lock.busy=false}});
      restartScheduled = (await restart()) === true;
      return json(res, 200, {ok:true, codeUpdated, restartScheduled, version:readBuildInfo(root)?.version,
        message: message + (restartScheduled ? '，已安排服务重启。' : '，尚未重启。请按原启动方式手动重启服务后核对版本。')});
    } catch (error) {
      return reject('更新失败，未安排重启: ' + String(error?.message || error) +
        (codeUpdated ? '；代码已更新，请核对或回滚。' : ''), stage === 'preflight' ? 409 : 500);
    } finally {
      if (!restartScheduled) lock.busy = false;
    }
  };
}
