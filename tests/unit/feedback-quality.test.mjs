import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { pathToFileURL } from 'node:url'
import { createFeedbackStore } from '../../engine/feedback.mjs'
import { publicFeedbackInput } from '../../engine/feedback-analysis.mjs'
import * as telemetry from '../../engine/telemetry.mjs'
import * as packaging from '../../engine/install-update.mjs'
import { feedbackJob } from '../../engine/feedback-job.mjs'
import { projectFrames } from '../../engine/crash-triage.mjs'

function temp(t) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-quality-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  return dir
}
const sample={type:'bug',title:'[自动上报] crash: 启动异常',env:{platform:'linux'}}
const incident=()=>telemetry.collectIncidents({version:'2.244.11',crashTail:
  '[exit] code=1 uptime=3s pid=12 caller=at main (file:///home/test-person/yuanshu/server.mjs:3:2)'})

test('公开入口不能指定本机来源，手动提交与建议独立分类',t=>{
  const box=createFeedbackStore({wsRoot:temp(t)})
  box.add(publicFeedbackInput({...sample,source:'local',category:'local'},'loopback'))
  box.add({...sample,type:'idea'})
  box.add({...sample,title:'本机遇到闪退',withDiagnostics:true})
  box.add(publicFeedbackInput({...sample,title:'请求超时'},'loopback'))
  assert.deepEqual(box.list().map(x=>x.category),['feedback','feedback','idea','external'])
  assert.equal(box.summary().find(x=>x.sources.includes('public')&&x.kind==='crash').category,'external')
})

test('本地采集独立去重，不消耗上报额度，公开入口不能覆盖同一事件',t=>{
  const root=temp(t),box=createFeedbackStore({wsRoot:root})
  assert.equal(typeof telemetry.recordLocalIncidents,'function')
  const event=incident()
  for(let n=0;n<2;n++)telemetry.recordLocalIncidents(box,event)
  assert.equal(box.list().length,1)
  assert.equal(box.list()[0].category,'local')
  assert.equal(telemetry.shouldReport(root,event).ok,true)
  assert.doesNotMatch(box.list()[0].detail,/test-person/)
  box.add(publicFeedbackInput(box.list()[0],'loopback'))
  assert.deepEqual(box.list().map(x=>x.category),['external','local'])
})

test('本机记录无需外部回信，不带原始异常文本或用户目录',t=>{
  const root=temp(t),box=createFeedbackStore({wsRoot:root})
  box.add({type:'bug',source:'local',title:'内部问题'})
  assert.equal(feedbackJob({wsRoot:root,now:Date.now()+3*86400000}).state,'running')
  telemetry.recordLocalIncidents(box,telemetry.collectIncidents({crashTail:
    'uncaughtException(exit/oom): Error: personal-message\n    at fn (C:\\Users\\example\\yuanshu\\engine\\a.mjs:12:4)'}))
  const row=box.list()[0]
  assert.doesNotMatch(JSON.stringify(row),/example|personal-message/)
  assert.match(row.detail,/a.mjs:12:4/)
  assert.equal(projectFrames(row.detail)[0]?.loc,'/yuanshu/engine/a.mjs:12:4')
})

test('两端打包清单包含反馈依赖，隔离安装目录通过环境配置回环收发、开关和去重',async t=>{
  assert.equal(typeof packaging.installerFiles,'function')
  const root=path.resolve(import.meta.dirname,'../..')
  for(const f of ['build.mjs','build-linux.mjs']){
    const src=fs.readFileSync(path.join(root,'installer',f),'utf8')
    assert.ok(src.includes('installerFiles(gitList, REPO)'))
  }
  const stage=temp(t)
  const files=packaging.installerFiles(args=>args.length?[]:['server.mjs','engine/telemetry.mjs'],root)
  assert.ok(!files.includes('engine/unused.mjs'))
  for(const f of files.filter(f=>f.startsWith('engine/'))){
    fs.mkdirSync(path.dirname(path.join(stage,f)),{recursive:true})
    fs.copyFileSync(path.join(root,f),path.join(stage,f))
  }
  const load=name=>import(pathToFileURL(path.join(stage,'engine',name+'.mjs')))
  const client=await load('telemetry')
  const box=(await load('feedback')).createFeedbackStore({wsRoot:temp(t)})
  const dir=temp(t)
  const receiver=http.createServer(async(req,res)=>{
    let body=''
    for await(const chunk of req)body+=chunk
    if(req.url!=='/api/public/feedback'){res.writeHead(404);return res.end()}
    const result=box.add(publicFeedbackInput(JSON.parse(body),'loopback'))
    res.end(JSON.stringify({ok:true,id:result.item.id}))
  })
  await new Promise(resolve=>receiver.listen(0,'127.0.0.1',resolve))
  const saved=process.env.YUANSHU_FEEDBACK_URL
  t.after(()=>{
    receiver.close()
    if(saved===undefined)delete process.env.YUANSHU_FEEDBACK_URL
    else process.env.YUANSHU_FEEDBACK_URL=saved
  })
  delete process.env.YUANSHU_FEEDBACK_URL
  const send=()=>client.reportIncidents(dir,incident())
  assert.equal((await send()).reason,'no_endpoint')
  process.env.YUANSHU_FEEDBACK_URL='http://127.0.0.1:'+receiver.address().port+'/api/public/feedback'
  client.setEnabled(dir,false)
  assert.equal((await send()).reason,'disabled')
  assert.equal(box.list().length,0)
  client.setEnabled(dir,true)
  assert.equal((await send()).sent,true)
  assert.equal((await send()).reason,'duplicate')
  assert.equal(box.list().length,1)
  const [row]=box.list()
  assert.equal(row.category,'external')
  assert.doesNotMatch(JSON.stringify(row),/test-person/)
  assert.match(row.detail,/server.mjs:3:2/)
})
