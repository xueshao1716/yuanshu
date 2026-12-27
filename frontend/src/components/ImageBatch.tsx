import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as Dialog from '@radix-ui/react-dialog'
import { Aperture, X } from 'lucide-react'
import { apiUrl, downloadApiFile } from '../api'
import { active, stopImage, submitImage, useImage, useImages, type Feed, type Slot } from '../lib/image-batches'
import './image-batch.css'

const labels={queued:'排队中',running:'小语正在绘制',saving:'正在保存',verifying:'正在核验',
  stopping:'停止中',failed:'未交付',unknown:'结果待核对',done:'已保存',cancelled:'已取消'}
function Clock({feed,start,end}:{feed:Feed;start:number;end?:number}) {
  const [,tick]=useState(0)
  useEffect(()=>{
    if(end) return
    const timer=setInterval(()=>tick(n=>n+1),1000)
    return ()=>clearInterval(timer)
  },[end])
  const seconds=Math.max(0,Math.floor(((end??(feed.now+performance.now()-feed.received))-start)/1000))
  return <time>{[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')}</time>
}

function Print({item}:{item:Slot}) {
  // 同一成品每次查询会获得新签名，保留已解码画面；打开和下载使用最新签名。
  const [src]=useState(()=>apiUrl(item.url!))
  const [state,show]=useState('loading')
  return <a className="ink-print" href={apiUrl(item.url!)} target="_blank" rel="noreferrer" aria-label="放大查看原图">
    <img src={src} alt={'第 '+(item.slot+1)+' 张成品'} data-ready={state==='ready'}
      onLoad={async e=>{
        try { await e.currentTarget.decode(); show('ready') } catch { show('broken') }
      }} onError={()=>show('broken')}/>
    {state!=='ready' && <span>{state==='broken'?'图片无法读取，请核对资产库或授权':'正在加载成品'}</span>}
  </a>
}

type Props={id:string; workspace?:string; session?:string; compact?:boolean}
export default function ImageBatch({id,workspace,session,compact}:Props) {
  const {feed,batch,warning,refresh}=useImage(id,workspace)
  const ref=useRef<HTMLDivElement>(null)
  const [busy,lock]=useState(false)
  const [error,fail]=useState('')
  const [retry,showRetry]=useState('')
  const [visible,see]=useState(true)
  useEffect(()=>{
    if(!ref.current || !window.IntersectionObserver) return
    const observer=new IntersectionObserver(([entry])=>see(entry.isIntersecting))
    observer.observe(ref.current)
    return ()=>observer.disconnect()
  },[batch?.id])
  if(!feed || !batch) return <div>{warning || '正在查询出图记录…'}</div>
  if(session!==undefined && (batch.source!=='chat'||batch.position!==session)) return null
  const act=async (fn:()=>Promise<unknown>)=>{
    if(busy) return
    lock(true); fail('')
    try { await fn() } catch(e:any) { fail(e.message) } finally { lock(false) }
  }
  const cancel=(slot?:number)=>void act(()=>stopImage(feed,id,slot))
  const done=batch.items.filter(i=>i.state==='done').length
  const pending=batch.items.filter(i=>!i.ended && i.state!=='stopping')
  return <div ref={ref} className="ink-batch" data-compact={!!compact} data-paused={!visible}>
    {!compact && <div className="ink-line">
      <span>{batch.provider} / {batch.modelId} · {batch.size.replace('x',' × ')}</span>
      <span>已完成 {done}/{batch.items.length}</span>
      {pending.length>1 && feed.control && <button disabled={busy} onClick={()=>cancel()}>停止整批</button>}
    </div>}
    {warning && <div>{warning} <button onClick={()=>void refresh()}>查询原任务</button></div>}
    <div className="ink-grid">{batch.items.map(i=>
      <div key={i.slot}>
        <div className="ink-frame" style={{aspectRatio:batch.size.replace('x',' / ')}}>
          {i.url ? <Print key={feed.scope+id+i.slot} item={i}/> : <>
            {!i.ended && <div className="ink-orbit" aria-hidden="true"><i/><i/></div>}
            <div className="ink-caption">
              <span aria-live="polite">{labels[i.state]}{i.state==='queued'?' · 前面 '+(i.ahead??0)+' 张':''}</span>
              <Clock feed={feed} start={i.started??batch.created} end={i.ended}/>
            </div>
          </>}
        </div>
        <div className="ink-line">
          <span>第 {i.slot+1} 张 {i.width && i.height ? '· '+i.width+' × '+i.height : ''}</span>
          {i.url && <><Clock feed={feed} start={i.started??batch.created} end={i.ended}/>
            <button disabled={busy} onClick={()=>void act(()=>downloadApiFile(i.url!))}>下载</button></>}
          {feed.control && pending.includes(i) && <button disabled={busy} onClick={()=>cancel(i.slot)}>{i.started?'停止':'取消'}</button>}
          {!compact && feed.initiate && feed.enabled && !!i.ended && i.state!=='done' &&
            <button disabled={busy} onClick={()=>{
              if(window.confirm('确认只重画第 '+(i.slot+1)+' 张？原任务可能已计费，重画会发起新请求。'))
                void act(async()=>showRetry((await submitImage(feed,{retry:id,slot:i.slot})).id))
            }}>重画这张</button>}
        </div>
        {i.late && <div>停止后收到的成品，已保留</div>}
        {i.note && <div>{i.note}</div>}
      </div>)}
    </div>
    {error && <div role="alert">{error}</div>}
    {retry && <ImageBatch key={retry} id={retry} workspace={batch.workspace}/>}
  </div>
}

export function ImageStrip() {
  const {feed,warning,refresh}=useImages(true)
  const [opened,select]=useState<string[]>([])
  useEffect(()=>{
    const update=()=>void refresh()
    window.addEventListener('yuanshu-dynamics-refresh',update)
    return ()=>window.removeEventListener('yuanshu-dynamics-refresh',update)
  },[refresh])
  if(!feed) return null
  const running=feed.batches.filter(active)
  const items=running.flatMap(b=>b.items)
  if(!running.length && !opened.length) return null
  return createPortal(<Dialog.Root open={!!opened.length} onOpenChange={open=>select(open?running.map(b=>b.id):[])}>
    <Dialog.Trigger className="ink-strip">
      <Aperture size={17}/>{warning?'正在重连':'后台绘制'} · 已完成 {items.filter(i=>i.state==='done').length}/{items.length}
      {!!running.length && <Clock feed={feed} start={Math.min(...running.map(b=>b.created))}/>}
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="dynamic-mask"/>
      <Dialog.Content className="ink-dialog" aria-describedby={undefined}>
        <div className="ink-line"><Dialog.Title>后台出图</Dialog.Title><Dialog.Close aria-label="收起出图任务"><X size={19}/></Dialog.Close></div>
        {opened.map(id=><ImageBatch key={id} id={id} workspace={feed.workspace}/>)}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>,document.body)
}
