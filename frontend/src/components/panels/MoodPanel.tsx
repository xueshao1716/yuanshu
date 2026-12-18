// The header orb's shared emotion snapshot and on-demand speech preferences.
import { useEffect, useId, useRef, useState } from 'react'
import { X, Waves, Volume2 } from 'lucide-react'
import { TideScene, tideStyle } from '../xiaoyu/TideScene'
import { ACTION_LABELS } from '../xiaoyu/companion-state.mjs'
import { PortraitState } from '../xiaoyu/PortraitState'
import { SpeechSettings } from '../voice/SpeechSettings'
import { refreshSpeechOptions } from '../../lib/speech'
import type { useXiaoyuEmotion } from '../../lib/useXiaoyuEmotion'
import type { CompanionAction } from '../xiaoyu/companion-state.mjs'
import '../xiaoyu/portrait.css'
import '../mood-panel.css'

const measurement = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value.toFixed(2) : '暂无'
export function MoodPanel({ open, onClose, emotion, action, known, skin }: {
  open: boolean; onClose: () => void; emotion: ReturnType<typeof useXiaoyuEmotion>
  action: CompanionAction; known: boolean; skin: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const [tab, setTab] = useState('mood')
  const id = useId()
  // Initialize even while closed: message playback must not depend on visiting settings.
  useEffect(() => { void refreshSpeechOptions() }, [])
  useEffect(() => {
    if (!open || !dialog.current) return
    const el = dialog.current
    const previous = document.activeElement as HTMLElement | null
    el.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { el.close(); document.body.style.overflow = overflow; previous?.focus({ preventScroll: true }) }
  }, [open])
  const { state, snapshot } = emotion
  const rows = [['愉悦度', state?.valence], ['唤醒度', state?.arousal], ['掌控度', state?.dominance], ['强度', state?.intensity]] as const
  return <dialog ref={dialog} className="companion-mood" aria-label="情绪潮汐与真人形象"
    onCancel={e => { e.preventDefault(); onClose() }} onClick={e => {
      if (e.target !== e.currentTarget) return
      const box = e.currentTarget.getBoundingClientRect()
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) onClose()
    }}>
    {open && <>
      <header className="mood-header">
        <div className="mood-heading"><h2>情绪潮汐</h2><button type="button" className="mood-close" aria-label="关闭形象面板" onClick={onClose} autoFocus><X size={20} /></button></div>
        <div ref={tabs} className="mood-tabs" role="tablist" aria-label="情绪与声音" onKeyDown={e => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
          e.preventDefault()
          const next = e.key === 'Home' ? 'mood' : e.key === 'End' ? 'sound' : tab === 'mood' ? 'sound' : 'mood'
          setTab(next); tabs.current?.querySelector<HTMLButtonElement>(`[data-tab="${next}"]`)?.focus()
        }}>
          <button type="button" role="tab" id={`${id}-mood-tab`} data-tab="mood" aria-controls={`${id}-mood`} aria-selected={tab === 'mood'} tabIndex={tab === 'mood' ? 0 : -1} onClick={() => setTab('mood')}><Waves size={16} aria-hidden="true" />情绪</button>
          <button type="button" role="tab" id={`${id}-sound-tab`} data-tab="sound" aria-controls={`${id}-sound`} aria-selected={tab === 'sound'} tabIndex={tab === 'sound' ? 0 : -1} onClick={() => setTab('sound')}><Volume2 size={16} aria-hidden="true" />声音</button>
        </div>
      </header>
      <section role="tabpanel" id={`${id}-mood`} aria-labelledby={`${id}-mood-tab`} hidden={tab !== 'mood'}>
        <TideScene emotion={emotion} observedAt={snapshot?.observedAt} caption={known ? ACTION_LABELS[action] : '状态待同步'}>
          <PortraitState action={action} emotion={emotion} skin={skin} />
        </TideScene>
        <dl style={tideStyle(emotion)}>{rows.map(([name, value]) => {
          const bipolar = name !== '强度'
          const zero = bipolar ? 50 : 0
          const amount = typeof value === 'number' && Number.isFinite(value)
            ? Math.max(bipolar ? -1 : 0, Math.min(1, value)) * (bipolar ? 50 : 100) : null
          return <div key={name}><dt>{name}</dt><dd>
            <span className="tide-track" data-bipolar={bipolar} aria-hidden="true">
              {amount != null && <i style={{ left: `${zero + Math.min(0, amount)}%`, width: `${Math.abs(amount)}%` }} />}
            </span>
            {measurement(value)}
          </dd></div>
        })}</dl>
      </section>
      <section role="tabpanel" id={`${id}-sound`} aria-labelledby={`${id}-sound-tab`} hidden={tab !== 'sound'}>
        {tab === 'sound' && <SpeechSettings />}
      </section>
    </>}
  </dialog>
}
