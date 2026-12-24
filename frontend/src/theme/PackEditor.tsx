import { useState } from 'react'
import { useApp } from '../store'
import { useMediaModel } from '../hooks/useMediaModel'
import { paintArt, prepareArt } from './pack-art'
import { packBackdrop, type ThemePack } from './pack'
import { generateTheme } from './generate.mjs'
import { autoState } from './auto'

type Props = { pack:ThemePack; edit:(p:ThemePack)=>void; brief:string; describe:(b:string)=>void;
  run:(job:()=>Promise<void>)=>void; design:()=>void; locked:boolean }

export default function PackEditor({pack:p,edit,brief,describe,run,design,locked}:Props) {
  const { models } = useApp()
  const media = useMediaModel(models,'image')
  const [side,setSide] = useState<'desktop'|'mobile'>('desktop')
  const [sample,setSample] = useState(true)
  const tone = p.tone, colors=p[tone]
  const auto = autoState()
  const vars = generateTheme({...colors,step:p.step,light:tone==='light'})
  const vertical = side==='mobile'
  const art = p[side] || p.desktop || p.mobile
  const useArt = async (blob:Blob) => {
    const result = await prepareArt(blob)
    edit({...p,...(sample ? result.colors : {}),[side]:result.art})
  }
  return <div className="ys-pack-editor">
    <div className="ys-proof">
      <div className="ys-proof-frame" data-motion={p.motion} data-vertical={vertical} style={{background:packBackdrop(p),color:colors.text}}>
        {art && <img src={art} alt="主题背景预览"/>}
        <div style={{background:vars['--pi-bg1']+(p.material==='paper'?'':'f2')}}>
          <strong>{p.name || '未命名'}</strong>
          <p>今天想聊些什么？</p>
          <span style={{color:colors.accent}}>继续对话</span>
        </div>
      </div>
      <div className="ys-pack-row">
        <button aria-pressed={!vertical} onClick={()=>setSide('desktop')}>横屏</button>
        <button aria-pressed={vertical} onClick={()=>setSide('mobile')}>竖屏</button>
        <button aria-pressed={tone==='light'} onClick={()=>edit({...p,tone:'light'})}>浅色</button>
        <button aria-pressed={tone==='dark'} onClick={()=>edit({...p,tone:'dark'})}>深色</button>
      </div>
      {auto && auto.dir!==tone && <p>自动切换已开启，现在应用会显示{auto.dir==='light'?'浅色':'深色'}。</p>}
    </div>
    <fieldset disabled={locked} className="min-w-0 space-y-3">
      <input aria-label="主题名" maxLength={32} placeholder="给主题取名" value={p.name} onChange={e=>edit({...p,name:e.target.value})}/>
      <textarea aria-label="设计描述" rows={3} placeholder="例如：深色书房，胡桃木、古铜和柔和的灯光" maxLength={500}
        value={brief} onChange={e=>describe(e.target.value)}/>
      <div className="ys-pack-row">
        <button className="btn-secondary" disabled={!brief.trim()} onClick={design}>让元枢配色</button>
        <label className="ys-import">上传背景<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
          const file=e.target.files?.[0]; e.target.value=''
          if (file) run(()=>useArt(file))
        }}/></label>
        {p[side] && <button onClick={()=>{const next={...p};delete next[side];edit(next)}}>移除背景</button>}
      </div>
      <label><input type="checkbox" checked={sample} onChange={e=>setSample(e.target.checked)}/> 从新背景提取配色</label>
      <details>
        <summary>用模型绘制{vertical?'竖屏':'横屏'}背景</summary>
        {!media.choices.length ? <p>请先在模型管理中启用绘图模型。</p> :
        <div className="ys-pack-row">
          <select aria-label="绘图模型" value={media.selection} onChange={e=>media.setSelection(e.target.value)}>
            {media.choices.map(m=><option key={media.modelKey(m)} value={media.modelKey(m)}>{m.name || m.id}</option>)}
          </select>
          <button className="btn-secondary" disabled={!brief.trim() || !media.selectedModel} onClick={()=>{
            if (confirm('将调用所选绘图模型生成一张背景，可能产生费用。继续吗？'))
              run(async()=>useArt(await paintArt(media.selectedModel!,brief,vertical)))
          }}>生成一张</button>
        </div>}
      </details>
      <div className="ys-pack-row">
        {([['bg','背景'],['text','正文'],['accent','主色']] as const).map(([key,label])=>
          <label key={key}>{label} <input type="color" value={colors[key]}
            onChange={e=>edit({...p,[tone]:{...colors,[key]:e.target.value}})}/></label>)}
      </div>
      <label className="ys-pack-row">层级密度 <input type="range" min=".02" max=".08" step=".001" value={p.step}
        onChange={e=>edit({...p,step:Number(e.target.value)})}/></label>
      <div className="ys-pack-row">
        <button aria-pressed={p.material==='paper'} onClick={()=>edit({...p,material:'paper'})}>纸面</button>
        <button aria-pressed={p.material==='glass'} onClick={()=>edit({...p,material:'glass'})}>柔光</button>
        <label><input type="checkbox" checked={p.motion==='off'} onChange={e=>edit({...p,motion:e.target.checked?'off':'system'})}/> 静态</label>
      </div>
    </fieldset>
  </div>
}
