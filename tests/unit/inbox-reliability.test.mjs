import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { collectIncidents, reportIncidents } from '../../engine/telemetry.mjs'
import { createFeedbackStore } from '../../engine/feedback.mjs'

const temp = t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-inbox-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  return dir
}
const now = new Date(2026,11,17,10,30).getTime()
const tail = '[2026/12/17 10:00:00] [exit] code=0 update-restart\n[2026/12/17 10:20:00] [exit] code=78 uptime=1s pid=42 caller=at Server (server.mjs:44:5)'
const collect = crashTail => collectIncidents({crashTail,now,version:'2.244.11'})
test('断网后即使日志轮换也能补报，脱敏且并发只发送一次',async t=>{
  const dir=temp(t),endpoint='https://example.invalid/feedback', bodies=[]
  setEnabled(dir,true,endpoint)
  const batch=collect(tail+'\n[2026/12/17 10:21:01] uncaughtException(exit/oom): Error: private-input\n    at fn (C:/private-dir/server.mjs:9:6)')
  const send=events=>reportIncidents(dir,events,{endpoint,fetch:async(_,opts)=>{
    bodies.push(opts.body)
    if(bodies.length===1)throw Error('offline')
    return Response.json({ok:true,id:'test'})
  }})
  assert.equal((await send(batch)).reason,'network_error')
  const state=()=>fs.readFileSync(path.join(dir,'telemetry-state.json'),'utf8')
  assert.doesNotMatch(state(),/private-input|private-dir/)
  const results=await Promise.all([send(collect('')),send(collect(''))])
  assert.equal(results.filter(r=>r.sent).length,1)
  assert.deepEqual(bodies,[bodies[0],bodies[0]])
  assert.equal(JSON.parse(state()).retries.length,0)
  assert.equal((await send(batch)).reason,'duplicate')
})
test('过期的离线正文清理，停用后旧的发送结果不能恢复队列',async t=>{
  const dir=temp(t),endpoint='https://demo.invalid/feedback'
  setEnabled(dir,true,endpoint)
  const file=path.join(dir,'telemetry-state.json')
  const state=()=>JSON.parse(fs.readFileSync(file))
  const offline={endpoint,fetch:async()=>{throw Error('offline')}}
  await reportIncidents(dir,collect(tail),offline)
  const s=state()
  s.retries[0].at-=8*86400000
  fs.writeFileSync(file,JSON.stringify(s))
  assert.equal((await reportIncidents(dir,collect(''),offline)).reason,'nothing')
  assert.deepEqual(state().retries,[])
  await reportIncidents(dir,collect(tail),offline)
  await reportIncidents(dir,collectIncidents({restartRecent:4}),{endpoint,fetch:async()=>{
    setEnabled(dir,false)
    setEnabled(dir,true,endpoint)
    return Response.json({ok:true,id:'done'})
  }})
  assert.deepEqual(state().retries,[])
})
test('停用或改地址清空待发送报告，不会把已有内容转到新站',async t=>{
  for(const enabled of [false,true]){
    const dir=temp(t),endpoint='https://old.invalid/feedback'
    setEnabled(dir,true,endpoint)
    await reportIncidents(dir,collect(tail),{endpoint,fetch:async()=>{throw Error('offline')}})
    setEnabled(dir,enabled,'https://new.invalid/feedback')
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'telemetry-state.json'))).retries,[])
  }
})
test('收件箱损坏时拒绝覆盖原件，读取不能误报零条',t=>{
  const root=temp(t),box=createFeedbackStore({wsRoot:root})
  box.add({title:'正常收件'})
  const file=path.join(root,'feedback','inbox.json')
  for(const bad of ['{"items":[','{"wrong":true}']){
    fs.writeFileSync(file,bad)
    assert.throws(()=>box.add({title:'新反馈'}),/收件箱/)
    assert.equal(fs.readFileSync(file,'utf8'),bad)
    assert.throws(()=>box.list(),/收件箱/)
  }
})
test('工单或上报状态无法写入时不外发，也不覆盖损坏的状态',async t=>{
  for(const name of ['记忆','telemetry-state.json',path.join('记忆','运行时','反馈工单.json')]){
    const dir=temp(t), file=path.join(dir,name)
    if(name!=='telemetry-state.json') setEnabled(dir,true,'http://localhost/test')
    fs.mkdirSync(path.dirname(file),{recursive:true})
    fs.writeFileSync(file,'{')
    let calls=0
    const result=await reportIncidents(dir,collect(tail),{endpoint:'http://localhost/test',fetch:async()=>{
      calls++
      return Response.json({ok:true,id:'test'})
    }})
    assert.equal(calls,0)
    assert.equal(result.sent,false)
    assert.equal(fs.readFileSync(file,'utf8'),'{')
  }
})
test('最新事件覆盖旧退出，接受实际异常格式并保留关联异常栈',()=>{
  assert.equal(collect(tail).incidents[0]?.code,78)
  const ex = tail+'\n[2026/12/17 10:21:01] uncaughtException(exit/oom): Error: failed\n    at fn (server.mjs:9:6)'
  assert.match(collect(ex+'\n[2026/12/17 10:21:03] [exit] code=1').incidents[0]?.stack||'',/failed/)
  assert.equal(collect(ex+'\n[2026/12/17 10:22:00] [exit] code=0').incidents.length,0)
  assert.equal(collect(ex+'\n[2026/12/17 10:22:00] [exit] code=78').incidents[0].code,78)
})
test('过期日志不重放',()=>assert.equal(collect('[2026/10/13 11:20:32] [exit] code=1').incidents.length,0))
test('同一事件不随其他告警重发，新时间的同因事件可再次上报',async t=>{
  const dir=temp(t), reports=[]
  setEnabled(dir,true,'http://localhost/test')
  const send=crashTail=>reportIncidents(dir,collect(crashTail),{endpoint:'http://localhost/test',fetch:async (_,opts)=>{
    reports.push(JSON.parse(opts.body));return Response.json({ok:true,id:'test'})
  }})
  const line=tail.split('\n')[1]
  assert.equal((await send(line)).sent,true)
  assert.equal((await send(line)).sent,false)
  assert.equal((await send(line.replace('10:20','10:21'))).sent,true)
  assert.ok(reports[0].env.eventId)
  assert.ok(reports[0].installId)
})
const bug={type:'bug',title:'[自动上报] crash: [exit] code=1 uptime=3s pid=17 caller=at Server.<anonymous> (file:///C:/users/test/server.mjs:3606:13)',installId:'A',env:{version:'2.2.2',platform:'win32',eventId:'a'}}
test('设备、版本、退出码、调用位置分组，旧签名读取时重算，来源可序列化',t=>{
  const wsRoot=temp(t),store=createFeedbackStore({wsRoot})
  for(const row of [bug,{...bug,installId:'B'},{...bug,env:{...bug.env,version:'3'}},{...bug,title:bug.title.replace('code=1','code=78')},{...bug,title:bug.title.replace('3606','3607')}])store.add(row)
  assert.equal(store.summary().length,5)
  assert.ok(Array.isArray(store.summary()[0].sources))
  const file=path.join(wsRoot,'feedback','inbox.json')
  fs.writeFileSync(file,JSON.stringify({items:store.list().map(x=>({...x,signature:'old'}))}))
  const before=fs.readFileSync(file,'utf8')
  assert.equal(new Set(store.list().map(x=>x.signature)).size,5)
  assert.equal(fs.readFileSync(file,'utf8'),before)
})
test('结案须有修复与实测记录，重复回执不算复发，复发另开待办',t=>{
  const s=createFeedbackStore({wsRoot:temp(t)})
  const {id}=s.add(bug).item
  assert.ok(s.mark(id,'done').error)
  assert.ok(s.addReply(id,{kind:'resolved',text:'好了'}).error)
  assert.ok(s.mark(id,'done',{change:'修改解析',verify:' '}).error)
  assert.equal(s.mark(id,'done',{change:'修改解析',verify:'回放日志得到最新事件'}).item.status,'done')
  assert.equal(s.add(bug).item.id,id)
  const next=s.add({...bug,env:{...bug.env,eventId:'b'}}).item
  assert.equal(next.status,'open')
  assert.equal(s.list()[0].recurrenceOf,id)
  assert.equal(s.summary()[0].recurrences,1)
  assert.equal(s.list()[1].verification.change,'修改解析')
})
test('公开收件保留工单和设备，结案回信先验证再投递，三个入口共用列表',()=>{
  const read=f=>fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8')
  const server=read('server.mjs')
  assert.match(server.slice(server.indexOf('["POST", "/api/public/feedback"'),server.indexOf('["GET", "/api/mcp/config"')),/publicFeedbackInput/)
  assert.ok(server.includes('feedbackStore.validateResolution'))
  for(const f of ['pages/Gateway.tsx','components/panels/FeedbackPanel.tsx'])assert.ok(read('frontend/src/'+f).includes('<FeedbackCard'))
  assert.match(read('frontend/src/soul/FeedbackCard.tsx'),/待验证/)
})

