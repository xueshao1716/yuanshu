import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createCenter } from '../../engine/dynamic-center.mjs'
import { createNotifier } from '../../engine/notifier.mjs'
import { detectDrift } from '../../engine/watchdog-drift.mjs'

const workspace='workspace1', ts=Date.now(), sessionId='chat1', runId='run1'
const incidentId='drift-20261229T130225-efb44d'
const at=n=>new Date(ts+n).toISOString()
const picture={type:'image', source:'tool', toolName:'generate_image',model:'agnes/agnes-image-2.1-flash',
  url:'/api/ws/file?path='+encodeURIComponent('生成物\\图片\\样例.png')+'&sig=stale',
  verification:{status:'matched',width:832,height:1248,requestedSize:'1024x1536',exactSize:false}}
const reason='生成失败：绘图接口失败（模型 gpt-image-2.5-sunburst）：/v1/images/generations → 403 {"error":"private"}'
const failure={name:'generate_image',isError:true,output:reason}
const issue={title:'换个模型',runId,sessionId,code:'failing',tool:'generate_image',n:3,lastAt:ts-2000,samples:['旧摘要','第二条证据']}
const dog={workspace,ts,id:'dog',kind:'watchdog',incidentId,body:'报警'}
const legacy={workspace,id:'old',kind:'run',sessionId,key:'run:run1',ts,body:'已运行 73 秒，回到元枢查看结果'}
function fixture(t) {
  const run={id:runId,sessionId,title:'检查通道',status:'completed',startedAt:at(-73000),completedAt:at(0)}
  const events=[]
  const add=(type,data,ms=-1000)=>events.push({type,data,runId,sessionId,seq:events.length+1,ts:at(ms)})
  const wsRoot=mkdtempSync(join(tmpdir(),'report-'))
  const config={workspace,file:join(wsRoot,'d.db'),findRun:id=>id===runId?run:null,
    readEvents:()=>events,incident:id=>({id,issues:[issue]})}
  const c=createCenter(config)
  t.after(()=>c.close())
  const sent=[]
  const n=createNotifier({workspace,center:c,wsRoot,now:()=>ts,log:{},wechat:{notifyOwner:text=>sent.push(text)}})
  return {c,n,run,add,sent,config,events}
}
test('活跃会话只记动态，显示最终回复和用时，不重复推送',async t=>{
  const {c,n,run,add,sent}=fixture(t)
  add('think',{text:'private'})
  add('delta',{text:'先试一下'})
  add('tool_end',failure,-2000)
  add('media',picture)
  add('delta',{text:'已生成图片。\ntoken=private\n'})
  add('delta',{text:'下一步调整尺寸。'})
  await n.runFinished(run,{compose:async()=>null,toWechat:true})
  const row=c.list('a').items[0]
  assert.equal(row.source,'run')
  assert.match(row.title,/检查通道/)
  assert.match(row.body,/832×1248/)
  const d=c.detail('a',row.id)
  assert.equal(d.durationMs,73000)
  assert.match(d.body,/下一步调整尺寸/)
  assert.doesNotMatch(JSON.stringify(d),/private|先试一下|stale|回到元枢/)
  assert.equal(d.images.length,1)
  assert.equal(sent.length,0)
  assert.equal(n.list().length,0)
})
test('失败保留具体原因和最终说明，微信直连不在600字截断',async t=>{
  const {n,run,add,sent,c}=fixture(t)
  Object.assign(run,{status:'failed',error:'请求超时 token=private',failedAt:at(0)})
  add('delta',{text:'已尝试重新连接。'.repeat(95)+'\n请检查网络。'})
  const receipt=await n.runFinished(run,{toWechat:true})
  assert.match(sent[0],/请求超时[\s\S]*请检查网络/)
  assert.doesNotMatch(sent[0],/private/)
  assert.equal(c.detail('a',receipt.id).pending,true)
})
test('历史动态仅按工作台、通知编号、会话和轮次补齐，不重置已读',t=>{
  const {c,add,config}=fixture(t)
  const old=createCenter({...config,findRun:undefined})
  old.append(legacy)
  old.mark('a',{id:'old',read:true})
  old.close()
  add('delta',{text:'核查通过'})
  c.importEvents([{...legacy,workspace:'other'}])
  assert.doesNotMatch(c.detail('a','old').body,/核查通过/)
  c.importEvents([legacy])
  assert.match(c.detail('a','old').body,/核查通过/)
  assert.equal(c.count('a').unread,0)
  assert.equal(c.list('a').items.length,1)
  for(const e of [{sessionId:'other'},{workspace:undefined},{key:'run:../run1'}]) {
    c.importEvents([{...legacy,id:'other',...e}])
    assert.doesNotMatch(JSON.stringify(c.detail('a','other')),/核查通过/)
  }
})
test('电子狗说明权限问题和后续部分恢复：比例一致不代表尺寸一致',t=>{
  const {c,add}=fixture(t)
  add('tool_end',failure,-2000)
  add('media',picture)
  add('delta',{text:'换模型后出图，仍未达到目标。'})
  c.append(dog)
  const d=c.detail('a','dog')
  assert.match(d.body,/403/)
  assert.match(d.body,/832×1248/)
  assert.match(d.body,/1024×1536/)
  assert.match(d.body,/仍未达到目标/)
  assert.equal(d.status,'部分恢复')
  assert.equal(d.pending,true)
  assert.doesNotMatch(JSON.stringify(d),/stale|private/)
  assert.match(c.list('a').items[0].body,/部分恢复/)
})
test('无关工具成功不算恢复，早于失败的图不算恢复，后续同工具达标才解除待处理',t=>{
  const {c,add,run,n}=fixture(t)
  run.status='running'
  add('media',picture,-3000)
  add('tool_end',failure,-2000)
  add('tool_end',{name:'read',isError:false,output:'private'})
  c.append(dog)
  assert.equal(c.detail('a','dog').status,'仍失败')
  add('media',{...picture,verification:{width:1024,height:1536,requestedSize:'1024x1536',exactSize:true}},500)
  run.status='completed'
  n.runFinished(run,{minMs:100000})
  assert.equal(c.detail('a','dog').status,'已恢复')
  assert.equal(c.list('a',{pending:true}).items.length,0)
})
test('不收录外站、跨目录、非图片、跨会话事件或内部运行',t=>{
  const {c,add,events,run}=fixture(t)
  for(const url of ['https://example.com/x.png','/api/ws/file?path=生成物/图片/../secret.png','/api/ws/file?path=生成物/图片/x.svg']) add('media',{...picture,url})
  add('delta',{text:'private'})
  events.at(-1).sessionId='other'
  c.append(legacy)
  assert.doesNotMatch(JSON.stringify(c.detail('a','old')),/example|secret|svg|private/)
  run.kind='internal'
  add('delta',{text:'private'})
  c.append({...legacy,id:'internal'})
  assert.doesNotMatch(JSON.stringify(c.detail('a','internal')),/private/)
})
test('审计样例保持短格式，同时从失败事件提取模型与原因，不能附带接口原文',()=>{
  const rows=[1,2,3].map(i=>({at:ts-i*1000,ok:false,tool:'generate_image',runId,sessionId,error:reason,argsHash:'h'+i}))
  const error=detectDrift(rows,{now:ts}).issues.find(i=>i.code==='failing')
  assert.match(error.causes?.join(' ')||'',/gpt-image-2.5-sunburst.*403.*权限/)
  assert.doesNotMatch(JSON.stringify(error.causes),/private|generations/)
})
test('验收未通过不把模型自述当作交付结论，微信和历史记录都保留待处理',async t=>{
  const {n,run,add,sent,c,config}=fixture(t)
  config.delivery=()=>({verdict:'RED',summary:'缺少验证'})
  add('delta',{text:'全部做完了'})
  const receipt=await n.runFinished(run,{toWechat:true,compose:async()=>({summary:'长任务完成'})})
  const d=c.detail('a',receipt.id)
  assert.equal(d.pending,true)
  assert.match(sent[0],/缺少验证/)
  assert.doesNotMatch(sent[0],/完成|全部做完了/)
  config.delivery=()=>null
  c.importEvents(n.list())
  assert.equal(c.detail('a',receipt.id).pending,true)
})
test('没有尺寸凭据、时间早于本次告警的成功不能解除待处理',t=>{
  const {c,add}=fixture(t)
  add('tool_end',failure,-9000)
  add('media',{...picture,verification:{exactSize:true}},-8000)
  add('tool_end',{name:'generate_image',isError:false})
  add('media',{...picture,verification:{status:'matched'}})
  c.append(dog)
  assert.equal(c.detail('a','dog').pending,true)
  assert.notEqual(c.detail('a','dog').status,'已恢复')
})
test('按日期归档的中文图片在告警前、失败后生成，也应显示；不接受任意子目录',t=>{
  const {c,add}=fixture(t)
  add('tool_end',failure,-1990)
  const file='【样图】小语（测试）-人物：20岁_图片_v3.16.0.png'
  for(const folder of ['2026-12-29','其他','2026-12-29/..','2026-12-29/子目录']) {
    add('media',{...picture,url:'/api/ws/file?path='+encodeURIComponent('生成物\\图片\\'+folder+'\\'+file)+'&sig=stale'})
  }
  c.append(dog)
  c.append(legacy)
  for(const id of ['dog','old']) {
    const d=c.detail('a',id)
    assert.deepEqual(d.images.map(i=>i.path),['生成物/图片/2026-12-29/'+file])
  }
  assert.equal(c.detail('a','dog').status,'部分恢复')
})
test('电子狗有达标图但交付门未通过时继续待处理，历史回填不丢失验收结论',t=>{
  const {c,add,config}=fixture(t)
  config.delivery=()=>({verdict:'RED',summary:'仍需检查'})
  add('tool_end',failure,-2000)
  add('media',{...picture,verification:{width:1024,height:1536,requestedSize:'1024x1536',exactSize:true}})
  add('delta',{text:'全部做完了'})
  c.append(dog)
  config.delivery=()=>null
  c.importEvents([dog])
  const d=c.detail('a','dog')
  assert.equal(d.pending,true)
  assert.match(d.body,/仍需检查/)
  assert.doesNotMatch(d.body,/全部做完了/)
})
test('历史回填不能用残缺事件覆盖已保存的告警结果',t=>{
  const {c,add,events}=fixture(t)
  add('tool_end',failure,-2000)
  add('media',picture)
  add('delta',{text:'最后说明'})
  c.append(dog)
  events.splice(1)
  c.importEvents([dog])
  assert.match(c.detail('a','dog').body,/最后说明/)
})
test('打包任务保留专用通知，普通运行缺记录时不猜结果',async t=>{
  const {c,n,run,add,config}=fixture(t)
  run.clientContract={device:false}
  add('delta',{text:'private'})
  const receipt=await n.runFinished(run,{compose:()=>({title:'打包验收通过',body:'未做运行实测，未发布。'})})
  assert.equal(c.detail('a',receipt.id).body,'未做运行实测，未发布。')
  config.findRun=()=>null
  c.append(legacy)
  assert.equal(c.detail('a','old').body,legacy.body)
})
