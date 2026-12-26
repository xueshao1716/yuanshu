import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import registry from '../../engine/tools/confirm-registry.mjs';
import { createComputerUse } from '../../engine/computer-use/controller.mjs';

test('Windows checks the live browser document before dispatch and distinguishes stale input',()=>{
  const ps=fs.readFileSync(new URL('../../engine/computer-use/windows-uia.ps1',import.meta.url),'utf8');
  assert.ok(ps.includes('Get-DocumentOrigin') && ps.includes('STALE_BEFORE_INPUT'));
  assert.ok(ps.includes('GetAsyncKeyState') && ps.includes('Assert-Navigation'));
  assert.ok(ps.includes('ControlType]::Document'));
  assert.ok(!ps.includes('return ([int]$fgPid -eq $watchedPid)'), 'same PID must not authorize another window');
});

function setup(t, answer = () => true) {
  let time = 5000;
  const cards = [], calls = [];
  const page = { executable:'C:/Edge/msedge.exe', documentFocused:true, handle:'11', pid:20, started:'100', process:'msedge', title:'Page A', origin:'https://example.org', foreground:true };
  const adapter = {
    supported:true, foreground:async()=>({...page}), windows:async()=>[{...page}],
    refresh:async()=>({...page}),
    screen:async(w,{outPath})=>{
      fs.writeFileSync(outPath,Buffer.from('89504e470d0a1a0a','hex'));
      return { width:800,height:600,bounds:{x:0,y:0,width:800,height:600} };
    },
    act:async a=>{calls.push(a);return {ok:true}},
  };
  const s = createComputerUse({adapter,registry,appApproval:true,wsRoot:fs.mkdtempSync(path.join(os.tmpdir(),'nav-')),
    sessionExists:id=>id==='nav',now:()=>time,log:()=>{},push:(sid,type,d)=>{
      if(type==='confirm'){cards.push(d);queueMicrotask(()=>{ const ok=answer(d); if(ok !== undefined) registry.settle(sid,d.id,ok) })}
    }});
  t.after(()=>{s.stop();registry.cancelAll('nav')});
  const see=async window=>s.observe('nav',{mode:'screen',window});
  const key=async keys=>s.act('nav',{action:'key',keys,observationId:(await see()).observationId});
  return {s,adapter,page,cards,calls,see,key,advance:ms=>time+=ms,types:()=>cards.map(c=>c.toolName)};
}

test('chat: one grant, app and site across new titles; only actual navigation can skip a step',async t=>{
  const f=setup(t);
  for(const k of ['pagedown','pageup','ctrl+tab']){f.page.title+=k;await f.key(k)}
  assert.deepEqual(f.types(),['computer-grant','computer-app','computer-site']);
  assert.equal(f.calls.length,3);
  for(const k of ['enter','ctrl+s','delete','ctrl+v'])await f.key(k);
  assert.equal(f.types().filter(k=>k==='computer-use').length,4);
  f.page.origin='https://another.example';
  await f.key('pagedown');
  f.page.handle='12';
  await f.key('pagedown');
  assert.equal(f.types().filter(k=>k==='computer-site').length,3);
});

test('unverified executable or non-document focus requires confirmation',async t=>{
  const f=setup(t);
  f.page.documentFocused=false;
  await f.key('pagedown');
  assert.equal(f.types().at(-1),'computer-use');
  f.page.documentFocused=true;
  f.page.executable='';
  await f.key('pageup');
  assert.equal(f.types().at(-1),'computer-use');
});

test('rejected site is never cached and cancellation releases the pending request',async t=>{
  const ctrl=new AbortController();
  let n=0;
  const f=setup(t,card=>{
    if(card.toolName!=='computer-site')return true;
    if(++n===1)return false;
    if(n===2){ctrl.abort();return undefined}
    return true;
  });
  await assert.rejects(f.see(),/未批准/);
  await assert.rejects(f.s.observe('nav',{mode:'screen',signal:ctrl.signal}),/取消|未批准/);
  await f.see();
  assert.equal(n,3);
  f.s.stop();
  await f.see();
  assert.equal(n,4);
});

test('strict mode and unverified origin cannot silently drive a browser',async t=>{
  const f=setup(t);
  await f.s.grant({sessionId:'nav',coordinates:true,navigation:false});
  await f.key('pagedown');
  assert.equal(f.types().at(-1),'computer-use');
  f.s.stop();f.page.origin='';
  await f.key('pagedown');
  assert.equal(f.types().at(-1),'computer-use');
});

test('stale before dispatch keeps grant; errors with unknown effects still revoke',async t=>{
  const f=setup(t);
  f.adapter.act=async()=>{throw Object.assign(Error('page changed'),{code:'STALE_BEFORE_INPUT'})};
  await assert.rejects(f.key('enter'),/重新观察/);
  assert.equal(f.s.status().enabled,true);
  f.adapter.act=async()=>{throw Error('lost result')};
  await assert.rejects(f.key('enter'),/撤销/);
  assert.equal(f.s.status().enabled,false);
});

test('confirmation expires with its snapshot, never 60 seconds later',async t=>{
  const f=setup(t),seen=await f.see();
  f.advance(40000);
  await f.s.act('nav',{action:'key',keys:'enter',observationId:seen.observationId});
  assert.equal(f.cards.at(-1).expiresAt,65000);
});

test('revoking application invalidates its pending observation',async t=>{
  const f=setup(t),seen=await f.see();
  f.s.revokeApp('msedge');
  await assert.rejects(f.s.act('nav',{action:'key',keys:'pagedown',observationId:seen.observationId}));
  assert.equal(f.calls.length,0);
});

test('old window id refreshes title and origin, never follows PID reuse',async t=>{
  const f=setup(t),[w]=await f.s.windows();
  f.page.title='new';
  assert.equal((await f.see(w.id)).window.title,'new');
  f.page.started='other';
  await assert.rejects(f.see(w.id),/窗口/);
});
