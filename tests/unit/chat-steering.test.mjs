import test from 'node:test'
import assert from 'node:assert/strict'
import { chatFunction } from '../helpers/chat-function.mjs'

test('补充保存时冻结任务代次、原文和附件，不跟随同会话后来的任务', async () => {
  const saved = [], activeRunRef = {current:{runId:'old',sessionId:'A',attempt:2,status:'running',ownerScope:'p'}}
  const steer = chatFunction('steer', {
    activeRunRef,sessionIdRef:{current:'A'},originRef:{current:null},isCurrentView:()=>true,
    currentScope:()=> 'p',profile:'p',toast(){},refreshOutbox(){},
    queueSupplement:async item=>{await Promise.resolve();saved.push(item)},
  })
  const file={path:'a.txt',content:'abc'}
  const work=steer('补充',[file])
  activeRunRef.current.runId='other'
  file.content='changed'
  assert.equal(await work,true)
  assert.deepEqual(saved.map(s=>[s.runId,s.attempt,s.files[0].content]),[['old',2,'abc']])
})

for (const next of ['B','A']) test('没有原任务凭据时不能把补充交给后来出现的任务 '+next, async () => {
  const sessionIdRef = {current:'A'}, activeRunRef = {current:null}, sent = []
  const steer = chatFunction('steer', {
    sessionIdRef, activeRunRef, streamRef:{current:{}}, originRef:{current:null},
    RunsApi:{steer:async id=>sent.push(id)}, isCurrentView:()=>sessionIdRef.current==='A',
    toast:()=>{}, updStream:()=>{},
  })
  const pending = steer('A-only')
  sessionIdRef.current = 'B'
  sessionIdRef.current = next
  activeRunRef.current = {runId:'later', sessionId:next, status:'running'}
  assert.equal(await pending, false)
  assert.deepEqual(sent, [])
})
