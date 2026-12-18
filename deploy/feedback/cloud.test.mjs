import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Miniflare,convertV4MiniflareOptions } from 'miniflare'
import { createFeedbackStore } from '../../engine/feedback.mjs'
import { importIntake } from '../../engine/feedback-intake.mjs'
import { pullCloud } from './cloud.mjs'

const base='https://feedback.example.org'
const token=crypto.randomUUID()
const input={type:'bug',title:'[自动上报] crash: Linux',installId:'A',ticketId:'T1',
  env:{eventId:'a',platform:'linux',unknown:'private'},source:'local',replyTo:'private'}
async function fixture(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-d1-'))
  const modules=['worker.mjs','../../engine/feedback-analysis.mjs'].map(file=>({type:'ESModule',path:path.resolve(file)}))
  const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'feedback',modules,modulesRoot:path.resolve('../..'),
    compatibilityDate:'2026-10-01',compatibilityFlags:['nodejs_compat'],
    d1Databases:['DB'],bindings:{SYNC_TOKEN:token}}]}))
  t.after(async()=>{await mf.dispose();fs.rmSync(root,{recursive:true,force:true})})
  const db=await mf.getD1Database('DB')
  await db.exec(fs.readFileSync('migrations/0001_reports.sql','utf8'))
  const request=(url,opts)=>mf.dispatchFetch(String(url),opts)
  const send=(data=input)=>request(base+'/api/public/feedback',{method:'POST',body:JSON.stringify(data)})
  return {db,request,send,root}
}
test('真实 Worker 本地 D1 收件、私有同步、丢回执与重复提交',async t=>{
  const {db,request,send,root}=await fixture(t)
  const [{id},retry]=await Promise.all([send().then(r=>r.json()),send().then(r=>r.json())])
  assert.ok(id)
  assert.equal(retry.id,id)
  for(const route of ['/pull','/ack']){
    assert.equal((await request(base+route,{method:'POST',body:JSON.stringify({ids:[id]})})).status,401)
  }
  const read=()=>db.prepare('SELECT payload FROM reports').first('payload')
  assert.doesNotMatch(await read(),/private|local/)
  const options={root,base,token,request}
  await assert.rejects(pullCloud({...options,root:path.join(root,'bad'),save:()=>{throw Error('disk')}}),/disk/)
  assert.ok(await read())
  await assert.rejects(pullCloud({...options,request:(url,opts)=>{
    assert.equal(opts.redirect,'error')
    if(String(url).endsWith('/ack')) throw Error('offline')
    return request(url,opts)
  }}),/offline/)
  assert.ok(await read())
  assert.equal(await pullCloud(options),1)
  assert.equal(await read(),null)
  assert.equal((await (await send()).json()).id,id)
  assert.equal(await pullCloud(options),0)
  const box=createFeedbackStore({wsRoot:root})
  assert.equal(importIntake(root,box),1)
  assert.equal(box.list()[0].category,'external')
  assert.equal(box.list()[0].platform,'linux')
})
test('拒绝不合法和超大报告，重复回执不消耗新配额',async t=>{
  const {send}=await fixture(t)
  assert.equal((await send({type:'other'})).status,400)
  assert.equal((await send({...input,detail:'大'.repeat(23000)})).status,413)
  for(let i=0;i<8;i++)assert.equal((await send({...input,ticketId:String(i),env:{}})).status,200)
  assert.equal((await send()).status,429)
  assert.equal((await send({...input,ticketId:'0',env:{}})).status,200)
})

test('安装端断网、日志轮换、服务重启、云端收件和工作台入箱',async t=>{
  const {root,request}=await fixture(t)
  const mod=new URL('../../engine/telemetry.mjs',import.meta.url)
  const first=await import(mod)
  const dir=path.join(root,'client')
  fs.mkdirSync(dir)
  const endpoint=base+'/api/public/feedback'
  const batch=first.collectIncidents({version:'2.244.12',crashTail:
    '[exit] code=1 uptime=3s pid=12 caller=at main (file:///home/private-dir/yuanshu/server.mjs:3:2)'})
  first.setEnabled(dir,true,endpoint)
  let ticket
  const offline=await first.reportIncidents(dir,batch,{endpoint,fetch:async(url,opts)=>{
    ticket=JSON.parse(opts.body).ticketId
    throw Error('offline')
  }})
  assert.equal(offline.reason,'network_error')
  const next=await import(mod.href+'?restart')
  const replay=await next.reportIncidents(dir,next.collectIncidents(),{endpoint,fetch:request})
  assert.equal(replay.sent,true)
  assert.equal(await pullCloud({root,base,token,request}),1)
  const box=createFeedbackStore({wsRoot:root})
  assert.equal(importIntake(root,box),1)
  const [item]=box.list()
  assert.equal(item.ticketId,ticket)
  assert.equal(item.category,'external')
  assert.equal(item.version,'2.244.12')
  assert.doesNotMatch(JSON.stringify(item),/private-dir/)
  assert.match(item.detail,/server\.mjs:3:2/)
})
