import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, mkdirSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setImmediate as tick} from 'node:timers/promises'
import {createMediaToolExecutor, mediaExtraExecutors} from '../../engine/media/channels.mjs'
import {createUnifiedToolExecutorGuarded} from '../../engine/tools/unified-tools.mjs'
import {snapshot} from '../../engine/dynamic-snapshot.mjs'
import {runYuanshuToolRound} from '../../engine/yuanshu-loop.mjs'

test('真实工具轮次在受理后让出聊天，事件不携带派发能力',async()=>{
  const events=[]
  const execute=createMediaToolExecutor({generateMediaAsync:()=>assert.fail('不应同步绘图')})
  const result=await runYuanshuToolRound({
    toolCalls:[{id:'draw',function:{name:'generate_image',arguments:JSON.stringify({prompt:'骑车的鹈鹕',count:3})}}],
    execute,onToolEnd:(...args)=>events.push(args),
    executionContext:{sessionId:'chat',runId:'r',enqueueImage:()=>({id:'batch'})}
  })
  assert.match(result.stop?.text||'',/后台/)
  assert.match(result.history.at(-1).content,/image-batch:batch/)
  assert.equal(events[0][4].enqueueImage,undefined)
})

test('普通聊天只等受理，依赖即时 URL 的调用仍走同步通道',async()=>{
  let sync=0, queued
  const exec=createMediaToolExecutor({generateMediaAsync:async()=>{sync++;return {url:'saved'}}})
  const args={prompt:'骑车的鹈鹕',aspect_ratio:'2:3',count:3}
  const ctx={enqueueImage:b=>{queued=b;return {id:'batch'}}}
  const receipt=await exec('generate_image',args,ctx)
  assert.equal(receipt.media,undefined)
  assert.match(receipt.text,/已受理，未完成/)
  assert.equal(queued.size,'1024x1536')
  assert.equal(queued.count,3)
  assert.equal((await exec('generate_image',{...args,wait_for_result:true},ctx)).media.url,'saved')
  assert.equal((await exec('generate_image',args)).media.url,'saved')
  assert.equal(sync,2)
})

test('动态只从结构化键定位批次，正文不决定打开对象',()=>{
  const id='ac0f524f-4529-4584-83a2-516df7697767'
  assert.equal(snapshot({kind:'image',key:'image:'+id},{}).batchId,id)
  assert.equal(snapshot({kind:'image',body:'image:'+id},{}).batchId,undefined)
})

async function setup(t,enabled=true,overrides={}) {
  const {createImageBatches}=await import('../../engine/media/image-batches.mjs')
  const root=mkdtempSync(join(tmpdir(),'batch-'))
  const calls=[],events=[]
  const service=createImageBatches({root,file:join(root,'queue.sqlite'),workspace:'home',enabled,
    models:()=>[{provider:'local',id:'gpt-image-1'}],can:(actor,cap)=>actor==='host'||cap==='view',
    notify:e=>events.push(e),generateImage:async(...args)=>{calls.push(args);return 'data:image/png;base64,AA=='},
    saveArtifact:async()=>{
      mkdirSync(join(root,'生成物','图片'),{recursive:true})
      writeFileSync(join(root,'生成物','图片','a.png'),Buffer.from('89504e470d0a1a0a0000000d494844520000004000000040','hex'))
      return {local:true,url:'/api/ws/file?path=生成物/图片/a.png&sig=private'}
    },stats:async()=>({stddev:0,dominantShare:1}),...overrides})
  t.after(()=>service.close())
  const routes=service.routes({actorOf:r=>r.actor,readBody:r=>r.body,json:(_,status,data)=>({status,data})})
  const run=(method,actor,body={},suffix='')=>routes.find(([m,p])=>m===method&&p==='/api/image-batches'+suffix)[2](null,{actor,body},new URL('http://local/?'+new URLSearchParams(body)))
  return {run,calls,events,service}
}
const body={workspace:'home',source:'canvas',position:'node1',prompt:'test',requestId:'abc',size:'1024x1024',image:'data:image/png;base64,AA=='}

