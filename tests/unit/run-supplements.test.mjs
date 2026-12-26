import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRunManager } from '../../engine/run-manager.mjs'
import { createRunStore } from '../../engine/run-store.mjs'
import { createRunApi } from '../../engine/run-api.mjs'
import { createRunEventLog } from '../../engine/run-event-log.mjs'
const tick = () => new Promise(r=>setImmediate(r))
async function setup(t) {
  const rootDir = mkdtempSync(join(tmpdir(),'supplement-'))
  const store = createRunStore({rootDir}), eventLog = createRunEventLog({rootDir})
  const ctx = {headers:{authorization:'owner'}}
  let release, execution, root = rootDir
  const manager = createRunManager({store,eventLog,instanceId:'local', workspaceScope:()=>root,
    continuityActor:c=>c.headers?.authorization, executeChat:async (_req,_res,body)=>{
      execution = body.__runContext
      await new Promise(r=>{release=r})
    }})
  const run = manager.create({sessionId:'s',clientRequestId:'req',message:'original'},ctx)
  await tick()
  t.after(async()=>{release();await tick();rmSync(rootDir,{recursive:true,force:true})})
  const api = createRunApi({manager,json:(_,status,data)=>({status,data})})
  const item = {runId:run.id,sessionId:'s',attempt:0,id:run.id+':1234567890123456',sequence:1,message:'private-note',files:[{path:'a.txt',content:'private-file'}]}
  const send = (patch={},check=false,auth=ctx)=>api.supplement(null,{...item,...patch},auth,check)
  return {store,manager,api,item,send,execution,release,move:()=>{root+='x'},eventLog}
}

test('补充原子接收、只读核对、去重、防冒领，终态先结算再通知',async t=>{
  const {send,api,item,store,manager,release,move} = await setup(t)
  assert.equal(send({},true).status,404)
  assert.equal(send().data.state,'received')
  assert.equal(send().data.state,'received')
  assert.equal(store.get(item.runId).checkpoint.supplements.length,1)
  for(const patch of [{message:'change'},{files:[]},{sequence:9},{attempt:1}]) assert.equal(send(patch).status,409)
  for(const check of [true,false]) {
    assert.equal(send({sessionId:'b'},check).status,403)
    assert.equal(send({},check,{headers:{}}).status,403)
    assert.equal(send({},check,{headers:{authorization:'other'}}).status,403)
  }
  assert.equal(api.steer(null,item.runId,{message:'legacy'},{headers:{}}).status,403)
  assert.doesNotMatch(JSON.stringify(await api.get(null,item.runId)),/private-|supplements/)
  release(); await tick()
  assert.equal(send({},true).data.state,'unused')
  assert.equal(send({id:item.id+'x'}).status,409)
  const events = manager.readAfter(item.runId,0)
  assert.doesNotMatch(JSON.stringify(events),/private-/)
  assert.ok(events.findIndex(e=>e.type==='supplement_unused')>=0)
  assert.equal(events.at(-1).type,'completed')
  move()
  assert.equal(send({},true).status,403)
})

test('写失败不接收；非法附件和超限不入队；通知异常不撤销已提交记录',async t=>{
  const {store,send,item,eventLog} = await setup(t)
  for(const patch of [{message:'x'.repeat(4001)},{files:[{path:'../secret',content:'x'}]},{files:Array(21).fill(item.files[0])}])
    assert.equal(send(patch).status,400)
  const save = store.saveCheckpoint
  store.saveCheckpoint=()=>{throw Error('disk')}
  assert.equal(send().status,503)
  store.saveCheckpoint=save
  assert.equal(send({},true).status,404)
  const append=eventLog.append
  eventLog.append=()=>{throw Error('offline')}
  try {
    for(let n=0;n<32;n++) assert.equal(send({id:item.id+n,sequence:n+1}).data.state,'received')
    assert.equal(send().status,413)
  } finally {eventLog.append=append}
})
