import type { CSSProperties, ReactNode } from 'react'
import type { useXiaoyuEmotion } from '../../lib/useXiaoyuEmotion'

type Emotion = ReturnType<typeof useXiaoyuEmotion>

export function tideStyle(emotion: Emotion) {
  const { valence, arousal } = emotion.state ?? {}
  const active = emotion.status === 'observed'
  const v = active && Number.isFinite(valence) ? Math.max(-1, Math.min(1, valence)) : 0
  const speed = active && Number.isFinite(arousal) ? Math.max(-1, Math.min(1, arousal)) : 0
  return {
    '--sea': active ? `hsl(${193 - v * 42} 48% 43%)` : '#758b9d',
    '--sun': active ? `hsl(${42 - v * 18} 93% 76%)` : '#c6d1d9',
    '--swell': `${9 - speed * 3}s`,
  } as CSSProperties
}

export function Waterline() {
  return <svg className="tide-water" aria-hidden="true" viewBox="0 0 400 70" preserveAspectRatio="none">
    <path opacity=".19" d="M-50 38 Q30 2 115 27 T280 28 T460 22 V75 H-50Z" />
    <path opacity=".34" d="M-50 35 Q46 64 145 34 T325 32 T460 36 V75 H-50Z" />
    <path opacity=".75" d="M-50 53 Q40 32 126 48 T291 41 T460 49 V75 H-50Z" />
    <path fill="none" stroke="currentColor" opacity=".68" d="M-50 48 Q40 27 126 43 T291 36 T460 44" />
  </svg>
}

export function TideScene({ emotion, observedAt, caption, children }: {
  emotion: Emotion; observedAt?: number | null; caption: string; children: ReactNode
}) {
  const { status, meta } = emotion
  const stamp = observedAt != null ? new Date(observedAt) : null
  const source = status === 'stale' ? '连接中断 · 上次记录' : status === 'historical' ? '历史记录' : '最近对话'
  return <div className="tide-scene" style={tideStyle(emotion)} data-status={status}>
    <div className="tide-copy">
      <span>{caption}</span>
      <strong className="mood-current">{status === 'unavailable' ? '暂无观测' : meta.label}</strong>
      {status !== 'unavailable' && <small>{source}
        {stamp && Number.isFinite(stamp.getTime()) && <time dateTime={stamp.toISOString()} title={stamp.toLocaleString()}>
          {stamp.toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
        </time>}
      </small>}
    </div>
    {children}
    <Waterline />
  </div>
}
