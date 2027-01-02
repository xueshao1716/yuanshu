import { useContext, useLayoutEffect, useRef, useState } from 'react'
import { X, Download, RotateCcw, EyeOff } from 'lucide-react'
import { panelPosition } from './widget-state.mjs'
import { TideScene } from './TideScene'
import { portraitAssetUrl } from './portrait-asset.mjs'
import { PortraitContext } from './useGallery'
import { galleryImage } from './widget-state.mjs'
import type { useWidgetMotion } from './useWidgetMotion'
import type { useWidgetStatus } from './useWidgetStatus'
import type { useCompanion } from './useCompanion'
import { PortraitState } from './PortraitState'
import { queueDraft } from './companion-draft.mjs'

type Props = {
  close: () => void; hide: () => void; resize: () => void; large: boolean
  motion: ReturnType<typeof useWidgetMotion>; status: ReturnType<typeof useWidgetStatus>
  companion: ReturnType<typeof useCompanion>; skin: string
}
export function WidgetPanel({ motion, status, companion: c, close, hide, resize, large, skin }: Props) {
  const images = useContext(PortraitContext)
  const ref = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [height, setHeight] = useState(650)
  const [text, setText] = useState('')
  const [handoff, setHandoff] = useState('')
  const position = motion.view.width <= 600 ? undefined : panelPosition(motion.position, motion.view, height, large)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setHeight(Math.ceil(el.getBoundingClientRect().height))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    closeRef.current?.focus({ preventScroll: true })
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => { setText(''); setHandoff('') }, [c.sessionId])
  const factLabel = !c.facts?.known ? '状态待同步' : c.facts.currentBusy
    ? c.facts.reading ? '正在阅读' : '执行任务中'
    : c.facts.otherBusy > 0 ? `后台运行中 · ${c.facts.otherBusy} 项` : '空闲'
  const disabled = c.pending || !c.facts?.known
  return <section ref={ref} id="xiaoyu-panel" className="xiaoyu-panel companion-panel" style={position && { ...position, maxHeight: motion.view.height - 24 }} aria-label="真人陪伴面板">
    <header className="xiaoyu-panel-head"><div><h2>{status.name}</h2><p>{factLabel}</p></div>
      <button type="button" aria-label="隐藏" title="隐藏后可在灵魂培养 → 桌面公仔重新开启" onClick={hide}><EyeOff size={17} /></button>
      <button ref={closeRef} type="button" onClick={close} aria-label="关闭陪伴面板"><X size={18} /></button></header>
    <TideScene emotion={c.emotion} observedAt={c.emotion.snapshot?.observedAt} caption="情绪潮汐">
      <PortraitState action={c.action} emotion={c.emotion} skin={skin} />
    </TideScene>
    <div className="companion-response" role="status" aria-live="polite">
      {c.pending ? <p>正在回应…</p> : c.feedback ? <p>{c.feedback}</p> : c.decision ? <>
        <p>{c.decision.utterance || '已更新状态'}</p>
        <details><summary>这次呈现的依据</summary><p>{c.decision.reason}</p>
          <p>实际模型：{c.decision.actualModel.provider} / {c.decision.actualModel.id}</p></details>
      </> : null}
    </div>
    <div className="companion-actions">
      <button type="button" disabled={disabled} onClick={() => void c.interact('tap')}>打个招呼</button>
      <button type="button" disabled={disabled} onClick={() => void c.interact('busy')}>在忙什么</button>
      <button type="button" disabled={disabled} onClick={() => void c.interact('rest')}>休息一下</button>
    </div>
    <form onSubmit={e => { e.preventDefault(); if (text.trim() && !disabled) void c.interact('text', text.trim()) }}>
      <textarea aria-label="说句话" id="companion-input" rows={1} maxLength={500} value={text} onChange={e => { setText(e.target.value); setHandoff('') }} placeholder="聊两句…" />
      <div className="companion-actions"><button type="submit" disabled={disabled || !text.trim()}>回应我</button>
        <button type="button" disabled={!c.sessionId || !text.trim()} onClick={() => {
          if (!queueDraft(sessionStorage, c.sessionId, text.trim())) { setHandoff('暂存失败，请手动复制文字到对话。'); return }
          window.dispatchEvent(new Event('yuanshu-companion-draft'))
          window.location.hash = '/chat'
          setHandoff('已带到当前会话草稿，检查后由你发送。')
        }}>带到对话</button></div>
      {handoff && <p role="status">{handoff}</p>}
    </form>
    <nav className="pet-toolbar" aria-label="公仔工具">
      <a href="#/soul?s=pet" onClick={close}>形象管理</a>
      <button type="button" aria-pressed={large} onClick={resize}>{large ? '标准大小' : '放大立绘'}</button>
      <button type="button" onClick={motion.reset}><RotateCcw size={14} />归位</button>
    </nav>
    <details className="companion-settings"><summary>更多设置</summary>
    <label className="companion-dnd"><input type="checkbox" checked={c.dnd} disabled={!c.preferencesReady}
      onChange={e => void c.setDnd(e.target.checked)} />免打扰</label>
    <a href={portraitAssetUrl(galleryImage(skin, images, c.action))} download> <Download size={15} />下载当前立绘</a>
    <footer className="xiaoyu-version"><span>工作台 {status.version ? `v${status.version}` : '版本读取中'}</span>
      <button type="button" disabled={status.checking} onClick={status.checkUpdate}>检查工作台更新</button></footer>
    {status.update && <p className="xiaoyu-update" role="status">{status.update}</p>}
    </details>
  </section>
}
