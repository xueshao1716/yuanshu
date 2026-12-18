import { useState } from 'react'
import { Check, Plus, Pencil, Trash2 } from 'lucide-react'
import { useCompanionContext } from '../components/xiaoyu/CompanionProvider'
import { GALLERIES, galleryImage } from '../components/xiaoyu/widget-state.mjs'
import { useImages, type Group } from '../components/xiaoyu/useGallery'
import { PetEditor } from './PetEditor'
import './pet.css'

function Tile({g, edit}:{g:Group; edit:()=>void}) {
  const c = useCompanionContext()
  const {data,error} = useImages(g)
  const [confirm,setConfirm] = useState(false)
  const active = c.skin === g.id
  const disabled = !c.ready || c.busy
  return <article className="pet-tile">
    <button type="button" className="pet-pick" aria-pressed={active} disabled={disabled}
      onClick={()=>void c.chooseSkin(g.id)}>
      {g.key && !data ? <span>{error?'加载失败':'加载中…'}</span> :
        <img src={galleryImage(g.id,data)} alt="" loading="lazy"/>}
      <strong>{active && <Check size={16} aria-hidden="true"/>}{g.label}</strong>
    </button>
    {!g.official && (confirm ? <div className="pet-confirm">
      <p>{g.id.startsWith('custom-')?'删除整组图片？':'移除并清除修改？'}</p>
      <button disabled={disabled} onClick={()=>void c.change({op:'delete',id:g.id})}>确认删除</button>
      <button onClick={()=>setConfirm(false)}>取消</button>
    </div> : <div className="pet-options">
      <button disabled={disabled} aria-label={'编辑'+g.label} onClick={edit}><Pencil size={14}/>编辑</button>
      <button disabled={disabled} aria-label={'删除'+g.label} onClick={()=>setConfirm(true)}><Trash2 size={15}/></button>
    </div>)}
  </article>
}

export default function DesktopPet() {
  const c = useCompanionContext()
  const [saving,setSaving] = useState(false)
  const [editing,setEditing] = useState<Group|'new'|null>(null)
  const removed = GALLERIES.filter(p=>!c.groups.some(g=>g.id===p.id))
  return <section className="pet-library">
    <div className="pet-line pet-switches">
      <label><input type="checkbox" checked={c.enabled} onChange={e=>c.setEnabled(e.target.checked)}/>本机显示公仔</label>
      {c.desktopBubble && <label><input type="checkbox" checked={c.desktopBubble.enabled}
        onChange={e=>c.desktopBubble?.toggle(e.target.checked)}/>后台显示悬浮球</label>}
      <label><input type="checkbox" checked={c.dnd} disabled={saving || !c.preferencesReady}
        onChange={async e=>{setSaving(true); try {await c.setDnd(e.target.checked)} finally {setSaving(false)}}}/>陪伴免打扰</label>
    </div>
    <div className="pet-line"><h3>{editing ? editing==='new'?'添加形象组':'编辑形象组' : '形象库'}</h3>
      {!editing && <button className="pet-save" disabled={c.busy || !c.ready} onClick={()=>setEditing('new')}><Plus size={16}/>添加形象组</button>}
    </div>
    {c.message && <p role="alert">{c.message}</p>}
    {editing ? <PetEditor group={editing==='new'?undefined:editing} close={()=>setEditing(null)}/> : <>
      <p className="soul-hint">点击形象即可使用，连接同一元枢的设备会同步图库与选择。</p>
      {[true,false].map(official=><section key={String(official)}>
        <h4>{official?'官方形象':'我的形象'}</h4>
        <div className="pet-grid">{c.groups.filter(g=>g.official===official).map(g=>
          <Tile key={g.id} g={g} edit={()=>setEditing(g)}/>)}</div>
      </section>)}
      {!!removed.length && <details><summary>恢复预设</summary>{removed.map(p=>
        <button key={p.id} disabled={c.busy} onClick={()=>void c.change({op:'restore',id:p.id})}>{p.label}</button>)}</details>}
    </>}
  </section>
}
