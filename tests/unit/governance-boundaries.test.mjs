import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as repo from '../../engine/repo-root.mjs';
import * as jobs from '../../engine/job-state.mjs';
import {checkChange} from '../../engine/self-change.mjs';
import {startSession} from '../../engine/self-change-session.mjs';
import {rollbackChange} from '../../engine/self-change-apply.mjs';
test('session and backup IDs cannot escape their directories',async()=>{
  const id = '../bad';
  const result = await startSession({wsRoot:os.tmpdir(),id,exec:async()=>assert.fail('unexpected git')});
  assert.equal(result.ok,false);
  assert.match(rollbackChange({wsRoot:os.tmpdir(),id}).error,/编号/);
});
const server = fs.readFileSync(new URL('../../server.mjs', import.meta.url),'utf8');
test('health panel separates manual evidence, reports and code routing',()=>{
  const panel=fs.readFileSync(new URL('../../frontend/src/components/panels/HealthVitalityPanel.tsx',import.meta.url),'utf8');
  for(const key of ['data.automaticCounts','data.onDemand','data.reports','data.codeRepository'])
    assert.ok(panel.includes(key),key);
});
test('self-change sessions keep verification ledgers in data root; reject path escape',()=>{
  assert.equal(checkChange({files:['engine/../server.mjs']}).ok,false);
  const session=fs.readFileSync(new URL('../../engine/self-change-session.mjs',import.meta.url),'utf8');
  assert.ok(session.includes('recordVerification(ledgerRoot'));
  assert.ok(server.includes('ledgerRoot: WS_ROOT'));
});
test('release requires governance checks',()=>{
  const script=fs.readFileSync(new URL('../../scripts/release-integrity.mjs',import.meta.url),'utf8');
  assert.ok(script.includes('governance-boundaries.test.mjs'));
});

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-boundary-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  const dirname = path.join(dir,'run'), src = path.join(dir,'dev'), wsRoot = path.join(dir,'data');
  for (const p of [dirname,src]) {
    fs.mkdirSync(path.join(p,'tests/unit'),{recursive:true});
    fs.mkdirSync(path.join(p,'frontend/src'),{recursive:true});
    fs.writeFileSync(path.join(p,'server.mjs'),'');
    fs.writeFileSync(path.join(p,'version.json'),JSON.stringify({productEn:'Yuanshu',version:'3.18.6'}));
    const git = (...args)=>execFileSync('git',args,{cwd:p,windowsHide:true});
    git('init','-q');
    git('add','.');
    git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','init');
  }
  fs.mkdirSync(wsRoot);
  const resolve = (env={},data=wsRoot)=>repo.resolveRepoRoot({env,dirname,wsRoot:data});
  return {src,dirname,resolve,wsRoot};
}
test('no path guessing, including invalid or conflicting overrides',t=>{
  const {resolve,src,dirname}=fixture(t);
  assert.deepEqual(repo.candidateRepos({env:{},dirname}),[]);
  assert.equal(resolve().root,null);
  assert.equal(resolve({YUANSHU_REPO_ROOT:'relative'}).root,null);
  assert.equal(resolve({YUANSHU_REPO_ROOT:src,PI_CODE_ROOT:dirname}).root,null);
  assert.equal(resolve({YUANSHU_REPO_ROOT:dirname}).root,null);
});
test('verified separate source only, including real paths and version drift',t=>{
  const {src,resolve,dirname}=fixture(t);
  const env={YUANSHU_REPO_ROOT:src};
  assert.equal(resolve(env).root,fs.realpathSync(src));
  assert.equal(resolve({PI_CODE_ROOT:src}).root,fs.realpathSync(src));
  assert.equal(resolve(env,src).root,null);
  assert.equal(resolve(env,path.join(src,'data')).root,null);
  const alias=path.join(src,'..','alias');
  fs.symlinkSync(dirname,alias,'junction');
  assert.equal(resolve({YUANSHU_REPO_ROOT:alias}).root,null);
  fs.writeFileSync(path.join(src,'version.json'),JSON.stringify({productEn:'Yuanshu',version:'3.18.5'}));
  assert.equal(resolve(env).root,null);
});
test('server uses one guarded source, read-only periodic sync, separate ledgers',()=>{
  for(const part of ['const SELF_CHANGE_ROOT = PATCH_REPO.root','repoRoot: PATCH_REPO.root, doAutoMerge: false',
    'requiresCodeRoot(url.pathname','beginFsSnapshot({ root: SELF_CHANGE_ROOT','listProposals(WS_ROOT)',
    'recordVerification(WS_ROOT','readGoals(WS_ROOT).map','onDemand: verdict.onDemand','reportSummary(WS_ROOT'])
    assert.ok(server.includes(part),part);
});
test('disabled source consistently guards code operations but not data APIs',()=>{
  assert.equal(typeof repo.requiresCodeRoot,'function');
  for (const route of ['self-change/admit','selfchange/promote','autopatch/diff','capability/autopatch','learning/cases/run'])
    assert.equal(repo.requiresCodeRoot('/api/'+route,'POST'),true,route);
  for(const route of ['vitality','ideas/goals','learning/skill/install','selfchange/proposals','self-change/admissions','self-change/bypasses'])
    assert.equal(repo.requiresCodeRoot('/api/'+route,'GET'),false,route);
});
test('internal report counts, noise and 20-row display bound are independent',t=>{
  const {wsRoot}=fixture(t);
  const file=path.join(wsRoot,jobs.REPORT_FILE);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const now=Date.now();
  const items=[{acked:true},{ackedAt:now},{kind:'proactive',label:'没人看'}, {updatedAt:1},
    ...Array.from({length:22},(_,i)=>({id:String(i),updatedAt:now,priority:i?'normal':'high'}))];
  fs.writeFileSync(file,JSON.stringify({items}));
  assert.equal(jobs.enqueueReport(wsRoot,{kind:'proactive',id:'proactive-report:job-123',label:'仍待内部汇报'}),false);
  assert.deepEqual(jobs.reportSummary(wsRoot,{now}),{total:26,acked:2,unacked:24,excluded:1,expired:1,current:22,urgent:1});
  assert.equal(jobs.pendingReports(wsRoot,{now}).length,20);
  assert.equal(jobs.urgentReports(wsRoot,{now})[0].id,'0');
  assert.deepEqual(jobs.readReports(wsRoot),items);
});
