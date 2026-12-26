import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRunManager } from '../../engine/run-manager.mjs'
import { createRunStore } from '../../engine/run-store.mjs'
import { createRunApi } from '../../engine/run-api.mjs'
import { createRunEventLog } from '../../engine/run-event-log.mjs'
import { createRunHistorySnapshot,restoreRunHistorySnapshot } from '../../engine/chat-history.mjs'
const tick = () => new Promise(r=>setImmediate(r))
const history = [{role:'user',content:'original'}]
test('通道切换只恢复已写入的补充，不重复注入或重放工具',async t=>{
  const {supplementRetryOptions}=await import('../../engine/supplement-channel.mjs')
  const {execution,send}=await setup(t)
  const opts={resumeToolPlan:['old']}
  assert.equal(supplementRetryOptions(opts,execution),opts)
  send()
  const batch=execution.steering.consume(history,1,{})
  const retry=supplementRetryOptions(opts,execution)
  assert.equal(retry.resumeToolPlan,null)
  assert.equal(retry.resumeCheckpointKind,'model_request')
  assert.deepEqual(restoreRunHistorySnapshot(retry.resumeSnapshot,execution.steering.restore),[...history,...batch.messages])
})
test('原生通道无法持久化目标变更时仍应请求停止',async t=>{
  const {execution,send,store}=await setup(t)
  send({message:'改成只打电脑端',files:[]})
  let stopped=false
  const save=store.saveCheckpoint
  store.saveCheckpoint=()=>{throw Error('disk')}
  execution.steering.attachNative(async()=>{},()=>{stopped=true})
  await tick()
  store.saveCheckpoint=save
  assert.equal(stopped,true)
})
test('变更后 SDK 即使正常返回也必须暂停，不能续跑',async t=>{
  const {execution,send,store,item,release}=await setup(t)
  execution.steering.attachNative(async()=>{},()=>{})
  send({message:'请发布并安装',files:[]})
  release()
  await tick()
  const run=store.get(item.runId)
  assert.equal(run.status,'interrupted')
  assert.equal(run.resumeAvailable,false)
  assert.equal(send({},true).data.state,'change')
})
test('不接受歧义附件，重启中止自动接续需结算未采用补充',async t=>{
  const {send,store,item,eventLog}=await setup(t)
  const file = {path:'a.png',content:'',image:'data:image/png;base64,iVBORw0KGgo='}
  for(const extra of [{digest:'0'.repeat(64)},{content:'other'},{other:1}])
    assert.equal(send({files:[{...file,...extra}]}).status,400)
  assert.equal(send().status,200)
  assert.equal(store.get(item.runId).backgroundRecovery.enabled,true)
  const restarted=createRunManager({store,eventLog,instanceId:'next'})
  restarted.recover({autoResume:false})
  assert.equal(send({},true).data.state,'unused')
})
test('整批和可恢复的历史原子保存，失败时不更改原件；重读不二次注入',async t=>{
  const {execution,store,send,item,eventLog} = await setup(t)
  send()
  send({id:item.id+'x',sequence:2,message:'second'})
  const channel = execution.steering
  const save=store.saveCheckpoint
  store.saveCheckpoint=()=>{throw Error('disk')}
  assert.throws(()=>channel.consume(history,2,{}),/disk/)
  store.saveCheckpoint=save
  assert.equal(send({},true).data.state,'received')
  const append=eventLog.append
  eventLog.append=()=>{throw Error('offline')}
  const batch=channel.consume(history,2,{})
  eventLog.append=append
  assert.equal(batch.messages.length,2)
  assert.equal(batch.messages[0].role,'user')
  assert.match(batch.messages[0].content,/private-file/)
  assert.match(batch.messages[1].content,/second/)
  assert.equal(send({},true).data.state,'applied')
  const cp=store.getCheckpoint(item.runId)
  assert.equal(cp.historySnapshot.turn,2)
  assert.deepEqual(restoreRunHistorySnapshot(cp.historySnapshot,channel.restore),[...history,...batch.messages])
  assert.deepEqual(channel.consume(history,3,{}).messages,[])
  assert.equal(createRunHistorySnapshot([...history,...batch.messages],{maxMessages:1}).messages[0].content,'original')
})

test('重大变更阻止整批，不能由继续自动接管；Pi 拒绝有明确记录',async t=>{
  const {execution,send,item}=await setup(t)
  send()
  send({id:item.id+'x',message:'改成只打电脑端',sequence:2})
  assert.ok(execution.steering.consume(history,1,{}).pause)
  assert.equal(send({},true).data.state,'change')
  assert.ok(execution.steering.consume(history,2,{}).pause)
  send({id:item.id+'native',files:[],sequence:3})
  execution.steering.attachNative(async()=>{throw Error('sdk')})
  await tick()
  assert.notEqual(send({id:item.id+'native'},true).data.state,'applied')
})
test('原生 SDK 收到不是已加入；拒绝或不支持不吞原件',async t=>{
  const {execution,send,item}=await setup(t)
  execution.steering.attachNative(async text=>{if(text.includes('bad')) throw Error('sdk')})
  send({files:[]})
  send({id:item.id+'b',files:[],message:'bad'})
  send({id:item.id+'c'})
  await tick()
  assert.equal(send({},true).data.state,'received')
  assert.equal(send({id:item.id+'b'},true).data.state,'unused')
  assert.equal(send({id:item.id+'c'},true).data.state,'unused')
})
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
