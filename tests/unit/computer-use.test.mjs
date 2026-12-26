import test from 'node:test';
import assert from 'node:assert/strict';
import { createComputerUse } from '../../engine/computer-use/controller.mjs';
import { createComputerRoutes } from '../../engine/computer-use/routes.mjs';
import { computerTool, createPiComputerTool } from '../../engine/computer-use/tools.mjs';
import registry from '../../engine/tools/confirm-registry.mjs';
import { approveStep } from '../helpers/approve-computer-step.mjs';

const tick = () => new Promise(resolve => setImmediate(resolve));

function fixture() {
  let now = 1000, changed = false;
  const calls = [], pushes = [];
  const window = { handle:'100', pid:10, started:'start', title:'Fixture', process:'notepad', foreground:true };
  const adapter = { supported:true, windows:async()=>[window], foreground:async()=>window,
    observe:async()=>({window, elements:[{id:'1.2',name:changed?'Changed':'Body',type:'Edit',value:'before',actions:['type','click']}] }),
    act:async(args)=>{calls.push(args); return {ok:true};} };
  const service = createComputerUse({adapter,registry,now:()=>now,sessionExists:s=>s==='s1'||s==='s2',push:(sid,type,data)=>pushes.push({sid,type,data}),log:()=>{}});
  return {service,adapter,calls,pushes,window,change:()=>{changed=true;},advance:()=>{now+=7300000;},async enable(opts={}){ await service.grant({sessionId:'s1',...opts});return service.observe('s1');}};
}
function cleanup(t, f) {
  t.after(() => { try { f.service.stop(); } catch {} try { registry.cancelAll('s1'); registry.cancelAll('s2'); } catch {} });
}

test('stop invalidates displayed window candidates and window requests already in flight',async t=>{
  const f=fixture(); cleanup(t,f);
  const list=await f.service.windows();
  await f.service.grant({sessionId:'s1'});
  f.service.stop();
  await f.service.grant({sessionId:'s1'});
  // 旧列表的短 id 在停止/重新授权后失效（不会悄悄指向新的窗口列表）
  await assert.rejects(()=>f.service.observe('s1',{window:list[0].id}),/过期|不存在/);
  let finish;f.adapter.windows=()=>new Promise(resolve=>{finish=resolve;});
  const job=f.service.windows();const rejected=assert.rejects(job,/停止|变化/);
  f.service.stop();finish([{title:'late',process:'notepad'}]);await rejected;
  assert.equal(f.service.status().enabled,false);
});

test('fresh native observations ignore JSON object key order but not content',async t=>{
  const f=fixture(); cleanup(t,f); const seen=await f.enable();
  const original=f.adapter.observe;
  f.adapter.observe=async(...args)=>{const r=await original(...args);return {elements:r.elements.map(e=>({actions:e.actions,value:e.value,type:e.type,name:e.name,id:e.id})),window:r.window};};
  const job=f.service.act('s1',{action:'click',observationId:seen.observationId,elementId:'1.2'});
  await tick();
  registry.settle('s1',registry.list().find(x=>x.toolName==='computer-use').id,true);
  await job;assert.equal(f.calls.length,1);
});

test('invalid session never reaches the session lookup',async t=>{
  const service=createComputerUse({adapter:{supported:true},registry,sessionExists:()=>{throw new Error('unsafe lookup');}});
  t.after(()=>{try{registry.cancelAll('s1');}catch{}});
  await assert.rejects(()=>service.grant({sessionId:{id:'forged'}}),/请选择有效会话/);
  await assert.rejects(()=>service.observe({id:'forged'}),/请选择有效会话/);
});
test('desktop defaults off and cannot be enabled by tool arguments',async t=>{
  const f=fixture(); cleanup(t,f); assert.equal(f.service.status().enabled,false);
  assert.equal('window' in (f.service.status().grant || {}),false);
  const result=await computerTool(f.service,{action:'grant',sessionId:'s1'},{sessionId:'s1'}); assert.equal(result.isError,true);
  assert.equal(f.service.status().enabled,false);
  assert.equal(f.pushes.length,0);
});
test('session-level grant binds a live session, has no window, and expiry re-asks for authorization',async t=>{
  const f=fixture(); cleanup(t,f);const seen=await f.enable(); assert.ok(seen.observationId);
  const st=f.service.status();
  assert.equal(st.grant.scope,'desktop');
  assert.equal('window' in st.grant,false);
  assert.equal(seen.window.title,'Fixture');
  await assert.rejects(()=>f.service.observe('nosuch'),/请选择有效会话/);
  f.advance();
  assert.equal(f.service.status().enabled,false);
  // 过期后不是硬报错，而是重新弹一张授权卡；拒绝则未授权、不执行。
  const job=f.service.observe('s1');
  await tick();
  const card=[...f.pushes].reverse().find(p=>p.type==='confirm');
  assert.equal(card?.data?.toolName,'computer-grant');
  registry.settle('s1',card.data.id,false);
  await assert.rejects(job,err=>/未授权/.test(err.message)&&/拒绝/.test(err.message));
  assert.equal(f.service.status().enabled,false);
});

