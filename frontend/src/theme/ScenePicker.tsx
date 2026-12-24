import { useEffect, useState, useSyncExternalStore } from 'react'
import { packBackdrop } from './pack'
import { currentScene, observeScene, saveScene, sceneArt, type Scene } from './scene'

export default function ScenePicker() {
  const active = useSyncExternalStore(observeScene, currentScene)
  const [draft, setDraft] = useState<Scene | null>(null)
  const [status, setStatus] = useState('')
  useEffect(() => { setDraft(null) }, [active])
  const next = draft ?? active
  const change = (patch: Partial<Scene>) => { setDraft({ ...next, ...patch }); setStatus('') }
  async function apply() {
    setStatus('正在同步')
    setDraft(null)
    try { await saveScene(next); setStatus('已同步') }
    catch { setStatus('仅本机生效，请重试') }
  }
  return <section className="scene-picker mb-8" aria-label="场景与画风">
    <div className="scene-preview" style={next.pack ? {background:packBackdrop(next.pack)} : undefined}>
      {next.mode === 'scene' && sceneArt(next) && <picture>
        {next.pack?.mobile && <source media="(max-width:599px) and (orientation:portrait)" srcSet={next.pack.mobile}/>}
        <img src={sceneArt(next)} alt="" />
      </picture>}
      <span>{next.mode === 'classic' ? '经典界面' : next.pack?.name || (next.scene === 'coast' ? '星海相遇' : '窗边晚读')}</span>
    </div>
    <fieldset disabled={status === '正在同步'} className="min-w-0">
      <legend className="text-lg font-semibold">场景与画风</legend>
      <div className="scene-options">
        <button aria-pressed={next.mode === 'classic'} onClick={() => change({ mode: 'classic', pack:null })}>经典</button>
        <button aria-pressed={!next.pack && next.mode === 'scene' && next.scene === 'coast'} onClick={() => change({ mode: 'scene', scene: 'coast', pack:null })}>星海相遇</button>
        <button aria-pressed={!next.pack && next.mode === 'scene' && next.scene === 'reading'} onClick={() => change({ mode: 'scene', scene: 'reading', pack:null })}>窗边晚读</button>
      </div>
      {next.mode === 'scene' && !next.pack && <div className="scene-options">
        <button aria-pressed={next.style === 'ink'} onClick={() => change({ style: 'ink' })}>插画</button>
        <button aria-pressed={next.style === 'photo'} onClick={() => change({ style: 'photo' })}>真人</button>
        <label><input type="checkbox" checked={next.motion === 'off'} onChange={e => change({ motion: e.target.checked ? 'off' : 'system' })} /> 静态</label>
      </div>}
      <div className="flex items-center gap-2 flex-wrap mt-3">
        <button className="btn-primary min-h-11" onClick={apply}>应用</button>
        {draft && <button className="btn-tool min-h-11" onClick={() => setDraft(null)}>取消</button>}
        <span role="status" className="text-xs text-pi-dim">{status}</span>
      </div>
    </fieldset>
  </section>
}
