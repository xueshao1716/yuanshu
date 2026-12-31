import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {knowledgeStorage} from '../../engine/knowledge/storage.mjs';
const now=Date.now(), old=now-9*86400000;
const base={now,admission:{state:'idle'}, cultivation:{started:true,active:0},
  knowledge:{policy:{localEnabled:true},jobs:{a:{state:'queued',createdAt:old},b:{state:'committed',updatedAt:now}}},
  backup:{createdAt:new Date(now).toISOString(),complete:true},tasks:[],duties:[]};
async function check(input) {
  const { assessRuntime }=await import('../../engine/runtime-health.mjs');
  return assessRuntime({...base,...input});
}
test('healthy progress and idle cultivation do not trigger alarms',async()=>{
  assert.deepEqual((await check({})).issues,[]);
  assert.deepEqual((await check({knowledge:{policy:{paused:true},jobs:{a:base.knowledge.jobs.a}}})).issues,[]);
});
test('reports blocked admission, stalled jobs, unavailable dispatch and old backup',async()=>{
  const x=await check({admission:null,cultivation:{started:true,lastError:'err'},backup:{createdAt:old},
    knowledge:{policy:{localEnabled:true},jobs:{a:base.knowledge.jobs.a}}});
  assert.deepEqual(x.issues.map(i=>i.code).sort(),['admission','backup','cultivation','knowledge']);
});
test('empty dream evidence is distinct from failure; unconfirmed schedule gaps stay visible',async()=>{
  const x=await check({dream:{at:now,eligible:0,ok:true},tasks:[{state:'active',history:[{status:'interrupted',trigger:'schedule',delivery:{status:'unconfirmed'}}]}]});
  assert.equal(x.dream.status,'needs-evidence');
  assert.equal(x.schedule.unconfirmed,1);
  assert.equal((await check({dream:{at:now,ok:false}})).dream.status,'error');
});
test('successful dream without eligible evidence guides real acceptance, not an alarm',async()=>{
  const x=await check({dream:{at:now,eligible:0,ok:true}});
  assert.deepEqual(x.issues,[]);
  assert.match(x.dream.hint,/进化引擎.*真实任务验收.*勾选.*验收说明.*标记合格/);
  assert.equal((await check({dream:{at:now,eligible:1,ok:true}})).dream.status,'ok');
});
test('failure and overdue supersede empty evidence, including hints persisted before restart',async()=>{
  const previous={at:old,eligible:0,ok:true,status:'needs-evidence',hint:'旧提示'};
  const overdue=await check({startedAt:old,dream:previous});
  assert.equal(overdue.dream.status,'overdue');
  assert.equal(overdue.dream.hint,undefined);
  assert.equal(overdue.issues[0].code,'dream');
  assert.match(overdue.issues[0].message,/七小时/);
  const error=await check({dream:{...previous,at:now,ok:false}});
  assert.equal(error.dream.status,'error');
  assert.equal(error.dream.hint,undefined);
  assert.equal(error.issues[0].code,'dream');
  assert.doesNotMatch(error.issues[0].message,/七小时/);
  assert.equal((await check({})).dream.status,'waiting');
});
test('shared admission writes flush the staged file',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'knowledge-flush-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const io=knowledgeStorage(dir), orig=fs.writeFileSync;
  let options;
  t.mock.method(fs,'writeFileSync',(...args)=>{options=args[2];return orig(...args)});
  io.write('background-admission.json',{v:1});
  assert.equal(options.flush,true);
});
