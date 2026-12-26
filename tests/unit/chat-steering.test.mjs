import test from 'node:test'
import assert from 'node:assert/strict'
import { chatFunction } from '../helpers/chat-function.mjs'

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
