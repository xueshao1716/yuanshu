import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { judgeDelivery, judgeRun, extractEvidence, checkAuditedRunCompletion } from '../../engine/delivery-gate.mjs';
import { pendingPromises, pendingPromiseText, promisePaths, closePromise } from '../../engine/promises.mjs';
import { duePromises } from '../../engine/promise-runner.mjs';
import { duePromises as brief } from '../../engine/morning-brief.mjs';
import { createTimeEngine } from '../../engine/time-engine.mjs';
import * as intake from '../../engine/feedback-intake.mjs';

test('质量中心只返回异常状态，不带邮箱地址、原文和凭据', t => {
  const root = workspace(t);
  const dir = path.join(root,'feedback');
  assert.deepEqual(intake.intakeAlerts(root),[]);
  fs.mkdirSync(dir);
  const file = path.join(dir,'sync-status.json');
  fs.writeFileSync(file,JSON.stringify({
    mail:{ok:false,at:Date.now(),error:'private'},cloud:{ok:true,at:1},secret:'private',
  }));
  assert.deepEqual(intake.intakeAlerts(root),['mail-failed','cloud-stale']);
  fs.writeFileSync(file,'{');
  assert.deepEqual(intake.intakeAlerts(root),['unknown']);
  fs.writeFileSync(file,JSON.stringify({mail:{ok:true,at:Date.now()}}));
  assert.deepEqual(intake.intakeAlerts(root),[]);
  intake.enqueueFeedback(root,'mail','sample',{type:'bug',title:'测试',detail:'样本'});
  assert.deepEqual(intake.intakeAlerts(root,Date.now()+6*60000),['queue']);
  intake.importIntake(root,{add:()=>({item:{id:'1'}})});
  assert.deepEqual(intake.intakeAlerts(root,Date.now()+6*60000),[]);
});

