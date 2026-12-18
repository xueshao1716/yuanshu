import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { readPreference, savePreference, useWidgetMotion } from './xiaoyu/useWidgetMotion'
import { useWidgetStatus } from './xiaoyu/useWidgetStatus'
import type { useCompanion } from './xiaoyu/useCompanion'
import { ACTION_LABELS } from './xiaoyu/companion-state.mjs'
import { panelPosition, widgetSize } from './xiaoyu/widget-state.mjs'
import { PortraitState } from './xiaoyu/PortraitState'
import { WidgetPanel } from './xiaoyu/WidgetPanel'
import './xiaoyu/widget.css'
import './xiaoyu/portrait.css'

export default function XiaoyuWidget({ companion, hide, skin }: {
  companion: ReturnType<typeof useCompanion>; hide: () => void; skin: string
}) {
  const [open, setOpen] = useState(false)
  const [large, setLarge] = useState(() => readPreference('yuanshu_companion_large') === 'true')
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const status = useWidgetStatus()
  const motion = useWidgetMotion(true, false, large)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])
  const close = () => { setOpen(false); button.current?.focus() }
  const resize = () => setLarge(v => { savePreference('yuanshu_companion_large', String(!v)); return !v })
  return createPortal(<div ref={root} className="xiaoyu-companion" style={{ ...widgetSize(motion.view, large), left: motion.position.x, top: motion.position.y }}
    data-reduced-motion={motion.reduced} data-large={large}>
    <button ref={button} type="button" className="xiaoyu-widget" data-skin={skin} data-dragged={motion.dragged}
      aria-label={`${status.name} · ${companion.facts?.known ? ACTION_LABELS[companion.action] : '状态待同步'} · 打开陪伴面板`}
      aria-expanded={open} aria-controls={open ? 'xiaoyu-panel' : undefined} title="点击互动，拖动调整位置"
      onClick={e => { if (motion.consumeDrag() && e.detail !== 0) return; setOpen(v => !v) }} {...motion.handlers}>
      <PortraitState action={companion.action} emotion={companion.emotion} compact skin={skin} />
      <span className="xiaoyu-name">{companion.pending ? '正在回应…' : companion.facts?.known ? ACTION_LABELS[companion.action] : '状态待同步'}</span>
    </button>
    {!open && !companion.dnd && companion.decision?.shouldInterrupt && companion.decision.utterance &&
      <aside className="companion-bubble" style={panelPosition(motion.position, motion.view, 200, large)} aria-live="polite"><p>{companion.decision.utterance}</p>
        <button type="button" onClick={companion.dismiss} aria-label="关闭互动气泡">关闭</button></aside>}
    {open && <WidgetPanel motion={motion} status={status} companion={companion} close={close} hide={hide} resize={resize} large={large} skin={skin} />}
  </div>, document.body)
}
