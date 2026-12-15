// ModelPicker —— 可搜索的模型选择器（2026-12-15）
//
// 起因：模型中心「默认模型 / 兜底模型」用的是原生 <select>，72 个模型一字排开，
// 想找 Aiken 里的某个模型只能滚很久。这里用「按钮 + 搜索框 + 列表」替掉原生下拉，
// 可按名称 / 服务商 / ID 过滤，选中即回调。
import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'

export type ModelPickerOption = { value: string; label: string; hint?: string }

export default function ModelPicker({ options, value, onChange, placeholder = '选择模型…', ariaLabel, disabled = false }: {
  options: ModelPickerOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel?: string
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [open])
  useEffect(() => { if (!open) setQ('') }, [open])

  const selected = options.find(o => o.value === value)
  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase()
    if (!k) return options
    return options.filter(o => `${o.label} ${o.hint || ''} ${o.value}`.toLowerCase().includes(k))
  }, [options, q])

  return (
    <div ref={rootRef} className="relative w-full sm:w-96 max-w-full">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(v => !v)}
        className="input-pi w-full min-h-11 flex items-center justify-between gap-2 text-left !text-base disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <span className={`truncate ${selected ? 'text-pi-text' : 'text-pi-dim2'}`}>{selected ? selected.label : placeholder}</span>
        <ChevronDown className={`w-4 h-4 text-pi-dim flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 rounded-pi-lg border border-pi-border bg-pi-bg1 shadow-2xl overflow-hidden">
          <div className="relative border-b border-pi-border-soft">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-pi-dim2 pointer-events-none" aria-hidden="true" />
            <input
              autoFocus
              className="input-pi w-full min-h-11 !pl-9 !text-base"
              placeholder="搜索模型 / 服务商 / ID"
              aria-label="搜索模型"
              value={q}
              onChange={e => setQ(e.target.value)}
            />
          </div>
          <div role="listbox" aria-label={ariaLabel} className="max-h-64 overflow-y-auto py-1">
            {filtered.map(o => {
              const active = o.value === value
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-pi-bg-hover ${active ? 'bg-pi-accent/10' : ''}`}
                  onClick={() => { onChange(o.value); setOpen(false) }}
                >
                  <span className="flex-1 min-w-0">
                    <span className={`block text-sm truncate ${active ? 'text-pi-accent font-medium' : 'text-pi-text'}`}>{o.label}</span>
                    {o.hint && <span className="block text-[11px] text-pi-dim2 font-mono truncate">{o.hint}</span>}
                  </span>
                  {active && <Check className="w-4 h-4 text-pi-accent flex-shrink-0" aria-hidden="true" />}
                </button>
              )
            })}
            {!filtered.length && <p className="px-3 py-3 text-sm text-pi-dim2">没有匹配的模型</p>}
          </div>
        </div>
      )}
    </div>
  )
}
