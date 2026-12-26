import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRunStore } from '../../engine/run-store.mjs'
import { createRunApi } from '../../engine/run-api.mjs'
import { createRunManager } from '../../engine/run-manager.mjs'
import { createRunEventLog } from '../../engine/run-event-log.mjs'

const req = { headers: { actor: 'host' } }
const body = { sessionId: 's', clientRequestId: 'msg1-'+'a'.repeat(32), message: '打包',
  files: [{ path:'a', content:'原版' }], continuity:true, stream:true }
function fixture(t) {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-receipts-'))
  t.after(()=>fs.rmSync(rootDir,{recursive:true,force:true}))
  let calls = 0
  function open(scope = rootDir) {
    const store = createRunStore({rootDir})
    const eventLog = createRunEventLog({rootDir})
    const manager = createRunManager({store,eventLog,instanceId:'test',workspaceScope:()=>scope,
      continuityActor:c=>c.headers?.actor,executeChat:async (_,res)=>{
        calls++
        res.writeHead(200,{'Content-Type':'text/event-stream'})
        res.end('event: done\ndata: {}\n\n')
      }})
    t.after(()=>{manager.dispose();eventLog.close()})
    return {manager,api:createRunApi({manager,json:(_,code,data)=>({code,body:data})})}
  }
  return {...open(),open,rootDir,calls:()=>calls}
}

test('已受理但响应遗失：重启后按原件找回，查证和重复提交不重新执行',async t=>{
  const f=fixture(t)
  const created=await f.api.create(null,body,req)
  assert.equal(created.code,202)
  await new Promise(resolve=>setTimeout(resolve,60))
  const {api}=f.open()
  assert.equal(typeof api.receipt,'function')
  const result=await api.receipt(null,body,req)
  assert.equal(result.body.runId,created.body.runId)
  assert.equal(result.body.lastSeq,0)
  assert.doesNotMatch(JSON.stringify(result),/原版|打包|host/)
  assert.equal((await api.create(null,body,req)).body.runId,created.body.runId)
  assert.equal(f.calls(),1)
})

test('同编号换附件、文字或参数拒绝，异设备、无身份、异工作区不返回原记录',async t=>{
  const f=fixture(t)
  const first=await f.api.create(null,body,req)
  await new Promise(resolve=>setTimeout(resolve,50))
  for (const patch of [{message:'继续'},{files:[{path:'a',content:'替换'}]},{params:{temperature:1}}]) {
    const changed={...body,...patch}
    assert.equal((await f.api.create(null,changed,req)).code,409)
    assert.equal((await f.api.receipt(null,changed,req)).body.runId,undefined)
  }
  for (const [api,request] of [[f.api,{}],[f.api,{headers:{actor:'other'}}],[f.open('different').api,req]]) {
    for(const action of ['receipt','create']) {
      const r=await api[action](null,body,request)
      assert.ok(r.code>=400)
      assert.ok(!JSON.stringify(r).includes(first.body.runId))
    }
  }
})

test('普通“继续”丢回执后不重新分流；并发、只读查询、重启均不再调用控制器',async t=>{
  const f=fixture(t)
  let invoked=0
  f.manager.control=async()=>{ invoked++; return '接续回执' }
  const control={...body,message:'继续',files:[]}
  const first=f.api.create(null,control,req)
  const duplicate=await f.api.create(null,control,req)
  assert.equal((await first).body.control,'接续回执')
  assert.equal(invoked,1)
  assert.ok(duplicate.code===409 || duplicate.body.control==='接续回执')
  const restored=f.open()
  restored.manager.control=()=>assert.fail('重放')
  for(const action of ['receipt','create']) assert.equal((await restored.api[action](null,control,req)).body.control,'接续回执')
  assert.equal(f.manager.list().length,0)
})

test('查无记录不写盘；明确未受理才可以原号重试，异常中断保持待核对',async t=>{
  const f=fixture(t)
  assert.equal(typeof f.api.receipt,'function')
  const before=fs.readdirSync(f.rootDir,{recursive:true})
  assert.equal((await f.api.receipt(null,body,req)).code,404)
  assert.deepEqual(fs.readdirSync(f.rootDir,{recursive:true}),before)
  f.manager.create=()=>{throw Object.assign(new Error('busy'),{code:'session_busy'})}
  assert.equal((await f.api.create(null,body,req)).body.error,'session_busy')
  f.manager.create=()=>{throw new Error('crash')}
  await assert.rejects(f.api.create(null,body,req),/crash/)
  assert.equal((await f.open().api.create(null,body,req)).code,409)
  assert.equal(f.calls(),0)
})
