import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {normalizeCanvasDoc} from '../../engine/canvas.mjs'
import * as canvas from '../../frontend/src/lib/canvas-nodes.mjs'

function includes(file,...needles) {
  const lines=readFileSync(new URL('../../frontend/src/'+file,import.meta.url),'utf8').split('\n')
  for(const text of needles) assert.ok(lines.some(line=>line.includes(text)),file+' 缺少 '+text)
}
test('各入口使用同一张卡，动态只定位指定批次，聊天匹配原会话',()=>{
  includes('components/chat/Message.tsx','<ImageBatch','generate_image','currentSessionId')
  includes('components/DynamicCenter.tsx','<ImageBatch','detail.batchId','<ImageStrip')
  includes('components/panels/GeneratePanel.tsx','<ImageBatch','submitImage','MediaApi.image')
  includes('components/cards/CanvasNodeCard.tsx','<ImageBatch','node.url','getMediaTicket','!imageBatchId')
  includes('pages/Canvas.tsx','submitImage','applyCanvasImage','MediaApi.video','useCanvasHistory')
})
test('移动端导航的防误触逻辑只拦截导航内部，不拦截外部弹窗和任务条',()=>{
  includes('AppLayout.tsx','if (!e.currentTarget.contains(e.target as Node)) return','navDownY.current < top - 1')
})
test('解码后显影，暂停离屏动画；只轮询查询，提交断线不重放',()=>{
  includes('api.ts',"path.startsWith('/api/image-batches')")
  includes('lib/image-batches.ts','deliveryScope','refreshInterval','requestId')
  includes('components/ImageBatch.tsx','.decode()', 'IntersectionObserver','window.confirm','停止整批')
  includes('components/image-batch.css','prefers-reduced-motion','animation-play-state','object-fit: contain')
})
test('画布刷新后仍定位；新一轮、修改、删除、换工作台均不覆盖',()=>{
  const node=canvas.createNode('image',{id:'a',text:'first',url:'old',imageTicket:'ws:r'})
  const data=normalizeCanvasDoc(JSON.parse(canvas.serializeCanvas({nodes:[node]})))
  const doc=canvas.parseCanvas(JSON.stringify(data.doc||data)).doc
  assert.equal(doc.nodes[0].imageTicket,'ws:r')
  const key=(n,d)=>JSON.stringify([n.url,canvas.imageRequest(n,d.nodes,d.edges)])
  const batch={source:'canvas',workspace:'ws',requestId:'r',position:key(node,doc),items:[{state:'done',url:'new',ended:1}]}
  const apply=d=>canvas.applyCanvasImage(d,batch,key)
  assert.equal(apply(doc).nodes[0].url,'new')
  for(const patch of [{text:'next'},{url:'edited'},{ref:'different'},{imageTicket:'ws:r2'},{imageTicket:'other:r'}]) {
    const changed={...doc,nodes:[{...node,...patch}]}
    assert.equal(apply(changed).nodes[0].url,changed.nodes[0].url)
  }
  assert.equal(apply({...doc,nodes:[]}).nodes.length,0)
  assert.equal(canvas.applyCanvasImage(doc,{...batch,items:[{state:'failed',ended:2}]},key).nodes[0].url,'old')
})
test('画布回执保存批次号，历史结果只回填原节点，临时签名不进画布文档',()=>{
  const id='11111111-1234-4321-aaaa-123456789000'
  const node=canvas.createNode('image',{id:'n',url:'old',imageTicket:'ws:'+id})
  const doc={nodes:[node],edges:[]}
  const batch={source:'canvas',workspace:'ws',requestId:'request',id,position:'v',
    items:[{state:'done',ended:1,url:'/api/ws/file?path=img%20test.png&exp=123&sig=temp'}]}
  assert.deepEqual(canvas.missingCanvasBatches(doc.nodes,'ws',[]),[id])
  assert.deepEqual(canvas.missingCanvasBatches(doc.nodes,'ws',[batch]),[])
  assert.deepEqual(canvas.missingCanvasBatches(doc.nodes,'other',[]),[])
  assert.equal(canvas.applyCanvasImage(doc,{...batch,id:'another'},()=> 'v'),doc)
  const next=canvas.applyCanvasImage(doc,batch,()=> 'v')
  assert.equal(next.nodes[0].url,'/api/ws/file?path=img%20test.png')
  assert.equal(next.nodes[0].imageTicket,undefined)
  assert.ok(!canvas.serializeCanvas(next).includes('sig='))
})