test('队列按实际选中的通道解析 Banana 2.1 画幅；不向其他通道放宽尺寸',async t=>{
  const id='nano-banana-2.1-2k'
  let provider='dragon'
  const {run,calls}=await setup(t,true,{models:()=>[{provider,id}]})
  const input={...body,prompt:'用 Nano Banana 2.1 2K 画猫',image:undefined,size:undefined,aspect_ratio:'2:3'}
  const first=await run('POST','host',input)
  await tick()
  assert.equal(first.data.size,'1024x1536')
  assert.deepEqual(calls[0].slice(0,4),['dragon',id,input.prompt,'1024x1536'])
  provider='relay'
  const conflict=await run('POST','host',{...input,requestId:'different',size:'1024x1536'})
  assert.equal(conflict.status,400)
  assert.equal(calls.length,1)
})

test('自动后台绘图跳过目录缺失项，记录实际型号，重放不重发',async t=>{
  const seen=[]
  const {run,events}=await setup(t,true,{
    models:()=>[{provider:'gone',id:'gpt-image-2'},{provider:'live',id:'gpt-image-1'}],
    generateImage:async provider=>{
      seen.push(provider)
      if(provider==='gone') throw Object.assign(Error('private'),{code:'IMAGE_MODEL_MISSING'})
      return 'saved'
    }
  })
  const request={...body,image:undefined,count:3}
  const first=await run('POST','host',request)
  await tick()
  const replay=await run('POST','host',request)
  assert.equal(replay.data.id,first.data.id)
  assert.equal(replay.data.provider,'live')
  assert.equal(replay.data.modelId,'gpt-image-1')
  assert.equal(seen.filter(x=>x==='live').length,3)
  assert.equal(events.length,1)
  assert.match(events[0].title,/3\/3/)
})
test('指定模型和参考图不换通道；拒绝、未知和目录异常给出脱敏原因',async t=>{
  let fault
  const seen=[]
  const {run,events}=await setup(t,true,{
    models:()=>[{provider:'gone',id:'gpt-image-2'},{provider:'live',id:'gpt-image-1'}],
    generateImage:async provider=>{
      seen.push(provider)
      throw Object.assign(Error('https://private.example?token=secret'),fault)
    }
  })
  for(const [error,state,reason] of [
    [{code:'IMAGE_MODEL_MISSING'},'failed',/模型不可用.*未发送/],
    [{code:'IMAGE_CATALOG_UNAVAILABLE',catalogStatus:403},'failed',/目录.*403.*未发送/],
    [{status:502},'unknown',/上游服务异常.*502.*可能已计费/],
    [{status:429},'failed',/限流.*429/],
    [{status:408},'unknown',/超时.*408.*可能已计费/],
    [{code:'IMAGE_MODEL_MISSING'},'failed',/模型不可用.*未发送/],
  ]){
    fault=error
    const requestId='test-'+events.length
    const request=events.length===0?{...body,provider:'gone',image:undefined}:events.length===5?body:{...body,image:undefined}
    const {data}=await run('POST','host',{...request,requestId})
    await tick()
    const b=(await run('GET','host',{workspace:'home',id:data.id})).data
    assert.equal(b.items[0].state,state)
    assert.match(events.at(-1).body,reason)
    assert.doesNotMatch(JSON.stringify([events,b]),/private|secret/)
  }
  assert.deepEqual(seen,Array(6).fill('gone'))
})
test('改选后的手工重试沿用实际型号，不再切换渠道',async t=>{
  const seen=[]
  const {run,events}=await setup(t,true,{
    models:()=>[{provider:'gone',id:'gpt-image-3'},{provider:'live',id:'gpt-image-2'},{provider:'other',id:'gpt-image-1'}],
    generateImage:async (provider,id,prompt,size,image,opts)=>{
      seen.push(provider)
      if(provider==='gone'||seen.length===3) throw Object.assign(Error('missing'),{code:'IMAGE_MODEL_MISSING'})
      opts.beforeDispatch?.()
      throw Object.assign(Error('no'),{status:429})
    }
  })
  const {data}=await run('POST','host',{...body,image:undefined})
  await tick()
  await run('POST','host',{workspace:'home',retry:data.id,slot:0,requestId:'retry'})
  await tick()
  assert.deepEqual(seen,['gone','live','live'])
  assert.equal(events.length,2)
})
test('一个槽位已派发，其他槽位不得另选供应商',async t=>{
  const seen=[]
  const {run,events}=await setup(t,true,{
    models:()=>[{provider:'one',id:'gpt-image-2'},{provider:'two',id:'gpt-image-1'}],
    generateImage:async (provider,id,prompt,size,image,opts)=>{
      seen.push(provider)
      if(seen.length>1) throw Object.assign(Error('missing'),{code:'IMAGE_MODEL_MISSING'})
      opts.beforeDispatch?.()
      return 'saved'
    }
  })
  await run('POST','host',{...body,image:undefined,count:2})
  await tick()
  assert.deepEqual(seen,['one','one'])
  assert.match(events[0].title,/1\/2/)
})

