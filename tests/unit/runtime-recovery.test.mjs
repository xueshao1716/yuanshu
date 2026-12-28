import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createTimeEngine } from '../../engine/time-engine.mjs';
import { createTaskDispatch } from '../../engine/cultivation/task-dispatch.mjs';

test('培养空闲时不占共享名额，有任务才申请且在锁内重查',async()=>{
  let scans=0,acquires=0,releases=0;
  const repo={async *scan(){if(++scans===2) yield {status:'queued'}},transaction:fn=>fn()};
  const admission={acquire:async()=>{acquires++;return {id:'a'}},release:async()=>{releases++}};
  const dispatch=createTaskDispatch({repo,admission,active:new Map()});
  await dispatch();
  assert.equal(acquires,0);
  await dispatch();
  assert.deepEqual([scans,acquires,releases],[3,1,1]);
});

test('重启中断、漏跑只送站内异常，不走业务完成回调；回执落盘并跨重启去重',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gap-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'tasks.json');
  const now=new Date().toISOString();
  fs.writeFileSync(file,JSON.stringify({tasks:[
    {id:'a',type:'once',label:'日报',scheduledRun:{startedAt:now,status:'started',queueId:'q'}},
    {id:'b',type:'once',date:'2020-01-01',at:'11:00'},
    {id:'c',type:'daily',state:'paused',history:[{status:'interrupted',trigger:'schedule',queueId:'old',startedAt:Date.now()}]},
  ]}));
  let effects=0;
  const events=[];
  async function boot(){
    const engine=createTimeEngine(()=>effects++,{file,onTaskFinished:()=>effects++,onScheduleGap:async ev=>{
      events.push(ev);
      return ev.key.includes(':a:')&&events.length===1?{ok:true,id:'bad',historyFailed:true}:{ok:true,id:'saved'};
    }});
    engine.start();
    await new Promise(r=>setImmediate(r));
    engine.stop();
    return JSON.parse(fs.readFileSync(file)).tasks;
  }
  const first=await boot();
  assert.equal(events.length,2);
  assert.match(events[0].title,/日报/);
  assert.ok(events.every(x=>x.internalOnly && x.pending && x.incidentId));
  assert.notEqual(first[0].history[0].delivery?.status,'in-app');
  assert.equal(first[1].history[0].delivery.status,'in-app');
  const second=await boot();
  assert.equal(second[0].history[0].delivery.eventId,'saved');
  await boot();
  assert.equal(events.length,3);
  assert.equal(events[0].key,events[2].key);
  assert.equal(effects,0);
});
