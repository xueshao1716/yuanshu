import { useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { getApiBase, getMediaTicket } from '../api'
import { withTicketParam } from '../lib/media-ticket'

export type ReportImage = { path:string; caption:string; exact:boolean }

function Preview({ image, large=false }:{ image:ReportImage; large?:boolean }) {
  const [url,setUrl] = useState<string|null>()
  const [attempt,retry] = useState(0)
  useEffect(()=>{
    let active=true
    const base=getApiBase()
    getMediaTicket('file:').then(ticket=>{
      if(active) setUrl(ticket && base===getApiBase()
        ? withTicketParam('/api/ws/file?path='+encodeURIComponent(image.path),base,ticket) : null)
    })
    return ()=>{ active=false }
  },[image.path,attempt])
  if(url===undefined) return <span role="status">正在加载图片…</span>
  if(!url) return <button onClick={()=>{setUrl(undefined);retry(n=>n+1)}}>图片加载失败，重试</button>
  const img=<img src={url} alt={image.caption} referrerPolicy="no-referrer" onError={()=>setUrl(null)}/>
  return large ? img : <Dialog.Trigger aria-label={'放大查看：'+image.caption}>{img}</Dialog.Trigger>
}

export default function DynamicImages({images}:{images:ReportImage[]}) {
  return <div className="dynamic-images">{images.map(image=>
    <Dialog.Root key={image.path}>
      <figure>
        <Preview image={image}/>
        <figcaption>{image.caption}</figcaption>
      </figure>
      <Dialog.Portal>
        <Dialog.Overlay className="dynamic-mask dynamic-photo-mask"/>
        <Dialog.Content className="dynamic-photo" aria-describedby={undefined}>
          <Dialog.Close aria-label="关闭大图"><X size={22}/></Dialog.Close>
          <Preview image={image} large/>
          <Dialog.Title>{image.caption}</Dialog.Title>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )}</div>
}