test('查看、提交、停止分权，校验工作台；保存后只返回本地引用和实测核验',async t=>{
  const {run,calls,events}=await setup(t)
  assert.equal((await run('GET',null)).status,403)
  assert.equal((await run('POST','viewer',body)).status,403)
  assert.equal((await run('POST','host',{...body,workspace:'other'})).status,409)
  const {status,data}=await run('POST','host',body)
  assert.equal(status,202)
  assert.equal((await run('POST','viewer',{id:data.id,workspace:'home'},'/cancel')).status,403)
  await tick()
  const {data:b}=await run('GET','viewer',{workspace:'home',id:data.id})
  assert.equal(b.items[0].width,64)
  assert.match(b.items[0].note,/空白/)
  assert.equal(calls[0][4],body.image)
  assert.ok(calls[0][5].signal)
  assert.equal(events.length,1)
  assert.equal(snapshot(events[0],{}).batchId,b.id)
  assert.ok(!JSON.stringify([events,b]).includes('private'))
  assert.ok(!JSON.stringify(events).includes('test'))
})
test('关闭入口仍可查询，不派发新任务',async t=>{
  const {run,calls}=await setup(t,false)
  assert.equal((await run('GET','host')).data.enabled,false)
  assert.equal((await run('POST','host',body)).status,409)
  assert.equal(calls.length,0)
})

test('聊天三张先受理，控制设备停止中间一张；重放不重画，乱序成品只发一条动态',async t=>{
  const jobs=[]
  const {service,run,events}=await setup(t,true,{
    can:(actor,cap)=>actor==='host'||(actor==='phone'&&['view','control'].includes(cap)),
    generateImage:async(...args)=>new Promise((resolve,reject)=>{
      const {signal}=args.at(-1)
      signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
      jobs.push({signal,resolve})
    })
  })
  const execute=createUnifiedToolExecutorGuarded({extraExecutors:mediaExtraExecutors({
    generateMediaAsync:()=>assert.fail('不能走同步通道')
  })})
  const round=()=>runYuanshuToolRound({
    toolCalls:[{id:'draw',function:{name:'generate_image',arguments:JSON.stringify({prompt:'骑车的鹈鹕',count:3})}}],
    execute,executionContext:{sessionId:'s1',runId:'r1',
      enqueueImage:input=>service.enqueue('host',{...input,position:'s1',requestId:'chat:r1'})}
  })
  const result=await round()
  assert.match(result.stop?.text||'',/后台/)
  const [batch]=(await run('GET','phone')).data.batches
  assert.equal(batch.position,'s1')
  assert.equal(batch.source,'chat')
  assert.ok(result.history.at(-1).content.includes('[image-batch:'+batch.id+']'))
  await round()
  assert.equal(jobs.length,3)
  const target={workspace:'home',id:batch.id}
  assert.equal((await run('POST','phone',{...target,slot:1},'/cancel')).status,202)
  assert.deepEqual(jobs.map(j=>j.signal.aborted),[false,true,false])
  jobs[2].resolve('data:image/png;base64,AA==')
  await tick()
  assert.equal(events.length,0)
  assert.equal((await run('GET','phone',target)).data.items[2].state,'done')
  jobs[0].resolve('data:image/png;base64,AA==')
  await tick()
  const {items}=(await run('GET','host',target)).data
  assert.deepEqual(items.map(i=>i.state),['done','unknown','done'])
  assert.deepEqual(items.map(i=>!!i.url),[true,false,true])
  assert.equal(events.length,1)
  assert.equal(snapshot(events[0],{}).batchId,batch.id)
  assert.match(events[0].title,/2\/3/)
})
