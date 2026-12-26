import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const source = name => fs.readFileSync(new URL('../../frontend/src/'+name, import.meta.url),'utf8')
const lib = new URL('../../frontend/src/lib/message-outbox.ts',import.meta.url)
const files=[{path:'说明.txt',content:'不要丢掉更新功能'}]
const body={message:'打包',files,sessionId:'s',model:'m',params:{temperature:0},continuity:true,timeZone:'Asia/Shanghai'}
const result={runId:'r',sessionId:'s',status:'running',lastSeq:0}
async function setup(){
  assert.ok(fs.existsSync(lib),'发送前需要可持久化的原件')
  const {newMessage,deliver,deliveryScope}=await import(lib)
  const scope=deliveryScope('base','token')
  const item=newMessage(scope,body)
  const rows=new Map()
  const storage={
    async add(row){rows.set(row.id,structuredClone(row))},
    async transition(row,state){
      const actual=rows.get(row.id)
      if(!actual || actual.state!==row.state || actual.scope!==row.scope) return false
      rows.set(row.id,{...actual,state})
      return true
    }
  }
  return {item,scope,storage,deliveryScope,rows,deliver,newMessage}
}

test('网络断开、刷新、核对：只创建一次，原号和附件保留，查询 404 不重投',async()=>{
  const {item,scope,storage,rows,deliver,newMessage}=await setup()
  assert.notEqual(item.id,newMessage(scope,body).id)
  assert.match(item.id,/^msg1-[a-f0-9]{32}$/)
  assert.equal(item.body.clientRequestId,item.id)
  let creates=0,checks=0
  const send=async original=>{
    creates++
    assert.equal(rows.get(item.id).state,'pending')
    assert.deepEqual(original.files,files)
    throw Error('response lost')
  }
  const lookup=async original=>{
    checks++
    assert.deepEqual(original,item.body)
    if(checks===1) throw Object.assign(Error('unknown'),{status:404})
    return result
  }
  await storage.add(item)
  const invoke=row=>deliver(row,storage,()=>scope,send,lookup)
  assert.equal((await invoke(item)).state,'pending')
  assert.deepEqual((await invoke(structuredClone(rows.get(item.id)))).receipt,result)
  assert.equal(creates,1)
  assert.equal(checks,2)
})

test('明确会话忙允许原件重试；双击也只投递一次',async()=>{
  const {item,scope,storage,rows,deliver}=await setup()
  await storage.add(item)
  const rejected=await deliver(item,storage,()=>scope,async()=>{throw Object.assign(Error('session_busy'),{status:409})},assert.fail)
  assert.equal(rejected.state,'rejected')
  const row=rows.get(item.id)
  const calls=[]
  const retry=()=>deliver(row,storage,()=>scope,async original=>{calls.push(original);return result},async()=>null)
  await Promise.all([retry(),retry()])
  assert.deepEqual(calls,[item.body])
})

test('未落盘、换设备或地址、落盘时切换身份：不提交也不查询',async()=>{
  const {item,scope,storage,deliver,deliveryScope}=await setup()
  assert.ok(!scope.includes('token'))
  assert.notEqual(scope,deliveryScope('else','token'))
  assert.notEqual(scope,deliveryScope('base','another'))
  let calls=0
  const send=()=>{calls++;return result}
  await deliver(item,storage,()=>scope,send,send)
  await storage.add(item)
  await deliver(item,storage,()=>'other',send,send)
  let n=0
  await deliver(item,storage,()=>n++?'other':scope,send,send)
  assert.equal(calls,0)
})

test('手机直连失败不自动发第二次创建；聊天恢复有只读入口，错误不能重发未知请求',()=>{
  const api=source('api.ts'),chat=source('components/chat/ChatArea.tsx')
  assert.ok(api.includes("path === '/api/runs'"))
  assert.ok(api.includes("'/api/runs/receipt'"))
  assert.ok(chat.includes('RunsApi.receipt') && chat.includes('deliver('))
  assert.ok(!chat.includes("setItem('pi_pending_msg'"))
  assert.ok(chat.includes('核对结果') || source('components/chat/MessageOutbox.tsx').includes('核对结果'))
  const outbox=source('components/chat/MessageOutbox.tsx')
  assert.ok(!outbox.includes('touch-hit') && outbox.includes('min-h-[44px]'), '核对与原件重试的点击区必须互不重叠')
})

test('未知冲突、异会话回执和晚到的旧身份响应均不能解锁重投',async()=>{
  const {item,storage,scope,rows,deliver}=await setup()
  await storage.add(item)
  let current=scope
  const send=async()=>{ throw Object.assign(Error('request_conflict'),{status:409}) }
  const first=await deliver(item,storage,()=>current,send,async()=>({...result,sessionId:'other'}))
  assert.deepEqual(first,{state:'pending'})
  const next=await deliver(rows.get(item.id),storage,()=>current,assert.fail,async()=>{
    current='changed'
    return {control:'原用户的回复'}
  })
  assert.deepEqual(next,{state:'pending'})
  assert.equal(rows.get(item.id).state,'pending')
})

test('发送前已离线：保持未发送，可明确用原件重试',async()=>{
  const {item,storage,scope,rows,deliver}=await setup()
  await storage.add(item)
  const r=await deliver(item,storage,()=>scope,assert.fail,assert.fail,()=>false)
  assert.equal(r.state,'prepared')
  assert.equal(rows.get(item.id).state,'prepared')
})

test('旧版手机 WebView 无 structuredClone 也能冻结原文、附件和参数',async t=>{
  const {newMessage,scope}=await setup()
  const input=structuredClone(body)
  const clone=globalThis.structuredClone
  t.after(()=>{ globalThis.structuredClone=clone })
  globalThis.structuredClone=undefined
  const item=newMessage(scope,input)
  input.files[0].content='替换'
  input.params.temperature=1
  assert.deepEqual(item.body.files,files)
  assert.equal(item.body.params.temperature,0)
})
