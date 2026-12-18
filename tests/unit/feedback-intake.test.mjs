import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { once } from 'node:events'
import { createFeedbackStore } from '../../engine/feedback.mjs'
import { reportIncidents, collectIncidents, setEnabled, isEnabled } from '../../engine/telemetry.mjs'

function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-intake-'))
  t.servers=[]
  t.after(async()=>{
    for(const server of t.servers) if(server.listening)
      await new Promise(resolve=>server.close(resolve))
    fs.rmSync(dir,{recursive:true,force:true})
  })
  return dir
}
const sample = {type:'bug', title:'[自动上报] crash: 启动', detail:'server.mjs:43:3',
  installId:'a',ticketId:'t1',source:'local',replyTo:'ignored',withDiagnostics:true,
  env:{platform:'linux',eventId:'e',extra:'ignored'}}
async function start(t,root) {
  const {createIntakeServer} = await import('../../engine/feedback-intake.mjs')
  const server = createIntakeServer(root)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.servers.push(server)
  const url = 'http://127.0.0.1:'+server.address().port
  const endpoint = url+'/api/public/feedback'
  const post = (data=sample,headers={})=>fetch(endpoint,{method:'POST',body:JSON.stringify(data),headers})
  return {server,post,url,endpoint}
}
test('配置外发地址须主动同意，换地址需重新选择，关闭后无网络请求',async t=>{
  const dir=temp(t), old=process.env.YUANSHU_FEEDBACK_URL
  t.after(()=>{if(old===undefined)delete process.env.YUANSHU_FEEDBACK_URL;else process.env.YUANSHU_FEEDBACK_URL=old})
  delete process.env.YUANSHU_FEEDBACK_URL
  setEnabled(dir,true)
  process.env.YUANSHU_FEEDBACK_URL='https://example.invalid/report'
  let calls=0
  const send=()=>reportIncidents(dir,collectIncidents({restartRecent:4}),{fetch:async(_,opts)=>{
    calls++
    assert.equal(opts.redirect,'error')
    return Response.json({ok:true,id:'1'})
  }})
  assert.equal(isEnabled(dir),false)
  assert.equal((await send()).reason,'disabled')
  setEnabled(dir,true)
  assert.equal((await send()).sent,true)
  process.env.YUANSHU_FEEDBACK_URL+='2'
  assert.equal(isEnabled(dir),false)
  setEnabled(dir,false)
  assert.equal((await send()).reason,'disabled')
  assert.equal(calls,1)
})
test('工作台离线收件，重启回执不变，收件箱写失败不丢单，恢复后仅导入一次',async t=>{
  const root=temp(t), box=createFeedbackStore({wsRoot:root})
  const first=await start(t,root)
  const receipt=await (await first.post()).json()
  assert.ok(receipt.ok && receipt.id)
  first.server.close()
  await once(first.server,'close')
  const {post}=await start(t,root)
  assert.deepEqual(await (await post()).json(),receipt)
  assert.equal(box.list().length,0)
  const {importIntake}=await import('../../engine/feedback-intake.mjs')
  assert.throws(()=>importIntake(root,{add(){throw Error('disk')}}),/disk/)
  assert.equal(importIntake(root,box),1)
  assert.equal(importIntake(root,box),0)
  assert.deepEqual(await (await post()).json(),receipt)
  assert.equal(importIntake(root,box),0)
  const [row]=box.list()
  assert.equal(row.category,'external')
  assert.equal(row.platform,'linux')
  assert.equal(row.replyTo,'')
  assert.equal(row.diagnostics,null)
  assert.equal(row.env.extra,undefined)
  assert.equal(row.ticketId,'t1')
})
test('入口限制请求，禁止读取队列，伪造代理头不能绕开配额，重复工单可取回执',async t=>{
  const {post,endpoint,url}=await start(t,temp(t))
  assert.deepEqual(await (await fetch(url+'/health')).json(),{ok:true})
  assert.equal((await fetch(endpoint)).status,404)
  assert.equal((await post({})).status,400)
  assert.equal((await post({...sample,detail:'x'.repeat(65537)})).status,413)
  for(let i=0;i<9;i++) {
    const res=await post({...sample,ticketId:'t'+i,env:{eventId:String(i)}},{'x-forwarded-for':'192.0.2.'+i})
    assert.equal(res.status,i<8?200:429)
  }
  assert.equal((await post({...sample,ticketId:'t0',env:{eventId:'0'}})).status,200)
})
test('独立节点转交需有效回执，离线和错误响应均保留队列',async t=>{
  const root=temp(t), {post}=await start(t,root)
  await post()
  const {forwardIntake}=await import('../../engine/feedback-intake.mjs')
  const next=async fn=>forwardIntake(root,'https://example.invalid/api/public/feedback',fn)
  await assert.rejects(next(async()=>{throw Error('offline')}))
  await assert.rejects(next(async()=>Response.json({ok:true})))
  assert.equal(await next(async(_,opts)=>{
    assert.equal(opts.redirect,'error')
    assert.equal(JSON.parse(opts.body).ticketId,'t1')
    return Response.json({ok:true,id:'saved'})
  }),1)
  assert.equal(await next(()=>assert.fail('重复发送')),0)
})
test('收件箱满时保留未处理的原件和待导入报告',async t=>{
  const root=temp(t), box=createFeedbackStore({wsRoot:root})
  const {post}=await start(t,root)
  await post()
  const {importIntake}=await import('../../engine/feedback-intake.mjs')
  const file=path.join(root,'feedback','inbox.json')
  const items=Array.from({length:500},(_,n)=>({id:String(n),title:'test',status:'open'}))
  fs.writeFileSync(file,JSON.stringify({items}))
  assert.throws(()=>importIntake(root,box))
  assert.equal(box.list().at(-1).id,'0')
  box.mark('1','wontfix')
  assert.equal(importIntake(root,box),1)
  assert.equal(box.list().at(-1).id,'0')
})