import http from 'node:http'
import { publicFeedbackInput } from '../../engine/feedback-analysis.mjs'
import { setEnabled, telemetryHealth } from '../../engine/telemetry.mjs'

test('上报须拿到有效回执，断网后能重试，真实 HTTP 回环保留工单和构建号',async t=>{
  const dir=temp(t), box=createFeedbackStore({wsRoot:temp(t)})
  const server=http.createServer(async(req,res)=>{
    let body=''
    for await(const chunk of req) body+=chunk
    const input=publicFeedbackInput({...JSON.parse(body),replyTo:'ignored',withDiagnostics:true},'loopback')
    const saved=box.add(input)
    res.end(JSON.stringify({ok:true,id:saved.item.id}))
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const endpoint='http://127.0.0.1:'+server.address().port+'/api/public/feedback'
  setEnabled(dir,true,endpoint)
  const before=process.env.YUANSHU_BUILD_COMMIT
  process.env.YUANSHU_BUILD_COMMIT='cafebabe'
  t.after(()=>{if(before===undefined)delete process.env.YUANSHU_BUILD_COMMIT;else process.env.YUANSHU_BUILD_COMMIT=before})
  const send=fetch=>reportIncidents(dir,collect(tail),{endpoint,fetch})
  assert.equal((await send(async()=>new Response('html'))).reason,'invalid_ack')
  assert.equal((await send(async()=>{throw Error('offline')})).reason,'network_error')
  assert.equal((await send(async()=>new Response('',{status:502}))).reason,'http_502')
  assert.equal(telemetryHealth(dir).lastDecision,'failed')
  setEnabled(dir,false)
  assert.equal((await send()).reason,'disabled')
  setEnabled(dir,true,endpoint)
  assert.equal((await send()).sent,true)
  assert.equal((await send()).reason,'duplicate')
  assert.equal(telemetryHealth(dir).lastDecision,'sent')
  assert.equal(box.list().length,1)
  const [it]=box.list()
  assert.ok(it.installId && it.ticketId)
  assert.equal(it.build,'cafebabe')
  assert.equal(it.replyTo,'')
  assert.equal(it.diagnostics,null)
})
test('最新异常不夹带后续日志，同轮重启变化不重发老崩溃',async t=>{
  const dir=temp(t), reports=[]
  setEnabled(dir,true,'http://localhost/test')
  const crashTail=tail+'\n[2026/12/17 10:21:01] uncaughtException(exit/oom): Error: failed\n    at fn (server.mjs:9:6)\n[2026/12/17 10:21:02] unrelated'
  const send=restartRecent=>reportIncidents(dir,collectIncidents({crashTail,now,restartRecent}),{endpoint:'http://localhost/test',fetch:async (_,opts)=>{
    reports.push(JSON.parse(opts.body));return Response.json({ok:true,id:'test'})
  }})
  await send(0)
  await send(4)
  assert.doesNotMatch(reports[0].detail,/unrelated|启动参数/)
  assert.match(reports[1].title,/restart/)
  assert.doesNotMatch(reports[1].detail,/failed/)
})
test('方案可保存，复发按一次修复计一次，迟到旧事件不算复发',t=>{
  const s=createFeedbackStore({wsRoot:temp(t)})
  const {id}=s.add(bug).item
  assert.equal(s.mark(id,'open',{change:'复查'}).item.proposal,'复查')
  s.mark(id,'done',{change:'修复',verify:'复测通过'})
  for(const eventId of ['b','c','d'])s.add({...bug,env:{...bug.env,eventId,occurredAt:eventId==='b'?1:Date.now()+1000}})
  assert.equal(s.list()[2].recurrenceOf,undefined)
  assert.equal(s.summary()[0].recurrences,1)
})
test('手动反馈重试沿用原工单，只有有效回执才清除草稿',t=>{
  const store=createFeedbackStore({wsRoot:temp(t)})
  const input={title:'未送达',detail:'反馈',ticketId:'T-test-01',installId:'A'}
  assert.equal(store.add(input).item.id,store.add(input).item.id)
  assert.notEqual(store.add({...input,installId:'B'}).item.id,store.list().at(-1).id)
  const form=fs.readFileSync(new URL('../../frontend/src/components/panels/FeedbackPanel.tsx',import.meta.url),'utf8')
  assert.ok(form.includes('ack?.ok !== true') && form.indexOf('ack?.ok !== true')<form.indexOf('localStorage.removeItem(DRAFT_KEY)'))
})
test('设备缺失不能误报复发，重启提示不因附加文字误判为 crash',t=>{
  const s=createFeedbackStore({wsRoot:temp(t)})
  const input={type:'bug',title:'[自动上报] restart: watchdog 反复重启',detail:'pid=500'}
  const {id}=s.add(input).item
  s.mark(id,'done',{change:'修复',verify:'复测'})
  s.add(input)
  assert.equal(s.list()[0].kind,'restart')
  assert.equal(s.list()[0].recurrenceOf,undefined)
})
test('修复回信注明实际验收结果且拒绝无验证内容',async()=>{
  const {resolutionReply}=await import('../../engine/crash-triage.mjs')
  const fix={version:'2.244.11',change:'去重'}
  assert.equal(resolutionReply({fix}).ok,false)
  assert.match(resolutionReply({fix:{...fix,verify:'重复提交只落一条'}}).text,/验证结果/)
})
test('看门狗已收件但回执断开，重试沿用同一个工单，恢复后不再重发',async t=>{
  const dir=temp(t), box=createFeedbackStore({wsRoot:temp(t)}),ids=[]
  setEnabled(dir,true,'http://localhost/test')
  const send=()=>reportIncidents(dir,collectIncidents({restartRecent:4}),{endpoint:'http://localhost/test',fetch:async (_,opts)=>{
    const saved=box.add(publicFeedbackInput(JSON.parse(opts.body),'loopback'))
    ids.push(saved.item.ticketId)
    if(ids.length===1) throw Error('ack lost')
    return Response.json({ok:true,id:saved.item.id})
  }})
  assert.equal((await send()).reason,'network_error')
  assert.equal((await send()).sent,true)
  assert.equal((await send()).reason,'duplicate')
  assert.equal(ids[0],ids[1])
  assert.equal(box.list().length,1)
})
test('公开回执到达限额时已提交的工单仍能确认，新工单仍限频',t=>{
  const box=createFeedbackStore({wsRoot:temp(t)})
  const submit=n=>box.add(publicFeedbackInput({title:'问题'+n,ticketId:'工单'+n,installId:'设备'},'loopback'))
  const id=submit(1).item.id
  for(let i=2;i<=8;i++)assert.ok(submit(i).item)
  assert.equal(submit(9).error,'rate_limited')
  assert.equal(submit(1).item?.id,id)
  assert.equal(box.list().length,8)
})
test('进程退出记录使用崩溃前运行时长，将内联调用链还原成栈',()=>{
  const line=tail+' <- at Server.emit (node:events:519:28) <- at emitErrorNT (node:net:1960:4)'
  const [event]=collect(line).incidents
  assert.equal(event.report.uptimeSec,1)
  assert.equal(event.report.stack.split('\n').filter(s=>s.trimStart().startsWith('at ')).length,3)
})
test('仅有两帧的报告不会因正文重复堆栈被判成三帧可定位',async()=>{
  const {triageReport}=await import('../../engine/crash-triage.mjs')
  const stack='Error: failed\n    at fn (/opt/yuanshu/a.mjs:1:2)\n    at fn2 (/opt/yuanshu/b.mjs:3:4)'
  const env={version:'2.244.11',platform:'linux',commit:'aabbccdd',arch:'x64',node:'v22',uptimeSec:1,signature:'failed'}
  const item={kind:'crash',env,detail:'· crash: '+stack+'\n--- stack ---\n'+stack+'\n--- env ---'}
  assert.equal(triageReport({item}).matchable,false)
})
test('首轮扫描前能读到安装构建号，错误版本的标记不会用于新报告',async t=>{
  const {feedbackBuild}=await import('../../engine/telemetry.mjs')
  const root=temp(t)
  fs.writeFileSync(path.join(root,'.yuanshu-build.json'),JSON.stringify({version:'2.244.11',commit:'a'.repeat(40)}))
  assert.equal(feedbackBuild(root,'2.244.11',''),'aaaaaaaaaaaa')
  assert.equal(feedbackBuild(root,'2.244.12',''),'')
  assert.equal(feedbackBuild(root,'2.244.12','1234567890abcdef'),'1234567890ab')
  assert.equal(feedbackBuild(root,'2.244.12','invalid'),'')
})
test('没有有效构建号，即使三帧齐全也不声称已经定位',async()=>{
  const {triageReport}=await import('../../engine/crash-triage.mjs')
  const env={version:'2.244.11',platform:'linux',commit:'unknown',arch:'x64',node:'v22',uptimeSec:1,signature:'failed'}
  const item={kind:'crash',env,detail:'    at fn (/opt/yuanshu/a.mjs:1:2)\n'.repeat(3)}
  assert.equal(triageReport({item}).kind,'no_build')
})
