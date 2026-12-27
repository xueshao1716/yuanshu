import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {initMediaApi,generateImage} from '../../engine/media/api.mjs'
import {runImageCandidates} from '../../engine/media/routing.mjs'

async function setup(t) {
  const state={gets:0,posts:[],ids:['gpt-image-1'],status:200,key:'fixture'}
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Content-Type','application/json')
    if(req.method==='GET' && req.url==='/v1/models'){
      state.gets++
      state.onRead?.()
      if(state.hang) return
      res.writeHead(state.status)
      return res.end(JSON.stringify({data:state.ids.map(id=>({id}))}))
    }
    let raw=''
    for await(const chunk of req) raw+=chunk
    state.posts.push(JSON.parse(raw).model)
    res.end(JSON.stringify({data:[{b64_json:'AA=='}]}))
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>{server.closeAllConnections();server.close();initMediaApi()})
  const models=['gpt-image-1','gpt-image-2','manual'].map(id=>({
    id,discoverySource:id==='manual'?'manual':'catalog'
  }))
  initMediaApi({resolveAuth:()=>({key:state.key,baseUrl:'http://127.0.0.1:'+server.address().port+'/v1'}),
    readJsonFile:()=>({relay:{models}})})
  return state
}
const draw=(id,opts)=>generateImage('relay',id,'pelican','1024x1024',undefined,opts)

test('专用协议也在请求前检查授权，不依赖诊断回调',async t=>{
  const s=await setup(t)
  await assert.rejects(generateImage('minimax','image-01','pelican','1024x1024',undefined,{
    beforeDispatch(){throw Object.assign(Error('revoked'),{code:'IMAGE_REVOKED'})}
  }),{code:'IMAGE_REVOKED'})
  assert.equal(s.gets,0)
  assert.equal(s.posts.length,0)
})

test('目录超时停止本次绘图，下一次查询可恢复',{timeout:30000},async t=>{
  const s=await setup(t)
  s.hang=true
  await assert.rejects(draw('gpt-image-1'),{code:'IMAGE_CATALOG_UNAVAILABLE'})
  assert.equal(s.posts.length,0)
  s.hang=false
  await draw('gpt-image-1')
  assert.equal(s.gets,2)
  assert.deepEqual(s.posts,['gpt-image-1'])
})

test('指定目录型号消失时不生成；目录恢复后新任务重新核对',async t=>{
  const s=await setup(t)
  await assert.rejects(draw('gpt-image-2'),{code:'IMAGE_MODEL_MISSING'})
  assert.equal(s.posts.length,0)
  s.ids.push('gpt-image-2')
  await draw('gpt-image-2')
  assert.equal(s.gets,2)
  assert.deepEqual(s.posts,['gpt-image-2'])
})
test('目录失败、空目录不是下架证据；不发生成请求，手填不受影响',async t=>{
  const s=await setup(t)
  for(const status of [200,403,502]){
    s.ids=[];s.status=status
    await assert.rejects(draw('gpt-image-1'),{code:'IMAGE_CATALOG_UNAVAILABLE'})
  }
  await draw('manual')
  assert.equal(s.gets,3)
  assert.deepEqual(s.posts,['manual'])
})
test('并发合并查目录，单张撤销不影响其他两张，不跨账号复用',async t=>{
  const s=await setup(t)
  const ctrl=new AbortController()
  const a=draw('gpt-image-1',{signal:ctrl.signal})
  const rest=[draw('gpt-image-1'),draw('gpt-image-1')]
  s.key='different'
  rest.push(draw('gpt-image-1'))
  s.onRead=()=>ctrl.abort()
  await Promise.all([assert.rejects(a,{name:'AbortError'}),...rest])
  assert.equal(s.gets,2)
  assert.equal(s.posts.length,3)
})
test('目录查询期间撤回授权，派发前停止',async t=>{
  const s=await setup(t)
  let allowed=true
  s.onRead=()=>{allowed=false}
  await assert.rejects(draw('gpt-image-1',{beforeDispatch(){
    if(!allowed) throw Object.assign(Error('revoked'),{code:'IMAGE_REVOKED'})
  }}),{code:'IMAGE_REVOKED'})
  assert.equal(s.posts.length,0)
})
test('自动选路只跳过确定缺失的型号，目录异常不切换',async t=>{
  const s=await setup(t)
  const run=()=>runImageCandidates(['gpt-image-2','gpt-image-1'].map(id=>({provider:'relay',id})),m=>draw(m.id))
  assert.equal((await run()).model,'relay/gpt-image-1')
  s.status=502
  assert.equal((await run()).attempts.length,1)
  assert.deepEqual(s.posts,['gpt-image-1'])
})
