import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { ACTION_LABELS } from '../components/xiaoyu/companion-state.mjs'
import { POSES, galleryImage } from '../components/xiaoyu/widget-state.mjs'
import { useImages, type Group, type Images } from '../components/xiaoyu/useGallery'
import { useCompanionContext } from '../components/xiaoyu/CompanionProvider'

async function shrink(file: File) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 12*1024*1024)
    throw Error('请选择 12 MB 以内的 JPG、PNG 或 WebP 图片')
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    for (const edge of [960,720,512,360]) {
      const scale = Math.min(1,edge/Math.max(bitmap.width,bitmap.height))
      canvas.width = Math.max(1,Math.round(bitmap.width*scale))
      canvas.height = Math.max(1,Math.round(bitmap.height*scale))
      canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height)
      const data = canvas.toDataURL('image/webp',.88)
      if (data.length <= 500000) return data
    }
    throw Error('图片过大，请换一张')
  } finally { bitmap.close() }
}

export function PetEditor({group,close}:{group?:Group; close:()=>void}) {
  const saved = useImages(group)
  if (group?.key && !saved.data) return <div role="status">{saved.error ? '图片读取失败' : '正在读取图片…'} <button onClick={close}>返回</button></div>
  return <EditForm group={group} initial={saved.data ?? {}} close={close}/>
}

function EditForm({group,initial,close}:{group?:Group; initial:Images; close:()=>void}) {
  const c = useCompanionContext()
  const [revision] = useState(c.revision)
  const [label,setLabel] = useState(group?.label ?? '')
  const [images,setImages] = useState(initial)
  const [error,setError] = useState('')
  const [processing,setProcessing] = useState(false)
  const builtin = group && !group.id.startsWith('custom-')
  const disabled = processing || c.busy
  return <form className="pet-editor" onSubmit={async e=>{
    e.preventDefault()
    if (await c.change({op:'save',id:group?.id,label,images,revision})) close()
  }}>
    <label>形象名称<input autoFocus required maxLength={24} placeholder="给这组形象取个名字" value={label} onChange={e=>setLabel(e.target.value)}/></label>
    <p className="soul-hint">点图替换。只传主图也可以，未指定的动作沿用主图。</p>
    <div className="pet-poses">{POSES.map(pose=>{
      const title = pose === 'neutral' ? '主图' : ACTION_LABELS[pose]
      const src = images[pose] || (builtin && !images.neutral ? galleryImage(group.id,{},pose) : '')
      return <div key={pose}><label>
        {src ? <img src={src} alt=""/> : <Plus size={18} aria-hidden="true"/>}{title}
        <input type="file" aria-label={title} disabled={disabled} accept="image/jpeg,image/png,image/webp" onChange={async e=>{
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          setError(''); setProcessing(true)
          try {
            const data = await shrink(file)
            setImages(prev=>({...prev,[pose]:data}))
          } catch (err) { setError(err instanceof DOMException ? '无法读取图片，请换一张' : (err as Error).message) }
          finally { setProcessing(false) }
        }}/>
      </label>{images[pose] && <button type="button" aria-label={'移除'+title} onClick={()=>{
        const next = {...images}; delete next[pose]; setImages(next)
      }}><X size={15}/></button>}</div>
    })}</div>
    {error && <p role="alert">{error}</p>}
    <div className="pet-line"><button type="button" onClick={close}>取消</button>
      <button className="pet-save" disabled={disabled || !label.trim() || (!builtin && !images.neutral)}>
        {processing ? '正在处理…' : group ? '保存修改' : '保存并使用'}
      </button></div>
  </form>
}