function workspace(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-reliability-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
function events(...checks) {
  return [['edit', {path:'src/a.mjs'}], ...checks.map(([command, error]) => ['bash', {command}, error])]
    .flatMap(([tool, args, error], i) => [
      {phase:'before', at:2*i+1, tool, argsPreview:JSON.stringify(args)},
      {phase:'after', at:2*i+2, tool, ok:!error, error},
    ]).map(row => ({...row, runId:'job'}));
}
const verify = 'node --test tests/unit/a.test.mjs';
test('真实入口保留严格模式和外部阻塞，搜索结果不能作为测试回执', () => {
  const rows = events();
  assert.equal(judgeRun({rows,runId:'job',verified:['src/a.mjs'],strictness:'strict'}).verdict,'RED');
  assert.equal(judgeRun({rows:events([verify]),runId:'job',blockers:['等待验收']}).verdict,'YELLOW');
  const search = events(['rg "node --test"']);
  search.at(-1).resultPreview = '48 passed';
  assert.equal(judgeDelivery({rows:search}).verdict,'RED');
  assert.equal(checkAuditedRunCompletion(search,'job').complete,false);
});
test('同一次验证必须在同一轮次内重试，Windows 路径可准确识别', () => {
  const rows=events([verify,'exit 1'],[verify]);
  for (const row of rows.slice(-2)) row.runId='other';
  assert.equal(judgeDelivery({rows}).verdict,'RED');
  const win=events(['node --check "D:\\demo\\src\\a.mjs"']);
  win[0].argsPreview=JSON.stringify({path:'D:\\demo\\src\\a.mjs'});
  assert.equal(judgeDelivery({rows:win}).verdict,'GREEN');
});
test('验证重试仅解除同一条失败，保留审计证据', () => {
  const rows = events([verify,'exit 1'],[verify]);
  assert.equal(extractEvidence(rows).failures.length, 1);
  assert.equal(judgeDelivery({rows}).verdict, 'GREEN');
  const other = events(['npm run lint','exit 1'],[verify]);
  assert.equal(judgeDelivery({rows:other}).verdict, 'RED');
  assert.equal(checkAuditedRunCompletion(other,'job').complete, false);
  assert.equal(judgeDelivery({rows:events([verify],[verify,'failed'])}).verdict, 'RED');
});
test('单文件验证只能覆盖相应改动，两处交付判定一致', () => {
  for (const cmd of ['node --check other/a.mjs','node --check b.js','node --test tests/b.test.mjs']) {
    const rows = events([cmd]);
    assert.deepEqual(judgeDelivery({rows}).uncovered, ['src/a.mjs']);
    assert.equal(checkAuditedRunCompletion(rows,'job').complete, false);
  }
  for (const cmd of ['node --check "src/a.mjs"',verify,'npm run build']) {
    assert.equal(judgeDelivery({rows:events([cmd])}).verdict, 'GREEN');
  }
});
test('简单搜索无匹配不阻塞，保留真实错误和复合命令失败', () => {
  for (const [cmd,error,expected] of [
    ['rg missing','(无输出)\n[退出码 1]','GREEN'],
    ['rg missing','[退出码 1]','GREEN'],['grep missing file','exit code 1','GREEN'],
    ['rg missing','[退出码 2]','RED'],['rg missing && npm test','exit 1','RED'],
    ['rg missing','permission denied\n[退出码 1]','RED'],
  ]) assert.equal(judgeDelivery({rows:events([cmd,error],[verify])}).verdict,expected,cmd);
});

test('账本只读合并，保留孤立项，用户事项优先，销账后重复项不再触发', t => {
  const root = workspace(t);
  const {dir,file} = promisePaths(root);
  fs.mkdirSync(dir,{recursive:true});
  const now = new Date();
  const due = new Date(+now-1000).toISOString();
  const entries = [
    {id:'r',kind:'fix'}, {id:'r2',kind:'fix',dupeOf:'r'}, {id:'s',kind:'fix'},
    {id:'r3',kind:'fix',dupeOf:'r',status:'kept'},
    {id:'u',due}, {id:'u2',dupeOf:'u',due}, {id:'u3',dupeOf:'u2',due},
    {id:'old',status:'expired'}, {id:'x',dupeOf:'old'}, {id:'y',dupeOf:'old'},
    {id:'loop',dupeOf:'loop2'}, {id:'loop2',dupeOf:'loop'},
    {id:'lost',dupeOf:'missing'},
  ].map(p=>({at:due,status:'pending',text:p.id,...p}));
  fs.writeFileSync(file,JSON.stringify(entries));
  const ids = pendingPromises(root).map(p=>p.id);
  assert.equal(ids.length,6);
  assert.equal(ids[0],'u');
  assert.ok(ids.includes('lost') && ids.includes('x') && ids.includes('loop'));
  assert.equal(brief(root).pending,6);
  assert.equal(pendingPromiseText(root).match(/系统判定/g)?.length || 0,0);
  assert.deepEqual(duePromises({wsRoot:root,now}).map(p=>p.id),['u']);
  assert.equal(fs.readFileSync(file,'utf8'),JSON.stringify(entries));
  assert.equal(closePromise(root,'u',{status:'kept',evidence:'交付回执'}).ok,true);
  assert.deepEqual(duePromises({wsRoot:root,now}),[]);
  assert.equal(brief(root).pending,5);
});

test('修复事项可单独查，普通聊天不注入系统修复', t => {
  const root = workspace(t);
  const {dir,file} = promisePaths(root);
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(file,JSON.stringify([{id:'fix',kind:'fix',text:'排查问题',status:'pending'}]));
  assert.equal(pendingPromiseText(root,{includeFixes:false}),'');
  assert.equal(pendingPromises(root).length,1);
});

test('晚报自动兜底只在当天正报已送达时静默，手动重跑始终可用', async t => {
  const root = workspace(t);
  for (const [status,day,trigger,skip] of [['sent',0,'schedule',true],['failed',0,'schedule',false],
    ['unconfirmed',0,'schedule',false],['sent',1,'schedule',false],['sent',0,'manual',false]]) {
    const calls = [], notices = [];
    const engine = createTimeEngine(task=>{calls.push(task.id);return '补发';},{
      file:path.join(root,'tasks.json'), onTaskFinished:task=>{ notices.push(task); },
    });
    const add = label => engine.register({at:'00:00',label,prompt:label,notify:true}).id;
    const primary = add('晚报');
    engine.pause(primary);
    const started = new Date();
    started.setDate(started.getDate()-day);
    engine.find(primary).history.push({startedAt:+started,trigger,status:'ok',delivery:{status}});
    const backup = add('晚报补发兜底');
    engine.find(backup).created = '2020-01-01';
    await engine.check();
    await engine.check();
    assert.equal(calls.length,skip ? 0 : 1);
    assert.deepEqual(notices.map(n=>n.notify),[!skip]);
    const row = engine.find(backup).history[0];
    if (skip) {
      assert.match(row.result,/已送达/);
      assert.equal(row.delivery,undefined);
    }
    await engine.runNow(backup);
    assert.equal(notices.at(-1).notify,true);
    assert.equal(calls.length,skip ? 1 : 2);
  }
});
