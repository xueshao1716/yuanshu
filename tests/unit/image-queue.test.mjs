import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {setImmediate as tick} from 'node:timers/promises'

const setup = async t => {
  const {createImageQueue} = await import('../../engine/media/image-queue.mjs').catch(e=>{
    if(e.code!=='ERR_MODULE_NOT_FOUND') throw e
    return {}
  })
  assert.equal(typeof createImageQueue,'function','缺少后台出图队列')
  const file=join(mkdtempSync(join(tmpdir(),'draw-')),'q.sqlite')
  const calls=[], notifications=[]
  const open=canDispatch=>createImageQueue({file,canDispatch,generate:(input,ctx)=>new Promise((resolve,reject)=>calls.push({input,...ctx,resolve,reject})),
    notify:b=>{notifications.push(b); throw Error('offline')}})
  const q=open()
  t.after(()=>q.close())
  return {open,q,calls,notifications}
}
const input={requestId:'abc',source:'workshop',prompt:'鹈鹕',count:4,modelId:'ink',provider:'test',size:'1024x1024'}
const result={file:'生成物/图像/a.png',width:1024,height:1024}

test('重试只能读取本人原始输入；短期签名和大图不进恢复记录',async t=>{
  const {q,open}=await setup(t)
  const a=q.submit('host',input)
  const b=q.submit('host',{...input,requestId:'def',image:'/api/ws/file?path=test&sig=private'})
  assert.equal(q.retryInput('device:1',a.id),null)
  assert.equal(q.retryInput('host',a.id).prompt,input.prompt)
  q.close()
  const again=open()
  t.after(()=>again.close())
  assert.equal(again.retryInput('host',b.id),null)
  await tick()
  assert.equal(again.get(b.id).items.every(i=>i.state==='failed'),true)
})
test('恢复时已撤权的请求不再发送',async t=>{
  const {q,open,calls}=await setup(t)
  const {id}=q.submit('device:1',input)
  q.close()
  const again=open(()=>false)
  t.after(()=>again.close())
  await tick()
  assert.equal(calls.length,0)
  assert.equal(again.get(id).items[0].state,'failed')
})

test('并发三槽，回执先返回，乱序结果原位显示，队中取消不派发，通知失败不重画',async t=>{
  const {q,calls,notifications}=await setup(t)
  const {id,items}=q.submit('host',input)
  assert.equal(items.length,4)
  assert.equal(calls.length,0)
  await tick()
  assert.equal(calls.length,3)
  assert.equal(q.get(id).items[3].ahead,0)
  q.cancel(id,3)
  calls[1].resolve(result)
  await tick()
  assert.equal(q.get(id).items[1].file,result.file)
  assert.equal(notifications.length,0)
  q.cancel(id)
  assert.equal(calls[0].signal.aborted,true)
  assert.equal(q.get(id).items[0].state,'stopping')
  calls[0].resolve(result)
  calls[2].reject(Error('https://example.org?token=secret'))
  await tick()
  const b=q.get(id)
  assert.equal(b.items[0].late,true)
  assert.deepEqual(b.items.map(i=>i.state),['done','done','unknown','cancelled'])
  assert.equal(calls.length,3)
  assert.equal(notifications.length,1)
  assert.ok(!JSON.stringify(b).includes('secret'))
  assert.ok(!JSON.stringify(b).includes(input.prompt))
})

test('重复登记返回同一批次，参数冲突拒绝，不同身份互不覆盖',async t=>{
  const {q,calls}=await setup(t)
  const x={...input,count:1}
  const b=q.submit('host',x)
  assert.equal(q.submit('host',x).id,b.id)
  assert.throws(()=>q.submit('host',input),{status:409})
  assert.notEqual(q.submit('device:1',x).id,b.id)
  await tick()
  assert.equal(calls.length,2)
})

test('重新打开只恢复尚未派发的完整输入，不重发已经派发的项',async t=>{
  const {q,calls,open}=await setup(t)
  const {id}=q.submit('host',input)
  await tick()
  q.close()
  const restored=open()
  t.after(()=>restored.close())
  await tick()
  assert.equal(restored.get(id).items[0].state,'unknown')
  assert.equal(calls.length,4)
  assert.equal(calls[3].input.prompt,input.prompt)
  calls[3].resolve(result)
  await tick()
  assert.equal(restored.get(id).items[3].state,'done')
  assert.equal(restored.submit('host',input).id,id)
})

test('明确拒绝和连接中断分开处理；不保存远程结果或错误详情',async t=>{
  const {q,calls}=await setup(t)
  const {id}=q.submit('host',{...input,count:3})
  await tick()
  calls[0].reject(Object.assign(Error('secret'),{status:429}))
  calls[1].reject(Error('network'))
  calls[2].resolve({file:'https://example.org?token=secret'})
  await tick()
  assert.deepEqual(q.get(id).items.map(i=>i.state),['failed','unknown','failed'])
  assert.ok(!JSON.stringify(q.list()).includes('secret'))
})
