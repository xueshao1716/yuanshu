import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { initUnifiedChat, unifiedChat } from '../../engine/unified-chat.mjs'
import { initDshKeys } from '../../engine/dsh-keys.mjs'
import { requestRound } from '../../engine/model/round-retry.mjs'
import { createRunManager } from '../../engine/run-manager.mjs'
import { createRunStore } from '../../engine/run-store.mjs'
import { createRunEffects } from '../../engine/run-effects.mjs'
import { createRunEventLog } from '../../engine/run-event-log.mjs'
import { createRunCheckpointWriter } from '../../engine/chat-history.mjs'
import { checkpointBlockReason } from '../../engine/run-recovery.mjs'

const invocation = () => ({ledger:ledger(),turn:2,digest:'snap',route:'p/a',candidates:()=>['p/a','p/b'], wait:async()=>{}})
const limited = {status:429,code:'rate_limit_exceeded'}
test('退避期间原通道被撤下，不能继续向旧端点重发',async ()=>{
  const args=invocation()
  let calls=0
  args.wait=async()=>{args.candidates=()=>[]}
  await assert.rejects(requestRound({...args,candidates:()=>args.candidates(),send:()=>{calls++;throw new Error('timeout')}}))
  assert.equal(calls,1)
})
test('两次网络超时后重启仅余一次，退避 1/3 秒，耗尽不再发',async ()=>{
  const args = invocation(), delays = []
  let calls = 0
  args.send = ()=>{calls++;throw new Error('timeout')}
  args.wait = async ms=>{delays.push(ms); if(ms===3000) throw new Error('restart')}
  await assert.rejects(requestRound(args),/restart/)
  assert.equal(calls,2)
  assert.deepEqual(delays,[1000,3000])
  args.wait = async()=>{}
  await assert.rejects(requestRound(args),/上限/)
  await assert.rejects(requestRound(args))
  assert.equal(calls,3)
})
test('同一轮更换输入、请求状态不明、工具失败或取消时不再尝试',async ()=>{
  const args=invocation()
  let calls=0
  args.send=()=>{calls++;return limited}
  args.ledger.canRetry=()=>false
  await assert.rejects(requestRound(args))
  assert.equal(calls,1)
  await assert.rejects(requestRound({...args,digest:'changed'}))
  args.ledger.save({...args.ledger.read(),state:'sending'})
  await assert.rejects(requestRound(args))
  assert.equal(calls,1)
})
test('鉴权、策略拒绝、未知类型不换路；持久化失败及撤权不发送',async ()=>{
  for (const error of [{status:401},{status:403},{status:500},{status:429,code:'policy_denied'},new Error('429'),
    {...limited,type:'permission_error'},new Response('{"error":{}}',{status:429}),{status:429}]) {
    let calls = 0
    await assert.rejects(requestRound({...invocation(),send:()=>{calls++;throw error}}))
    assert.equal(calls,1)
  }
  for (const change of [{save:()=>{throw new Error('disk')}},{guard:()=>false}]) {
    let calls=0
    const args=invocation()
    Object.assign(args.ledger,change)
    await assert.rejects(requestRound({...args,send:()=>{calls++}}))
    assert.equal(calls,0)
  }
})
test('取消退避与切换前撤权都阻止下一次请求',async ()=>{
  for (const cancel of [true,false]) {
    const args = invocation(), controller = new AbortController()
    let calls=0
    args.ledger.guard=()=>!calls
    await assert.rejects(requestRound({...args,signal:controller.signal,wait:async()=>controller.abort(),
      send:()=>{calls++;throw cancel ? new Error('timeout') : limited}}))
    assert.equal(calls,1)
  }
})

