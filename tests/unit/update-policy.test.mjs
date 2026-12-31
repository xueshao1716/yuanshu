import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as install from '../../engine/install-update.mjs';
import { createUpdateHandler } from '../../engine/online-update.mjs';
import { createAutoUpdater } from '../../engine/auto-update.mjs';

function setup(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-policy-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const put = (file, content = '{}') => {
    fs.mkdirSync(path.dirname(path.join(root,file)), { recursive: true });
    fs.writeFileSync(path.join(root,file), content);
  };
  const git = (...args) => execFileSync('git', args, {cwd:root,windowsHide:true,stdio:'pipe'});
  for (const f of ['server.mjs','version.json','package.json','package-lock.json','frontend/dist/index.html','engine/install-update.mjs']) put(f);
  put('version.json','{"version":"3.18.3"}');
  install.writeBuildInfo(root,'a'.repeat(40));
  return {root,put,git};
}
test('完整 main 盖章仍是源码；切换开发分支及链接工作树不得应用更新', t => {
  const {root,put,git} = setup(t);
  git('init','-q','-b','main');
  for (const f of ['frontend/package.json','frontend/src/App.tsx','installer/build.mjs','AGENTS.md','tests/a']) put(f);
  assert.equal(install.isInstalledApp(root),false);
  assert.equal(install.classifyUpdateRoot(root),'source');
  git('symbolic-ref','HEAD','refs/heads/dev');
  assert.equal(install.classifyUpdateRoot(root),'development');
  fs.renameSync(path.join(root,'.git'),path.join(root,'metadata'));
  put('.git','gitdir: ./metadata');
  assert.equal(install.classifyUpdateRoot(root),'development');
});
test('真安装版首次与稀疏更新；不完整、混合、普通 Git 和无效章均拒绝', t => {
  const {root,put,git} = setup(t);
  const kind = () => install.classifyUpdateRoot(root);
  assert.equal(kind(),'install');
  git('init','-q','-b','main');
  assert.equal(kind(),'unknown');
  git('config','core.sparseCheckout','true');
  put('.git/info/sparse-checkout',install.sparsePatterns());
  assert.equal(kind(),'install');
  put('frontend/package.json');
  assert.equal(kind(),'unknown');
  put(install.BUILD_INFO,'true');
  assert.equal(install.isInstalledApp(root),false);
});
test('自动检查照常进行，源码不排队、不安装；等待期间变为源码也停止', async () => {
  let kind='source', checks=0, installs=0, idle=true;
  const updater = createAutoUpdater({env:{},check:async()=>{checks++;return {ok:true,relation:'behind',important:false}},
    apply:async()=>{installs++;return {ok:true}},isIdle:()=>idle, classify:()=>kind});
  assert.equal((await updater.tick()).skipped,'manual');
  assert.equal(checks,1);
  kind='install'; idle=false;
  assert.equal((await updater.tick()).skipped,'not-idle');
  kind='source'; idle=true;
  assert.equal((await updater.tick()).skipped,'manual');
  assert.equal(updater.pending,null);
  assert.equal(installs,0);
});
test('未知、开发和自动调用源码入口在首条命令前拒绝', async t => {
  const {root}=setup(t);
  for (const kind of ['unknown','development','source']) {
    let calls=0;
    const handle=createUpdateHandler({root,classify:()=>kind,execute:async()=>{calls++; throw Error('禁止命令')}});
    const res={writeHead(code){this.code=code},end(){}};
    await handle(res,{automatic:true});
    assert.equal(res.code,409);
    assert.equal(calls,0);
  }
});
test('界面区分等待人工重启和服务已经重启', () => {
  for (const f of ['components/shell/UpdateNotice.tsx','pages/System.tsx']) {
    const src=fs.readFileSync(new URL('../../frontend/src/'+f,import.meta.url),'utf8');
    assert.ok(src.includes('restartScheduled === false'),f);
    assert.ok(src.includes('manualOnly'),f);
    assert.ok(src.includes('waitForRestart('),f);
  }
  const check = fs.readFileSync(new URL('../../frontend/src/lib/update-health.ts',import.meta.url),'utf8');
  for (const hint of ['/api/health', 'health.boot !== previous.boot','health.instance === previous.instance', 'health.version === expected'])
    assert.ok(check.includes(hint),hint);
});

test('界面在远端检测失败时也保留回滚，未验收版本允许补装', () => {
  const src = fs.readFileSync(new URL('../../frontend/src/pages/System.tsx',import.meta.url),'utf8');
  assert.ok(src.includes('update?.pendingUpdate'));
  assert.ok(src.includes('继续核验'));
  assert.ok(src.indexOf('onClick={rollbackUpdate}') > src.indexOf('重新检测'));
});
