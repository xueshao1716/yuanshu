import path from 'node:path'
import { existsSync } from 'node:fs'
import { createImageQueue } from './image-queue.mjs'
import { imageCandidates } from './routing.mjs'
import { resolveImageRequest } from './request.mjs'
import { imageStats, looksEmpty } from './stats.mjs'
import { dimensionsFromFile, localPathFromUrl } from '../canvas-audit.mjs'
import { signedUrl } from '../filebox.mjs'

const error=(status,message)=>{throw Object.assign(new Error(message),{status})}
const validId=v=>typeof v==='string' && /^[\w:-]{1,160}$/.test(v)
function summary(batch) {
  const done=batch.items.filter(i=>i.state==='done').length
  const pending=batch.items.some(i=>i.note)
  const labels={done:'已保存',failed:'失败',unknown:'待核对',cancelled:'已取消'}
  return {kind:'image',key:'image:'+batch.id,title:'小语出图 · 已完成 '+done+'/'+batch.items.length,
    body:batch.items.map(i=>'第'+(i.slot+1)+'张 '+labels[i.state]+(i.note?'：'+i.note:'')).join('；'),
    pending,status:pending?'请核对':'已结束'}
}

export function createImageBatches({root,file,workspace,enabled=true,models,can,notify,generateImage,saveArtifact,
  stats=imageStats,track,vary=prompt=>prompt}) {
  async function generate(input,{signal,phase,beforeDispatch}) {
    const {provider,modelId,size,image}=input
    const prompt=input.source==='chat'?vary(input.prompt):input.prompt
    let job
    try { job=track?.({kind:'image',title:'后台出图 · '+modelId}) } catch {}
    const report=(key,text)=>{try { job?.[key](text) } catch {}}
    try {
      const url=await generateImage(provider,modelId,prompt,size,image,{signal,beforeDispatch})
      if(!url) throw Error('empty')
      phase('saving')
      const saved=await saveArtifact({type:'image',url,prompt})
      const local=saved.local && localPathFromUrl(root,saved.url)
      if(!local || !existsSync(local)) { report('fail','保存失败'); return null }
      phase('verifying')
      const file=path.relative(root,local).split(path.sep).join('/')
      const dims=dimensionsFromFile(local)
      const notes=[]
      const [w,h]=size.split('x').map(Number)
      if(!dims) notes.push('图片不可读或尺寸未核实')
      else if(Math.abs(dims.width/dims.height/(w/h)-1)>0.01) notes.push('实际画幅不符')
      else if(dims.width!==w||dims.height!==h) notes.push('实际像素与请求不同')
      let sampled
      try { sampled=await stats(local) } catch {}
      if(!sampled) notes.push('未核实是否空白')
      else if(looksEmpty(sampled)) notes.push('疑似空白，请检查原图')
      report('done','已保存到资产库')
      return {file,...dims,note:notes.join('；')}
    } catch(e) {
      report('fail','未确认交付，请查看出图动态')
      if(/未配置 API Key|参考文件|参考图无法/.test(e.message) && !e.status) e.code='IMAGE_INPUT'
      throw e
    }
  }
  const allowed=(actor,cap)=>actor && can(actor,'view') && can(actor,cap)
  const queue=createImageQueue({file,generate,canDispatch:actor=>allowed(actor,'initiate'),notify:b=>notify(summary(b))})
  function submit(actor,b,source=b.source) {
    if(!allowed(actor,'initiate')) error(403,'没有发起出图的权限')
    if(!enabled) error(409,'后台出图已关闭，请刷新后使用原通道')
    if(!validId(b.requestId)||typeof b.prompt!=='string'||b.prompt.length>16000||
       (b.position!=null&&!validId(b.position)) || (b.image!=null && typeof b.image!=='string')) error(400,'请检查出图输入')
    let model,size,others
    try {
      const candidates=imageCandidates(models(),b,source==='retry'?'':b.prompt)
      model=candidates[0]
      others=b.image || source==='retry' ? [] : candidates.slice(1).map(m=>({provider:m.provider,modelId:m.id}))
      size=resolveImageRequest({...b,provider:model.provider,modelId:model.id},b.prompt).size||'1024x1024'
    } catch { error(400,'请检查绘图模型和画幅设置') }
    return queue.submit(actor,{requestId:b.requestId,source,position:b.position,provider:model.provider,
      modelId:model.id,prompt:b.prompt,size,count:b.count??1,image:b.image},others)
  }
  function view(batch) {
    if(!batch) error(404,'出图记录不存在或已过期')
    return {...batch,workspace,items:batch.items.map(({file,...item})=>{
      if(!file) return item
      if(!existsSync(path.join(root,file))) return {...item,note:'本地作品已删除或不可访问'}
      return {...item,url:signedUrl(file)}
    })}
  }
  function routes({actorOf,readBody,json}) {
    const route=(method,suffix,run)=>[method,'/api/image-batches'+suffix,async(res,req,url)=>{
      try {
        const b=method==='GET'?Object.fromEntries(url.searchParams):await readBody(req,12)
        const actor=actorOf(req)
        if(!allowed(actor,'view')) error(403,'无权查看出图记录')
        if((method==='POST'||b.id||b.workspace) && b.workspace!==workspace) error(409,'请切回原工作台')
        return json(res,method==='POST'?202:200,run(actor,b))
      } catch(e) {
        return json(res,e.status||503,{error:e.status?e.message:'出图记录暂不可用，请先查询原任务'})
      }
    }]
    return [
      route('GET','',(actor,b)=>b.id?view(queue.get(b.id)):{workspace,enabled,now:Date.now(),
        initiate:allowed(actor,'initiate'),control:allowed(actor,'control'),batches:queue.list().map(view)}),
      route('POST','',(actor,b)=>{
        if(b.retry) {
          const old=queue.retryInput(actor,b.retry)
          const item=queue.get(b.retry)?.items[b.slot]
          if(!old||!item?.ended||item.state==='done') error(409,'无法直接重试，请从原入口核对后重新提交')
          return view(submit(actor,{...old,count:1,requestId:b.requestId,position:b.retry+':'+b.slot},'retry'))
        }
        if(!['workshop','canvas'].includes(b.source)) error(400,'未知的出图入口')
        return view(submit(actor,b))
      }),
      route('POST','/cancel',(actor,b)=>{
        if(!allowed(actor,'control')) error(403,'没有停止任务的权限')
        if(!validId(b.id)) error(400,'缺少批次编号')
        return view(queue.cancel(b.id,b.slot))
      })
    ]
  }
  return {enabled,routes,enqueue:(actor,b)=>submit(actor,b,'chat'),close:queue.close}
}
