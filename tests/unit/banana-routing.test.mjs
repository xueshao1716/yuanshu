import test from 'node:test';
import assert from 'node:assert/strict';
import { buildModelCatalog } from '../../engine/model/catalog.mjs';
import { modelCapabilities, effectiveCapabilities } from '../../shared/model-capabilities.mjs';
import { imageCandidates, runImageCandidates } from '../../engine/media/routing.mjs';
import { createMediaToolExecutor, listHostChannels } from '../../engine/media/channels.mjs';
import { resolveImageRequest } from '../../engine/media/request.mjs';

const ids = ['nano-banana-3', ...['banana2','banana-pro','nano-banana-2.1'].flatMap(id =>
  ['1k','2k','4k'].map(k => id+'-'+k))];
const pool = [{provider:'other',id:'seedream-5.5'}, ...ids.map(id => ({provider:'relay',id}))];
const select = (text, intent={}, all=pool) => imageCandidates(all,intent,text).map(m=>m.id);

test('Banana 旧推断自动纠正；手工覆盖、禁用和不相关名称不变', () => {
  const old = {capabilitySource:'inferred',capabilities:{image:false,chat:true}};
  const models = ids.map(id => ({id,...old}));
  const list = buildModelCatalog({store:{relay:{models}},authed:new Set(['relay'])});
  assert.deepEqual(listHostChannels({getModelList:()=>list}).channels.map(x=>x.id),ids);
  assert.ok(list.every(m=>m.capabilities.image && !m.capabilities.chat));
  assert.equal(models[0].capabilities.image,false);
  assert.equal(effectiveCapabilities({...old,id:ids[0],capabilitySource:'manual'}).image,false);
  assert.equal(modelCapabilities('banana-chat').image,false);
  assert.equal(modelCapabilities('google/gemini-nano-banana-3').image,true);
  assert.throws(()=>select('用 Banana 画猫',{},[{...pool[1],enabled:false}]));
});

test('Banana 明确型号和分辨率只返回一个候选，描述和引用不误触发', () => {
  for(const [name,id] of [['Banana Pro','banana-pro'],['香蕉二代','banana2'],['Nano Banana 2.1','nano-banana-2.1']])
    for(const k of [1,2,4]) assert.deepEqual(select('请用 '+name+' '+k+'K 画猫'),[id+'-'+k+'k']);
  for(const name of ['香蕉','Banana','Nano Banana']) assert.deepEqual(select('用'+name+'画猫'),['nano-banana-3']);
  assert.deepEqual(select('帮我用香蕉Pro画一张4K的猫'),['banana-pro-4k']);
  assert.deepEqual(select('用香蕉2K画猫'),['banana2-2k']);
  assert.deepEqual(select('用BananaPro4K画猫'),['banana-pro-4k']);
  assert.deepEqual(select('请用香蕉二代2K画猫'),['banana2-2k']);
  assert.deepEqual(select('用香蕉二代 画猫的时候写上“4K”'),['banana2-1k']);
  assert.deepEqual(select('用 banana-pro-2k 画猫'),['banana-pro-2k']);
  assert.deepEqual(select('用 Banana 画猫',{modelId:'banana2-4k'}),['banana2-4k']);
  assert.deepEqual(select('画一张标题为“用 Banana Pro 画猫”的海报'),select('画猫'));
  assert.deepEqual(select('用香蕉皮画一只猫'),select('画猫'));
});

test('缺型号、冲突或限流不能变成另一笔请求',async()=>{
  for(const [text,intent] of [['用 Banana Pro 8K 画猫',{}],['用香蕉二代画猫',{modelId:'seedream-5.5'}],
    ['用 Banana Pro 2K 画猫',{modelId:'banana-pro-4k'}],['用 Banana 画猫',{provider:'other'}]])
    assert.throws(()=>select(text,intent));
  assert.throws(()=>select('用 Banana Pro 4K 画猫',{},pool.filter(m=>m.id!=='banana-pro-4k')));
  const r=await runImageCandidates(imageCandidates(pool,{},'用 Banana 画猫'),async()=>{throw Object.assign(Error('busy'),{status:429})});
  assert.equal(r.attempts.length,1);
});

test('不同系列沿用目录优先序；只在同系列比较版本，不把倍率当版本',()=>{
  const models=['gpt-image-2.5-4k','seedream-99','gpt-image-2.6','gpt-image-2.7-upscale'].map((id,i)=>({provider:String(i),id}));
  assert.deepEqual(select('画猫',{},models),['gpt-image-2.6','seedream-99','gpt-image-2.5-4k']);
  assert.deepEqual(select('画猫',{},models.slice(1)),['seedream-99','gpt-image-2.6']);
});

test('指定档位传真实尺寸，维持横竖比例和显式像素约束',()=>{
  assert.equal(resolveImageRequest({modelId:'banana-pro-2k'}).size,'2048x2048');
  assert.equal(resolveImageRequest({modelId:'banana2-4k',aspect_ratio:'16:9'}).size,'4096x2304');
  assert.equal(resolveImageRequest({modelId:'banana2-1k',aspect_ratio:'3:4'}).size,'768x1024');
  assert.throws(()=>resolveImageRequest({modelId:'banana2-4k',size:'1024x1024'}));
});

test('聊天模型只提交画面描述，仍按宿主原话约束同步和队列；不泄露原文',async()=>{
  const calls=[];
  const exec=createMediaToolExecutor({getModelList:()=>pool,generateMediaAsync:async(intent,prompt)=>{
    calls.push({...intent,prompt});return {url:'/ok.png'};
  }});
  const ctx={imageRequestText:'用香蕉二代 2K 画猫',enqueueImage:async b=>{calls.push(b);return {id:'1'}}};
  for(const wait_for_result of [true,false]) await exec('generate_image',{prompt:'cat',wait_for_result},ctx);
  assert.equal(calls.length,2);
  for(const b of calls){
    assert.equal(b.modelId,'banana2-2k');assert.equal(b.provider,'relay');
    assert.equal(b.size,'2048x2048');assert.equal(b.prompt,'cat');assert.ok(!JSON.stringify(b).includes('香蕉'));
  }
  const bad=await exec('generate_image',{prompt:'cat',modelId:'seedream-5.5'},ctx);
  assert.ok(bad.isError);assert.equal(calls.length,2);
});