function ledger() {
  let saved
  return { read:()=>saved, guard:()=>true, save:next=>{ saved = structuredClone(next) } }
}
async function mock(t, { repeat=false, locked=false, partial=false, managed=false, network=false, stage=false, runtimeOnly=false }={}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'round-'))
  const calls = [], tools = [], notes = [], retry = ledger()
  const server = http.createServer(async (req,res)=>{
    let data = ''
    for await (const part of req) data += part
    calls.push(JSON.parse(data))
    if (calls.length===2 && network) return res.destroy()
    if (calls.length===2 && !partial && !stage && !runtimeOnly) {
      res.writeHead(429)
      return res.end('{"error":{"code":"rate_limit_exceeded"}}')
    }
    res.writeHead(200, {'content-type':'text/event-stream'})
    if (partial && calls.length===2) return res.end('data: {"choices":[{"delta":{"content":"半句"}}]}\n\ndata: {"error":{"message":"429"}}\n\n')
    const message = calls.length===1 || (repeat && calls.length===3)
      ? {content:null,tool_calls:[{id:'write-'+calls.length,type:'function',function:{name:'write',arguments:'{"path":"out.txt","content":"第一步"}'}}]}
      : {content:stage ? '' : '交付完成。'}
    res.end('data: '+JSON.stringify({choices:[{message}]})+'\n\ndata: [DONE]\n\n')
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(async()=>{
    await new Promise(resolve=>server.close(resolve))
    fs.rmSync(root,{force:true,recursive:true})
  })
  const baseUrl = 'http://127.0.0.1:'+server.address().port
  const models = ['a','foreign','incompatible','b'].map(id=>({provider:'mock-round',id,
    baseUrl:id==='foreign' ? baseUrl+'/other' : baseUrl, api:'openai-completions',
    ...(id==='incompatible'?{compat:{supportsTools:false}}:{})}))
  const config = {authPath:'auth',modelsPath:'models',readJsonFile:file=>file==='auth'
    ? {'mock-round':{key:'fixture'}} : runtimeOnly ? {} : {'mock-round':{models}}}
  initDshKeys(config)
  initUnifiedChat({...config,cwd:root,wsRoot:root,getModelList:()=>models,getDefaultModel:()=>models[0],
    UNIFIED_TOOLS:[{type:'function',function:{name:'write',parameters:{type:'object'}}}],
    executeUnifiedTool:async name=>{tools.push(name);return {text:'回执 429',isError:false}}})
  const chat = options => unifiedChat(models[0],[{role:'user',content:'生成文件'}],
    {roundRetry:retry,modelLocked:locked,onNote:n=>notes.push(n),maxTurns:4,...options})
  if (managed) {
    const config = {rootDir:root}
    const store = createRunStore(config), effects = createRunEffects(config), eventLog = createRunEventLog(config)
    const finished = [], checked = []
    const manager = createRunManager({store,effects,eventLog,instanceId:'one',workspaceScope:()=>root,
      continuityActor:c=>c.headers.actor, onRunFinished:run=>finished.push(run.status),
      checkRunDelivery:run=>{checked.push(run.id);return {complete:true}},
      executeChat:async(_,res,body)=>{
        const ctx=body.__runContext
        res.writeHead(200,{'Content-Type':'text/event-stream'})
        const writer={push:(type,data)=>res.write('event: '+type+'\ndata: '+JSON.stringify(data)+'\n\n')}
        const result=await chat({roundRetry:ctx.roundRetry,effects,executionContext:{runId:ctx.runId},
          onCheckpoint:createRunCheckpointWriter(writer,ctx)})
        if (result.error) writer.push('error',{message:result.error})
        res.end()
      }})
    try {
      const run=manager.create({message:'生成文件',sessionId:'session',clientRequestId:'one'},{headers:{actor:'host'}})
      const until = Date.now()+5000
      while (!finished.length && Date.now()<until) await new Promise(resolve=>setTimeout(resolve,10))
      const saved=createRunStore(config).get(run.id)
      assert.equal(saved.status,'completed',saved.error)
      assert.equal(saved.roundRetry.attempt,2)
      assert.equal(checkpointBlockReason({...saved,status:'interrupted'},effects),'round_uncertain')
      assert.deepEqual(finished,['completed'])
      assert.deepEqual(checked,[run.id])
      assert.deepEqual(tools,['write'])
      assert.equal(effects.list(run.id).length,1)
    } finally { manager.dispose();eventLog.close() }
    return
  }
  const result = await chat(stage ? {taskStage:{
    prompt:()=>'',blocker:()=>false,ready:()=>false,isControl:()=>false,
    execute:(name,args,dispatch)=>dispatch(name,args),
  }} : {})
  return {result,calls,tools,retry,notes}
}
test('真实运行库保留尝试次数，工具一条记录，终检和完成回调各一次',t=>mock(t,{managed:true}))
test('已授权的运行时模型没有配置文件条目，工具后仍能原路请求',async t=>{
  const {result,calls} = await mock(t,{runtimeOnly:true})
  assert.deepEqual(calls.map(c=>c.model),['a','a'])
  assert.equal(result.text,'交付完成。')
})
test('同路重试后再次要求写入，原写入只执行一次',async t=>{
  const {result,tools,calls} = await mock(t,{repeat:true,network:true})
  assert.deepEqual(calls.map(c=>c.model),['a','a','a'])
  assert.deepEqual(tools,['write'])
  assert.equal(result.paused,true)
})
test('阶段未就绪时工具后空答也不重发',async t=>{
  const {result,calls} = await mock(t,{stage:true})
  assert.equal(calls.length,2)
  assert.equal(result.paused,true)
  assert.equal(result.resumeUnavailable,true)
})

test('工具已完成，429 只切换同端点兼容模型，沿用原结果',async t=>{
  const {result,calls,tools,retry,notes} = await mock(t)
  assert.deepEqual(calls.map(c=>c.model),['a','a','b'])
  assert.deepEqual(calls[1].messages,calls[2].messages)
  assert.ok(calls[2].messages.some(m=>m.role==='tool' && m.content.includes('回执')))
  assert.deepEqual(tools,['write'])
  assert.equal(result.usedModel.id,'b')
  assert.equal(result.text,'交付完成。')
  assert.equal(retry.read().attempt,2)
  assert.match(notes.join(''),/切换/)
})
test('换路后再次要求写入，暂停核对，不二次执行',async t=>{
  const {result,tools,calls} = await mock(t,{repeat:true})
  assert.equal(calls.length,3)
  assert.deepEqual(tools,['write'])
  assert.equal(result.paused,true)
})
test('锁定模型、流内错误不重放',async t=>{
  for(const options of [{locked:true},{partial:true}]) {
    const {result,calls,retry} = await mock(t,options)
    assert.equal(calls.length,2)
    assert.ok(result.error)
    assert.equal(retry.read().attempt,1)
  }
})
