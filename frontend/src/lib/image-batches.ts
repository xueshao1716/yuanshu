import { useSyncExternalStore } from 'react'
import useSWR, { mutate } from 'swr'
import { api, getApiBase, getToken } from '../api'
import { deliveryScope } from './message-outbox'

export type Slot = {
  slot:number; state:'queued'|'running'|'saving'|'verifying'|'stopping'|'failed'|'unknown'|'done'|'cancelled'
  started?:number; ended?:number; ahead?:number; width?:number; height?:number; late?:boolean; note?:string; url?:string
}
export type Batch = {
  workspace:string; requestId:string; id:string; source:string; position?:string; created:number
  provider:string; modelId:string; size:string; items:Slot[]
}
export type Feed = {
  workspace:string; enabled:boolean; initiate:boolean; control:boolean; batches:Batch[]
  now:number; received:number; scope:string
}
const endpoint='/api/image-batches'
const scopeNow=()=>deliveryScope(getApiBase(),getToken())
const key=(scope:string)=>[endpoint,scope]
export const active=(batch:Batch)=>batch.items.some(i=>!i.ended)
export const imageId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
function subscribe(update:()=>void) {
  window.addEventListener('yuanshu-auth-change',update)
  return ()=>window.removeEventListener('yuanshu-auth-change',update)
}
async function read<T>(path:string,scope:string) {
  if(scope!==scopeNow()) throw Error('工作台已切换')
  const value=await api<T>(path,{cache:'no-store',timeoutMs:10000})
  if(!value || scope!==scopeNow()) throw Error('工作台连接已变化')
  return value
}

// 只有全局任务条启动计时轮询，其他卡片共用同一个缓存。
export function useImages(poll=false) {
  const scope=useSyncExternalStore(subscribe,scopeNow)
  const {data,error,mutate:refresh}=useSWR<Feed>(key(scope),async()=>{
    const feed=await read<Feed>(endpoint,scope)
    return {...feed,scope,received:performance.now()}
  },{
    refreshInterval:poll ? value=>value?.batches.some(active)?1500:15000 : 0,
    dedupingInterval:1000, errorRetryInterval:4000, shouldRetryOnError:e=>![401,403].includes(e.status)
  })
  const denied=[401,403].includes(error?.status)
  const feed=denied || data?.scope!==scope ? undefined : data
  const warning=denied?'无法查看出图记录，请检查设备授权':error?'暂时连不上工作台，正在查询原任务':''
  return {feed,warning,refresh}
}

export function useImage(id:string, workspace?:string) {
  const state=useImages()
  const {feed}=state
  const wrong=workspace && feed && workspace!==feed.workspace
  const recent=feed?.batches.find(b=>b.id===id)
  const query=feed && !wrong && !recent ? endpoint+'?'+new URLSearchParams({workspace:feed.workspace,id}) : null
  const {data,error}=useSWR<Batch>(query?[query,feed?.scope]:null,()=>read<Batch>(query!,feed!.scope),
    {shouldRetryOnError:e=>!e.status || e.status>=500})
  const batch=feed && !wrong ? recent || (!error && data?.id===id && data.workspace===feed.workspace ? data : undefined) : undefined
  return {...state,batch,warning:wrong?'请切回原工作台':state.warning || (error?'原出图记录不存在或无权访问':'')}
}

// 只为画布中已挤出近期列表的回执补查；不重发生成，单次最多并行四个读取。
export function useCanvasHistory(feed:Feed|undefined, ids:string[]) {
  const {data}=useSWR(feed && ids.length ? [endpoint,'canvas',feed.scope,feed.workspace,ids] : null,async()=>{
    const {scope,workspace}=feed!
    const found:Batch[]=[]
    for(let index=0;index<ids.length;index+=4) {
      await Promise.all(ids.slice(index,index+4).map(async id=>{
        try {
          const batch=await read<Batch>(endpoint+'?'+new URLSearchParams({workspace,id}),scope)
          if(batch.id===id && batch.workspace===workspace && batch.source==='canvas') found.push(batch)
        } catch(e:any) { if(e.status!==404) throw e }
      }))
    }
    return {found,scope,workspace}
  },{shouldRetryOnError:e=>!e.status || e.status>=500})
  return data && data.scope===feed?.scope && data.workspace===feed.workspace ? data.found : []
}

async function send(feed:Feed,path:string,body:object) {
  if(feed.scope!==scopeNow()) throw Error('工作台已切换')
  try {
    const batch=await api<Batch>(path,{method:'POST',body:{...body,workspace:feed.workspace},timeoutMs:15000})
    if(!batch?.id || feed.scope!==scopeNow() || batch.workspace!==feed.workspace) throw Error()
    return batch
  } catch(e:any) {
    if(e.status && e.status<500 && e.status!==408) throw e
    throw Error('未收到回执，请先在动态或资产库核对原任务，勿重复提交')
  } finally {
    if(feed.scope===scopeNow()) void mutate(key(feed.scope))
  }
}
export const submitImage=(feed:Feed, input:object, requestId=imageId())=>send(feed,endpoint,{...input,requestId})
export const stopImage=(feed:Feed,id:string,slot?:number)=>send(feed,endpoint+'/cancel',{id,slot})