test('desktop mutation needs approval; consumes observation and rejects replay',async t=>{
  const f=fixture(); cleanup(t,f); const seen=await f.enable();
  const job=f.service.act('s1',{action:'type',observationId:seen.observationId,elementId:'1.2',text:'hello'});
  await tick();assert.equal(f.calls.length,0);
  const pending=registry.list().find(x=>x.toolName==='computer-use');assert.ok(pending.reason.includes('hello'));
  await assert.rejects(()=>f.service.act('s1',{action:'click',observationId:seen.observationId,elementId:'1.2'}),/等待|进行/);
  registry.settle('s1',pending.id,true);await job;assert.equal(f.calls.length,1);
  await assert.rejects(()=>f.service.act('s1',{action:'click',observationId:seen.observationId,elementId:'1.2'}),/观察/);
});
test('denied, cancelled and stale actions never reach desktop adapter',async t=>{
  for(const mode of ['reject','stop','stale','abort']){
    const f=fixture(); cleanup(t,f); const seen=await f.enable(), ctrl=new AbortController();
    const job=f.service.act('s1',{action:'click',observationId:seen.observationId,elementId:'1.2'},{signal:ctrl.signal});
    const check=assert.rejects(job);await tick();
    const p=registry.list().find(x=>x.toolName==='computer-use');
    if(mode==='stop') f.service.stop();
    else if(mode==='abort') ctrl.abort();
    else {if(mode==='stale') f.change();registry.settle('s1',p.id,mode==='stale');}
    await check;assert.equal(f.calls.length,0);assert.equal(registry.list().filter(x=>x.toolName==='computer-use').length,0);
  }
});
test('放权：滚动不弹确认；授权时选免逐步确认仍确认点击（仍比对窗口）',async t=>{
  const f=fixture(); cleanup(t,f); const seen=await f.enable({trust:true});
  assert.equal(f.service.status().grant.trust,true);
  await approveStep(f.service.act('s1',{action:'click',observationId:seen.observationId,elementId:'1.2'}));
  assert.equal(f.calls.length,1);
  assert.equal(registry.list().filter(x=>x.toolName==='computer-use').length,0);
  const again=await f.service.observe('s1'); f.change();
  await assert.rejects(()=>approveStep(f.service.act('s1',{action:'click',observationId:again.observationId,elementId:'1.2'})),/变化/);
  const g=fixture(); cleanup(t,g); const s2=await g.enable();
  g.adapter.observe=async()=>({window:s2.window,elements:[{id:'1.2',name:'Body',type:'Edit',value:'before',actions:['scroll']}]});
  const s3=await g.service.observe('s1');
  await g.service.act('s1',{action:'scroll',observationId:s3.observationId,elementId:'1.2',direction:'down'});
  assert.equal(g.calls.length,1);
});
test('unknown target, missing session, password and oversized text fail closed',async t=>{
  const f=fixture(); cleanup(t,f); const seen=await f.enable();
  for(const args of [{elementId:'bad'},{text:'x'.repeat(2001)},{action:'shell'}]) await assert.rejects(()=>f.service.act('s1',{action:'type',observationId:seen.observationId,elementId:'1.2',text:'ok',...args}));
  assert.equal((await computerTool(f.service,{action:'observe',sessionId:'s1'},{})).isError,true);
  assert.equal(f.calls.length,0);
  // 本地校验失败不弹授权卡（此时授权是有效的，也不该多弹单步卡）
  assert.equal(f.pushes.filter(x=>x.data?.toolName==='computer-use').length,0);
});
test('desktop routes forbid forwarded and remote requests before touching adapter',async t=>{
  const f=fixture(), output=[];
  const routes=createComputerRoutes({service:f.service,json:(_r,status,body)=>output.push({status,body}),readBody:async()=>({})});
  for(const remoteAddress of ['10.1.2.3','127.0.0.1']){
    const req={socket:{remoteAddress},headers:{host:'localhost:8787',...(remoteAddress==='127.0.0.1'?{'x-forwarded-for':'1.2.3.4'}:{})}};
    await routes.find(x=>x[1]==='/api/computer/windows')[2]({},req);
    assert.equal(output.at(-1).status,403);
  }
});
test('旧 target 路由给出明确提示：授权不再绑定窗口，观察时再指定',async t=>{
  const f=fixture(); cleanup(t,f);
  const output=[];
  const routes=createComputerRoutes({service:f.service,json:(_r,status,body)=>output.push({status,body}),readBody:async()=>({windowId:'x',sessionId:'s1'})});
  const local={socket:{remoteAddress:'127.0.0.1'},headers:{host:'localhost:8787'}};
  await routes.find(x=>x[1]==='/api/computer/target')[2]({},local);
  assert.equal(output.at(-1).status,400);
  assert.match(output.at(-1).body.error,/不再绑定窗口|observe/);
  assert.equal(f.service.status().enabled,false);
});
test('pi adapter takes trusted session from host, never from model arguments',async t=>{
  const calls=[];const service={observe:async sid=>{calls.push(sid);return {};}};
  const Type={Object:x=>x,Union:x=>x,Literal:x=>x,Optional:x=>x,String:()=>({}),Number:()=>({})};
  const tool=createPiComputerTool(Type,service,()=> 'trusted');
  await tool.execute('call',{action:'observe',sessionId:'forged'});
  assert.deepEqual(calls,['trusted']);assert.equal(tool.parallel,false);
});
