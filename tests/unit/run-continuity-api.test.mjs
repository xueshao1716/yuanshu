import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRunManager } from '../../engine/run-manager.mjs'
import { createRunStore } from '../../engine/run-store.mjs'
import { createRunEventLog } from '../../engine/run-event-log.mjs'
import { createRunEffects, hashArgs } from '../../engine/run-effects.mjs'
import { createRunApi } from '../../engine/run-api.mjs'

const req = { headers:{ actor:'host' } }
async function waitForPause(store,id) {
  const deadline = Date.now()+5000
  while (store.get(id).status!=='interrupted' && Date.now()<deadline) await new Promise(resolve=>setTimeout(resolve,10))
  assert.equal(store.get(id).status,'interrupted')
}
async function fixture(t) {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-continuity-'))
  const store = createRunStore({ rootDir })
  const eventLog = createRunEventLog({ rootDir })
  const effects = createRunEffects({ rootDir })
  const calls = []
  t.after(async () => {
    await new Promise(resolve => setImmediate(resolve))
    eventLog.close()
    fs.rmSync(rootDir, { recursive:true, force:true })
  })
  const manager = createRunManager({ store, eventLog, effects, instanceId:'test', workspaceScope:()=>rootDir,
    continuityActor:c=>c.headers?.actor, executeChat:async (_,res,body)=>{
      calls.push(body.sessionId)
      const messages = [{ role:'user', content:'secret' }]
      body.__runContext.saveCheckpoint({ checkpointKind:'tool_results', turn:1, historySnapshot:{ v:1, turn:1, messages, digest:hashArgs(messages) } })
      res.writeHead(200, {'Content-Type':'text/event-stream'})
      res.end('event: interrupted\ndata: {"reason":"manual"}\n\n')
    } })
  const api = createRunApi({manager, json:(_,code,body)=>({code,body})})
  const send = (message,request=req,sessionId='new',clientRequestId=message) => api.create(null,
    { message, sessionId, clientRequestId, continuity:true, continuityActor:'forged', timeZone:'Asia/Shanghai' },request)
  const {body:{runId:id}} = await send('secret', req, 'old')
  await waitForPause(store,id)
  return {send,api,id,store,manager,calls,effects}
}

test('查进度不进模型，跨会话接回原运行且重发不重复排队', async t=>{
  const {send,id,manager,calls} = await fixture(t)
  const status = await send('查看待办')
  assert.match(status.body.control || '',new RegExp(id))
  assert.doesNotMatch(JSON.stringify(status), /secret|host|forged|old/)
  assert.equal(manager.list().length,1)
  const [a,b] = await Promise.all([send('继续 #'+id),send('继续 #'+id)])
  assert.ok(a.body.control && b.body.control)
  assert.equal([a,b].filter(reply=>reply.body.control.includes('已接续')).length,1)
  await waitForPause(manager,id)
  await send('继续 #'+id)
  assert.equal(manager.get(id).checkpoint.attempt, 1)
  assert.equal(manager.list().length,1)
  assert.deepEqual(calls,['old','old'])
})

test('不相信自报身份；直接接口、撤权和状态不确定都不能重放',async t=>{
  const {send,id,api,manager,store,effects} = await fixture(t)
  const other = { headers:{ actor:'device:two' } }
  assert.equal(manager.get(id).continuityActor, 'host')
  assert.doesNotMatch(JSON.stringify(await send('查看待办',other)),new RegExp(id))
  assert.equal(api.resume(null,id,other).code,404)
  store.update(id,{approvalRequired:true})
  assert.equal(api.resume(null,id,req).code,409)
  store.update(id,{approvalRequired:false})
  effects.begin(id,'uncertain')
  assert.equal(api.resume(null,id,req).code,409)
  assert.equal(manager.get(id).checkpoint.attempt,0)
})

test('原会话裸继续可以手动跨过自动时限，不能清零额度',async t=>{
  const {send,id,manager,store} = await fixture(t)
  const policy = manager.get(id).backgroundRecovery
  store.update(id,{backgroundRecovery:{...policy,used:3,deadlineAt:'2020-01-01T00:00:00Z'}})
  assert.match((await send('继续',req,'old')).body.control || '',/已接续/)
  assert.equal(manager.get(id).backgroundRecovery.used,3)
})

test('选择后版本变化、入队初始化失败均不能回显已接续',async t=>{
  const {send,manager,id} = await fixture(t)
  const list = manager.listAsync
  manager.listAsync=async()=> {
    const records=await list()
    return records.map(r=>({...r,updatedAt:'2000-01-01T00:00:00Z'}))
  }
  assert.doesNotMatch((await send('继续 #'+id)).body.control,/已接续/)
  assert.equal(manager.get(id).checkpoint.attempt,0)
  manager.listAsync=list
  manager.resume=()=>({status:'failed'})
  assert.doesNotMatch((await send('继续 #'+id)).body.control,/已接续/)
})

test('聊天在连接事件流前消费控制响应，不把旧会话消息拉到新会话',()=>{
  const source = fs.readFileSync(new URL('../../frontend/src/components/chat/ChatArea.tsx',import.meta.url),'utf8')
  const start = source.indexOf('const send = async')
  const send = source.slice(start,source.indexOf('connectRun(record)',start))
  assert.ok(send.includes('await deliver(') && send.includes('RunsApi.create(body)'))
  assert.ok(send.includes('continuity: true') && send.includes('created.control') && send.includes('return'))
})
