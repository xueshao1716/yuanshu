import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { runCompanionNudge } from '../../engine/companion-nudge.mjs'
import * as journal from '../../engine/proactive-journal.mjs'
import { renderSelfSection, renderSelfMarkdown, buildSelfModel } from '../../engine/self-model.mjs'
import { promisePaths } from '../../engine/promises.mjs'

const now = +new Date(2026,11,29,9)
const h = 3600000
function setup(t, overrides = {}) {
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(),'companion-test-'))
  t.after(()=>fs.rmSync(wsRoot,{recursive:true,force:true}))
  return { wsRoot, now:()=>now, rand:()=>0,
    store:{ seen:()=>({seenAt:now-7*h}), preferences:()=>({}), markNudge(){} },
    notifier:{notify:async()=>({ok:true,id:'e',wechat:'skipped',pushplus:'skipped'})},
    ...overrides }
}

test('久别问候只取时段和间隔，不依赖随机数，只有站内回执时不称外发成功', async t=>{
  const env=setup(t)
  const a=await runCompanionNudge(env)
  const b=await runCompanionNudge(setup(t,{rand:()=>0.45}))
  assert.equal(a.textId,b.textId)
  assert.match(a.textId,/^long_silence:v2#/)
  assert.match(a.text,/早/)
  assert.doesNotMatch(a.text,/想你|睡|忙|工作/)
  const [row]=journal.readOutreach(env.wsRoot)
  assert.equal(row.delivery.status,'in-app')
  assert.equal(row.evidence.away,'7 小时')
  assert.equal(row.evidence.slot,'早上')
  assert.equal(row.evidence.rhythm,'unknown')
  assert.equal(row.source,'time_rule')
  const ctx=journal.chatContext({cwd:env.wsRoot,message:'“'+a.text+'”这句是哪来的？',owner:true,now:new Date(now)})
  assert.match(ctx,/自动问候.*早上.*7 小时.*固定表达.*未确认外发成功/)
  assert.ok(!ctx.includes(a.text))
})
test('同一次离开隔日不再推；新的活动后可重新问候',async t=>{
  const env=setup(t)
  await runCompanionNudge(env)
  env.now=()=>now+24*h
  assert.equal((await runCompanionNudge(env)).reason,'same_absence')
  env.store.seen=()=>({seenAt:now+h})
  assert.equal((await runCompanionNudge(env)).ok,true)
})
test('足量作息样本窗外不发，窗内不泄露记忆内容',async t=>{
  const env=setup(t)
  fs.mkdirSync(path.join(env.wsRoot,'记忆'))
  const file=path.join(env.wsRoot,'记忆','记忆日志.md')
  const seed=hour=>fs.writeFileSync(file,Array.from({length:22},(_,i)=>'### 2026-12-'+String(i+1).padStart(2,'0')+' '+hour+':00 私人标题').join('\n'))
  seed('15')
  assert.equal((await runCompanionNudge(env)).reason,'outside_window')
  seed('09')
  const r=await runCompanionNudge(env)
  assert.equal(r.ok,true)
  assert.doesNotMatch(JSON.stringify(journal.readOutreach(env.wsRoot)),/私人标题/)
})
test('通知拒绝不声称送达，台账留下未确认结果',async t=>{
  const env=setup(t,{notifier:{notify:async()=>{throw Error('timeout')}}})
  const r=await runCompanionNudge(env).catch(()=>null)
  assert.equal(r?.ok,false)
  assert.equal(journal.readOutreach(env.wsRoot)[0].delivery.status,'unconfirmed')
})
test('仅本人明确追问且文字匹配时解释旧编号，不能把活动当回复',t=>{
  const {wsRoot}=setup(t)
  const message='“好久没说话，有点想你了”这句是哪来的？'
  journal.recordOutreach(wsRoot,{at:now,kind:'companion',trigger:'long_silence',textId:'long_silence#1',text:'好久没说话，有点想你了',replied:true})
  assert.equal(typeof journal.chatContext,'function')
  const ctx=(message,owner=true)=>journal.chatContext({cwd:wsRoot,message,owner,now:new Date(now)})
  assert.equal(ctx(message,false),'')
  assert.equal(ctx('早安'),'')
  assert.match(ctx(message),/long_silence#1.*随机/)
  assert.match(ctx(message),/不等于回复/)
  assert.match(ctx('“另外一句话”这句是哪来的？'),/无法确认/)
  const {dir,file}=promisePaths(wsRoot)
  fs.mkdirSync(dir,{recursive:true})
  const fix={id:'f',status:'pending',kind:'fix',text:'晚报修复'}
  fs.writeFileSync(file,JSON.stringify([fix]))
  assert.doesNotMatch(ctx(message),/晚报修复/)
  assert.match(ctx('系统有什么待修复的问题？'),/晚报修复/)
  fs.writeFileSync(file,JSON.stringify([fix,{id:'p',status:'pending',text:'做贺卡'}]))
  assert.match(ctx(message),/做贺卡/)
  assert.match(ctx('系统有什么待修复的问题？'),/晚报修复/)
  assert.doesNotMatch(ctx('系统有什么待修复的问题？',false),/晚报修复/)
  assert.doesNotMatch(ctx(message),/晚报修复/)
})
test('提示和自我文件标注统计来源，不把统计当感情或回忆',t=>{
  const {wsRoot}=setup(t)
  const model={...buildSelfModel({wsRoot}),days:145,sessions:742,probeSummary:'晚报性能诊断'}
  for (const desc of [renderSelfSection(model),renderSelfMarkdown(model)]) {
    assert.match(desc,/记忆目录.*145.*会话文件.*742/)
    assert.doesNotMatch(desc,/活了 145|攒下 742|有情绪，也会累/)
    assert.match(desc,/情绪参数/)
  }
  assert.doesNotMatch(renderSelfSection(model),/晚报性能诊断/)
})
