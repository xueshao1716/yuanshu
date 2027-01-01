import test from 'node:test';
import assert from 'node:assert/strict';
import { buildModelCatalog } from '../../engine/model/catalog.mjs';
import { modelCapabilities, effectiveCapabilities } from '../../shared/model-capabilities.mjs';
import { imageCandidates, runImageCandidates } from '../../engine/media/routing.mjs';
import { createMediaToolExecutor, listHostChannels } from '../../engine/media/channels.mjs';
import { resolveImageRequest } from '../../engine/media/request.mjs';
import { imageModelRequests } from '../../engine/media/banana.mjs';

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

test('Dragon Nano Banana 2.1 以档位选型号，以支持的 2:3 / 3:2 像素请求画幅',()=>{
  for (const tier of [1,2]) {
    const model = {provider:'dragon',modelId:'nano-banana-2.1-'+tier+'k'};
    assert.equal(resolveImageRequest({modelId:model.modelId,aspectRatio:'4:6'}).size,'1024x1536');
    for (const [aspectRatio,size] of [['2:3','1024x1536'],['3:2','1536x1024']]) {
      const resolved = resolveImageRequest({...model,aspect_ratio:aspectRatio});
      assert.deepEqual(resolved,{size,aspectRatio});
      assert.deepEqual(resolveImageRequest({...model,...resolved}),resolved);
      assert.equal(resolveImageRequest(model,'猫 '+aspectRatio).size,size);
      assert.equal(resolveImageRequest({...model,size}).size,size);
    }
    const short = tier === 1 ? 683 : 1365;
    for (const size of [short+'x'+tier*1024,tier*1024+'x'+short])
      assert.throws(()=>resolveImageRequest({...model,size}),/尺寸|像素/);
  }
});

test('Dragon 画幅兼容不改写显式像素，也不放宽其他档位、型号和通道',()=>{
  const model = {provider:'dragon',modelId:'nano-banana-2.1-2k'};
  assert.equal(resolveImageRequest({...model,aspectRatio:'3:4'}).size,'1536x2048');
  assert.equal(resolveImageRequest({...model,aspectRatio:'4:3'}).size,'2048x1536');
  assert.throws(()=>resolveImageRequest({...model,size:'1024x1536',aspect_ratio:'3:2'}),/冲突/);
  for (const other of [{provider:'relay'},{modelId:'banana-pro-2k'},{modelId:'nano-banana-2.1-4k'}])
    assert.throws(()=>resolveImageRequest({...model,...other,size:'1024x1536'}),/冲突/);
  for (const size of ['1024x1024','1000x1500','9000x6000'])
    assert.throws(()=>resolveImageRequest({...model,size}));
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

const mixed = [...pool,{provider:'relay',id:'gpt-image-1'},{provider:'relay',id:'gpt-image-2'}];
const both = '用 Banana Pro 2K 和 GPT Image 各画一张猫';
test('多模型识别只看指令，不因描述、引号误触发，不在探测时抛错',()=>{
  assert.equal(imageModelRequests(both).length,2);
  assert.equal(imageModelRequests('分别用 Banana 8K 和 GPT Image 画猫').length,2);
  assert.equal(imageModelRequests('用 Banana Pro 2K 画猫，横幅写“用 GPT Image”').length,1);
  assert.equal(imageModelRequests('画一幅标题为“'+both+'”的海报').length,0);
  assert.equal(imageModelRequests('用 banana-pro-2k 和 seedream-5.5 各画一张',mixed).length,2);
  assert.equal(imageModelRequests('用 GPT Image 2 和 Banana Pro 2K 各画一张',mixed).length,2);
  assert.deepEqual(select('用 Banana Pro 2K 画猫，写上‘用 GPT Image 画 4K’',{},mixed),['banana-pro-2k']);
});
test('点名多个模型时只允许对应的显式子任务，不受排列顺序影响',()=>{
  for (const text of [both,'分别用香蕉Pro2K、GPT Image画猫','请分别使用 GPT Image 与 Banana Pro 2K 各画一张猫',
    '用 banana-pro-2k 和 OpenAI 各出一张猫','用 Banana Pro 2K 画猫，再用 GPT Image 画狗']) {
    for (const modelId of ['gpt-image-1','banana-pro-2k'])
      assert.deepEqual(select(text,{modelId},mixed),[modelId],text);
    for (const modelId of ['banana-pro-4k','banana2-2k','seedream-5.5','missing'])
      assert.throws(()=>select(text,{modelId},mixed),undefined,text);
    assert.throws(()=>select(text,{},mixed),/modelId/);
    assert.throws(()=>select(text,{provider:'relay'},mixed),/modelId/);
    assert.throws(()=>select(text,{provider:'other',modelId:'gpt-image-1'},mixed));
  }
});

test('按每项自己的型号和档位约束：同系列、精确 ID、第三个模型',()=>{
  const text='分别用香蕉二代 1K、Banana Pro 2K、seedream-5.5 和 gpt-image-1 画猫';
  for (const modelId of ['banana2-1k','banana-pro-2k','seedream-5.5','gpt-image-1'])
    assert.deepEqual(select(text,{modelId},mixed),[modelId]);
  for (const modelId of ['banana2-2k','banana-pro-1k','gpt-image-2'])
    assert.throws(()=>select(text,{modelId},mixed));
  assert.throws(()=>select('用 Banana Pro 2K 画一张 4K 的猫',{modelId:'banana-pro-2k'},mixed));
  assert.throws(()=>select('用 GPT Image 画猫',{modelId:'banana-pro-2k'},mixed));
  assert.throws(()=>select('用 GPT Image 2 和 Banana Pro 2K 各画一张',{modelId:'gpt-image-1'},mixed));
  assert.deepEqual(select('用 GPT Image 2K 和 Banana Pro 4K 各画一张',{modelId:'gpt-image-1'},mixed),['gpt-image-1']);
  assert.throws(()=>select('用 Banana Pro 2K 画猫，标题写“和 GPT Image 各画一张”',{modelId:'gpt-image-1'},mixed));
});

test('宿主在同步、排队前均按各自型号约束，原话不带入画面',async()=>{
  const calls=[];
  const exec=createMediaToolExecutor({getModelList:()=>mixed,generateMediaAsync:async(intent,prompt)=>{
    calls.push({...intent,prompt});return {url:'/ok.png'};
  }});
  const ctx={imageRequestText:both,enqueueImage:async b=>{calls.push(b);return {id:'queue'}}};
  for (const wait_for_result of [true,false]) {
    for (const [modelId,size] of [['banana-pro-2k','1536x2048'],['gpt-image-1','960x1280']]) {
      const result=await exec('generate_image',{modelId,prompt:'cat',aspect_ratio:'3:4',wait_for_result},ctx);
      assert.ok(!result.isError,result.text);
      const b=calls.at(-1);
      assert.equal(b.modelId,modelId);
      assert.equal(b.provider,'relay');
      assert.equal(b.size,size);
      assert.equal(b.prompt,'cat');
      assert.ok(!JSON.stringify(b).includes('各画'));
    }
    for (const modelId of [undefined,'banana-pro-4k','seedream-5.5'])
      assert.ok((await exec('generate_image',{modelId,prompt:'cat',wait_for_result},ctx)).isError);
  }
  assert.equal(calls.length,4);
});
