import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createNotifier } from '../../engine/notifier.mjs'
import { createCenter } from '../../engine/dynamic-center.mjs'
import { dynamicRoutes } from '../../engine/dynamic-routes.mjs'

const workspace = 'abcd123456789abc'
const ts = Date.now()
const event = (id, extra = {}) => ({ id, ts, kind:'task', key:'task:abc:old', title:'旧标题', body:'旧通知', ...extra })
const incidentId = 'drift-20261226T120000-abcdef'
const dog = (id, delta=0) => event(id,{kind:'watchdog', ts:ts+delta, body:'· 详情：/api/watchdog/drift/'+incidentId})
function fixture() {
  const task = {id:'abc',label:'资讯',history:[{queueId:'new',status:'ok',result:'新结果'},
    {queueId:'old',status:'error',result:'超时 token=secret E:\\data\\private'}]}
  const issue = {title:'打包', detail:'下载连续失败 3 次',runId:'run1',sessionId:'chat',code:'fail',samples:['请求超时']}
  const config = {workspace, now:()=>ts+700000, file:join(mkdtempSync(join(tmpdir(),'dyn-')),'events.db'),
    findTask:id=>id===task.id?task:null, incident:id=>id===incidentId?{id,issues:[issue]}:null}
  return {config,task,issue,c:createCenter(config)}
}
test('旧通知按明确编号幂等导入，原件过期不串到下一次，不导入外部工作台',()=>{
  const {c,config,task}=fixture()
  const batch=[event('one'),dog('dog'),event('other',{workspace:'outside'}),event('foreign',{key:'auto-report'})]
  assert.deepEqual(c.importEvents(batch),{imported:2,exists:0,summary:0,skipped:2})
  assert.equal(c.importEvents(batch).exists,2)
  assert.equal(c.list('host').unread,0)
  assert.match(c.detail('host','one').title,/资讯.*失败/)
  assert.match(c.detail('host','dog').title,/打包.*下载/)
  assert.doesNotMatch(JSON.stringify(c.list('host')), /secret|private|\/api\//)
  task.history.pop()
  c.close()
  const reopened=createCenter(config)
  const d=reopened.detail('host','one')
  assert.equal(d.original,null)
  assert.match(d.body,/超时/)
  assert.doesNotMatch(JSON.stringify(d),/新结果/)
  reopened.close()
})
test('动态任务详情保留完整结果，列表仍只显示短摘要',()=>{
  const {c,task}=fixture()
  const result=Array.from({length:24},(_,i)=>`第${i+1}段：已完成具体核查并记录结果，后续安排也已说明。`).join('\n\n')
  task.history=[{queueId:'long',status:'ok',result}]
  c.append(event('long-task',{key:'task:abc:long',body:'短通知摘要'}))
  const detail=c.detail('host','long-task')
  assert.ok(detail.body.includes('第24段：已完成具体核查并记录结果，后续安排也已说明。'))
  assert.equal(detail.original.result,result)
  assert.equal(detail.body,result)
  const preview=c.list('host').items[0].body
  assert.ok(preview.length>160 && preview.length<=420 && preview.endsWith('…'))
  c.close()
})
test('晚报按 task 发送：动态与微信保留段落、列表前后说明和末段，只记一条动态',async t=>{
  const {c,task,config}=fixture()
  t.after(()=>c.close())
  task.label='晚报'
  const sent=[]
  const n=createNotifier({center:c,workspace,wsRoot:config.file,now:()=>ts,log:{},wechat:{notifyOwner:async text=>sent.push(text)}})
  const body=['今天完成了素材核查。','- 核查通过。', ...Array.from({length:100},(_,i)=>`第${i+1}项：已核对今日记录，具体数量和结果以原件为准。`),'待处理：明早确认发版。'].join('\n\n')
  task.history=[{queueId:'long',status:'ok',result:body}]
  const receipt=await n.notify({...event('ignored',{key:'task:abc:long',body}),toWechat:true})
  assert.equal(c.list('host').items.length,1)
  assert.equal(c.detail('host',receipt.id).body===body,true)
  assert.equal(sent.length,1)
  assert.ok(sent.join('\n').includes('今天完成了素材核查。\n\n• 核查通过。'))
  assert.match(sent.at(-1),/第100项：[\s\S]*待处理：明早确认发版。/)
})
test('晚报后半段也要脱敏，原记录过期仍能回看结论，不重复保存大段分组键',async t=>{
  const {c,task,config}=fixture()
  t.after(()=>c.close())
  const sent=[]
  const n=createNotifier({center:c,workspace,wsRoot:config.file,now:()=>ts,log:{},wechat:{notifyOwner:async text=>sent.push(text)}})
  const body='核对完毕。'.repeat(200)+'\n密码：测试占位\n明早确认。'
  task.history=[{queueId:'long',status:'ok',result:body}]
  const receipt=await n.notify({...event('report',{key:'task:abc:long',body}),toWechat:true})
  task.history=[]
  const detail=c.detail('host',receipt.id)
  for(const text of [detail.body,n.list()[0].body,sent[0]]) {
    assert.doesNotMatch(text,/测试占位/)
    assert.match(text,/明早确认。/)
  }
  assert.ok(detail.group.length<200)
})
test('电子狗保留实际 bash 失败次数与退出码，不暴露命令或凭据',()=>{
  const {c,issue}=fixture()
  Object.assign(issue,{code:'failing',tool:'bash',n:3,detail:'bash 连续失败 3 次',
    samples:['`curl https://hidden.test` 退出码 28（“超时 token=private”）']})
  c.append(dog('real'))
  const d=c.detail('host','real')
  assert.match(d.title,/打包.*bash 连续失败 3 次/)
  assert.match(d.body,/退出码 28.*超时/)
  assert.doesNotMatch(JSON.stringify(d),/curl|hidden\.test|private/)
  c.close()
})
test('读状态和待处理分离，快照边界保护新消息，组以首条为准',()=>{
  const {c,issue}=fixture()
  c.append(dog('a')); c.append(dog('b',550000)); c.append(dog('c',610000))
  const {through,items}=c.list('host')
  assert.equal(items.length,2)
  assert.deepEqual(items[1].members.map(m=>m.id),['b','a'])
  issue.runId='run2'
  c.append(dog('d',620000))
  c.mark('host',{through})
  assert.equal(c.list('host').unread,1)
  assert.equal(c.list('device:x').unread,4)
  assert.equal(c.list('host',{pending:true}).items.length,3)
  c.mark('host',{id:'a',read:false})
  assert.equal(c.list('host').unread,2)
  assert.equal(c.list('host',{source:'task'}).items.length,0)
  c.close()
})
test('缺编号不猜测；普通主动汇报不是定时任务；保留期、数量、重复事件',()=>{
  const {config,c}=fixture()
  c.close()
  const db=createCenter({...config,limit:2})
  db.append(event('out',{ts:ts-91*86400000}))
  db.append(event('auto',{key:'auto-report'}))
  assert.equal(db.list('host').unread,1)
  assert.equal(db.detail('host','auto').source,'companion')
  db.append(event('lost',{kind:'watchdog',body:'/api/watchdog/drift/latest'}))
  db.append(event('new')); db.append(event('new'))
  assert.equal(db.list('host').unread,2)
  assert.equal(db.detail('host','lost').original,null)
  assert.equal(db.detail('host','auto'),null)
  db.close()
})
test('先保存再扇出，失败仍送达且能补写，历史补发不再弹窗',async()=>{
  const {c,config}=fixture()
  let broken=true
  const n=createNotifier({wsRoot:join(config.file,'ws'),workspace,center:{append:e=>{
    if(broken) throw Error('disk')
    return c.append(e)
  }},log:{warn(){}}})
  const r=await n.notify(event('input'))
  assert.equal(n.list()[0].historyFailed,true)
  broken=false
  c.importEvents(n.list())
  assert.equal(c.detail('host',r.id).read,false)
  await n.notify(event('input'))
  assert.match(n.list()[1].title,/资讯/)
  const frames=[]
  n.subscribe({writeHead(){},write:s=>frames.push(s)},{on:(_,cb)=>cb()},0)
  assert.match(frames[0],/"replay":true/)
  c.close()
})
test('通知流打开后撤销查看权，后续消息不再发给该设备',async()=>{
  const {c,config}=fixture()
  const n=createNotifier({wsRoot:join(config.file,'ws'),workspace,center:c})
  let allowed=true,closed=false
  const frames=[]
  n.subscribe({writeHead(){},write:s=>frames.push(s),end:()=>{closed=true}},
    {on(){}},0,()=>allowed)
  allowed=false
  await n.notify(event('later'))
  assert.equal(closed,true)
  assert.equal(n.clients,0)
  assert.equal(frames.some(f=>f.includes('event: notify')),false)
  c.close()
})
test('未认证、撤权、工作台不匹配均拒绝；不使用客户端自报身份',async()=>{
  const {c}=fixture()
  c.append(event('one'))
  let actor=null
  const routes=dynamicRoutes({center:c,actorOf:()=>actor,json:(_,status,data)=>({status,data}),readBody:r=>r})
  const call=(path,query='',body={})=>routes.find(r=>r[1]==='/api/dynamics'+path)[2]({},body,new URL('http://test/?'+query))
  assert.equal((await call('')).status,403)
  actor='device:one'
  assert.equal((await call('/detail','workspace=wrong&id=one')).status,409)
  assert.equal((await call('/read','',{workspace,id:'one',read:true,actor:'host'})).status,200)
  assert.equal(c.list('host').unread,1)
  actor=null
  assert.equal((await call('/detail','workspace='+workspace+'&id=one')).status,403)
  c.close()
})
