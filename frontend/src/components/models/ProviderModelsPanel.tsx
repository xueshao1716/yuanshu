// 服务商模型管理（2026-12-15）
// 之前服务商那行只能「重新发现 / 编辑 / 移除」，既不能去掉不需要的模型，也不能随时验证某个模型。
// 这里展开一个面板：勾选保留哪些模型（取消勾选 = 移除）；读取服务商目录把未配置的加回来；
// 验证单个或已选模型（真实短文本请求，逐个顺序执行、可中途停止），结果写回 models-store。
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, CheckCircle2, RefreshCw, Save, Search, X, XCircle } from 'lucide-react'
import { KeysApi } from '../../api'
import type { ConnectionProvider, ProviderModelItem } from './ModelConnectionForm'

type Verification = NonNullable<ProviderModelItem['verification']>
type CatalogItem = { id: string; name?: string }
type Row = { id: string; name: string; configured: boolean; verification?: Verification | null; canVerify?: boolean }

function badge(v: Verification | undefined, checking: boolean) {
  if (checking) return { label: '正在验证…', cls: 'border-pi-accent/30 text-pi-accent', icon: null as null | 'ok' | 'fail' }
  if (v?.ok === true) return { label: '文本验证通过', cls: 'border-pi-success/30 bg-pi-success/10 text-pi-success', icon: 'ok' as const }
  if (v && !v.ok) return { label: v.status === 'inconclusive' ? '尚未确认完整回答' : '上次验证失败', cls: 'border-pi-danger/30 bg-pi-danger/10 text-pi-danger', icon: 'fail' as const }
  return { label: '尚未验证', cls: 'border-pi-border text-pi-dim2', icon: null }
}

export default function ProviderModelsPanel({ provider, onSaved, onRefresh, onClose }: {
  provider: ConnectionProvider
  onSaved: (message: string) => Promise<void>
  onRefresh: () => Promise<void>
  onClose: () => void
}) {
  const configured = provider.modelItems || []
  const configuredKey = configured.map(m => m.id).join('\n')
  const [selected, setSelected] = useState<Set<string>>(() => new Set(configured.map(m => m.id)))
  const [order, setOrder] = useState<string[]>(() => configured.map(m => m.id))
  const [catalog, setCatalog] = useState<CatalogItem[] | null>(null)
  const [catalogLoading, setCatalogLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [currentId, setCurrentId] = useState('')
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [verifyResults, setVerifyResults] = useState<Record<string, Verification>>({})
  const [results, setResults] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const stopRef = useRef(false)
  const alive = useRef(true)
  useEffect(() => () => { alive.current = false; stopRef.current = true }, [])
  // 保存/外部刷新后 modelItems 变了：重置勾选为当前已配置的模型
  useEffect(() => { setSelected(new Set(configuredKey.split('\n').filter(Boolean))) }, [configuredKey])
  // 2026-12-15：模型顺序可调——保存时按这里的顺序写回 models-store（默认模型/兜底列表也按这个顺序展示）
  useEffect(() => { setOrder(configuredKey.split('\n').filter(Boolean)) }, [configuredKey])

  const rows = useMemo<Row[]>(() => {
    const byId = new Map(configured.map(m => [m.id, m]))
    const ordered = [...order.map(id => byId.get(id)).filter((m): m is ProviderModelItem => Boolean(m)), ...configured.filter(m => !order.includes(m.id))]
    const list: Row[] = ordered.map(m => ({ id: m.id, name: m.name || m.id, configured: true, verification: m.verification, canVerify: m.canVerify }))
    for (const c of catalog || []) {
      if (!configured.some(m => m.id === c.id)) list.push({ id: c.id, name: c.name || c.id, configured: false, canVerify: false })
    }
    return list
  }, [configured, catalog, order])

  const selectedIds = rows.filter(r => selected.has(r.id)).map(r => r.id)
  const verifyIds = selectedIds.filter(id => rows.some(r => r.id === id && r.configured && r.canVerify !== false))
  const allTextIds = rows.filter(r => r.configured && r.canVerify !== false).map(r => r.id)
  const configuredRowIds = rows.filter(r => r.configured).map(r => r.id)
  const dirty = selectedIds.length !== configured.length || selectedIds.some((id, i) => id !== configured[i]?.id)
  const filtered = useMemo(() => {
    const k = query.trim().toLowerCase()
    if (!k) return rows
    return rows.filter(r => `${r.id} ${r.name}`.toLowerCase().includes(k))
  }, [rows, query])
  const busy = saving || verifying || catalogLoading

  const toggle = (id: string) => setSelected(prev => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })

  const move = (id: string, dir: -1 | 1) => {
    setOrder(() => {
      const list = rows.filter(r => r.configured).map(r => r.id)
      const i = list.indexOf(id), j = i + dir
      if (i < 0 || j < 0 || j >= list.length) return list
      ;[list[i], list[j]] = [list[j], list[i]]
      return list
    })
  }

  const loadCatalog = async () => {
    if (busy) return
    setCatalogLoading(true); setError(''); setResults('')
    try {
      const r = await KeysApi.catalog({ provider: provider.provider })
      if (!alive.current) return
      setCatalog(r.models || [])
      const extra = (r.models || []).filter(m => !configured.some(c => c.id === m.id)).length
      setResults(`服务商目录共 ${r.modelCount} 个模型${r.truncated ? `（只显示前 500，另有 ${r.truncated} 个）` : ''}；其中 ${extra} 个尚未配置。`)
    } catch (e) { if (alive.current) setError(e instanceof Error ? e.message : '读取服务商目录失败，请重试') }
    finally { if (alive.current) setCatalogLoading(false) }
  }

  const save = async () => {
    if (busy) return
    if (!selectedIds.length) { setError('至少保留一个模型；想整个移除服务商请用「移除」'); return }
    setSaving(true); setError(''); setResults('')
    try {
      const r = await KeysApi.select({ provider: provider.provider, modelIds: selectedIds })
      const text = r.warning || `已保存：保留 ${r.modelCount} 个模型`
      if (alive.current) setResults(text)
      await onSaved(text)
    } catch (e) { if (alive.current) setError(e instanceof Error ? e.message : '保存失败，请重试') }
    finally { if (alive.current) setSaving(false) }
  }

  const verify = async (ids: string[]) => {
    if (busy) return
    const targets = ids.filter(id => rows.some(r => r.id === id && r.configured && r.canVerify !== false))
    if (!targets.length) { setError('没有可验证的文本模型；媒体模型请在对应工具里检查'); return }
    if (targets.length > 1 && !window.confirm(`将依次验证 ${targets.length} 个模型，每个发一次真实短文本请求，可能产生少量费用。继续？`)) return
    setVerifying(true); stopRef.current = false; setError(''); setResults('')
    setProgress({ done: 0, total: targets.length })
    let ok = 0, failed = 0, stopped = false
    for (let i = 0; i < targets.length; i++) {
      if (stopRef.current) { stopped = true; break }
      const id = targets[i]
      if (alive.current) setCurrentId(id)
      try {
        const r = await KeysApi.verify({ provider: provider.provider, modelId: id })
        if (alive.current) setVerifyResults(prev => ({ ...prev, [id]: r }))
        if (r && r.ok === true) ok++; else failed++
      } catch (e) {
        const v: Verification = { ok: false, status: 'failed', message: e instanceof Error ? e.message : '验证失败' }
        if (alive.current) setVerifyResults(prev => ({ ...prev, [id]: v }))
        failed++
      }
      if (alive.current) setProgress({ done: i + 1, total: targets.length })
    }
    if (alive.current) {
      setVerifying(false); setCurrentId('')
      setResults(`验证完成：通过 ${ok} 个，未通过 ${failed} 个${stopped ? '（已停止，其余未验证）' : ''}`)
    }
    try { await onRefresh() } catch {}
  }

  return (
    <div className="mt-3 rounded-pi-lg border border-pi-border-soft bg-pi-bg2/40 p-3 space-y-3" data-slot="provider-models">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-medium text-pi-text">模型管理 · {provider.provider}</div>
        <button type="button" className="btn-tool touch-hit text-sm inline-flex items-center gap-1" onClick={onClose}><X className="w-3.5 h-3.5" aria-hidden="true" />收起</button>
      </div>
      <p className="text-xs text-pi-dim2 leading-relaxed">勾选要保留的模型（取消勾选 = 移除），已勾选的可用 ↑↓ 调顺序；可随时「验证已选」或「验证全部文本」（真实短文本请求，可能产生少量费用）；「读取服务商目录」可把未配置的模型加回来。保存后立即生效。</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-tool touch-hit text-sm inline-flex items-center gap-1.5" disabled={busy} onClick={() => void loadCatalog()}>
          <RefreshCw className={`w-3.5 h-3.5 ${catalogLoading ? 'animate-spin' : ''}`} aria-hidden="true" />{catalogLoading ? '读取目录…' : '读取服务商目录'}
        </button>
        <button type="button" className="btn-tool touch-hit text-sm inline-flex items-center gap-1.5" disabled={busy || !verifyIds.length} onClick={() => void verify(verifyIds)}>
          {verifying ? `验证中 ${progress.done}/${progress.total}` : `验证已选（${verifyIds.length}）`}
        </button>
        <button type="button" className="btn-tool touch-hit text-sm inline-flex items-center gap-1.5" disabled={busy || !allTextIds.length} onClick={() => void verify(allTextIds)}>
          验证全部文本（{allTextIds.length}）
        </button>
        {verifying && <button type="button" className="btn-tool touch-hit text-sm" onClick={() => { stopRef.current = true }}>停止</button>}
        <button type="button" className="btn-primary touch-hit text-sm inline-flex items-center gap-1.5" disabled={busy || !selectedIds.length || !dirty} onClick={() => void save()}>
          <Save className="w-3.5 h-3.5" aria-hidden="true" />{saving ? '保存中…' : `保存选择（${selectedIds.length}）`}
        </button>
        {dirty && !busy && <span className="text-[11px] text-pi-dim2">有未保存的改动</span>}
      </div>
      {rows.length > 8 && <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-pi-dim2 pointer-events-none" aria-hidden="true" />
        <input className="input-pi w-full min-h-11 !pl-9 !text-base" placeholder="过滤模型 ID / 名称" aria-label="过滤模型" value={query} onChange={e => setQuery(e.target.value)} />
      </div>}
      {catalogLoading && <p role="status" className="text-xs text-pi-dim">正在读取服务商目录…</p>}
      {!rows.length && <p className="text-sm text-pi-dim">这个服务商当前没有模型；可先「读取服务商目录」或重新接入。</p>}
      {!!rows.length && <ul className="max-h-80 overflow-y-auto rounded-pi-md border border-pi-border-soft divide-y divide-pi-border-soft">
        {filtered.map(row => {
          const v = verifyResults[row.id] ?? row.verification ?? undefined
          const checking = verifying && currentId === row.id
          const b = badge(v, checking)
          const naturalIndex = configuredRowIds.indexOf(row.id)
          const reorderable = row.configured && selected.has(row.id)
          return (
            <li key={row.id} className="flex items-start gap-2.5 px-2.5 py-2">
              <input type="checkbox" className="mt-1.5" checked={selected.has(row.id)} onChange={() => toggle(row.id)} aria-label={`保留 ${row.id}`} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm text-pi-text break-all font-mono">{row.id}</span>
                  {row.name && row.name !== row.id && <span className="text-[11px] text-pi-dim2 break-all">{row.name}</span>}
                  {!row.configured && <span className="text-[10px] px-1.5 py-0.5 rounded-pi-pill border border-pi-border text-pi-dim2">未配置</span>}
                  <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-pi-pill border ${b.cls}`} title={v?.checkedAt ? `上次验证 ${new Date(v.checkedAt).toLocaleString()}` : undefined}>
                    {b.icon === 'ok' ? <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> : b.icon === 'fail' ? <XCircle className="w-3 h-3" aria-hidden="true" /> : null}
                    {b.label}
                  </span>
                </div>
                {v && !v.ok && v.message && <p className="text-[11px] text-pi-dim mt-0.5 break-words">{v.message}</p>}
              </div>
              <div className="flex items-center gap-0.5 flex-shrink-0">
                <button type="button" className="btn-tool touch-hit" aria-label={`上移 ${row.id}`} title={reorderable ? '上移' : '勾选后可调顺序'} disabled={busy || !reorderable || naturalIndex <= 0} onClick={() => move(row.id, -1)}><ArrowUp className="w-3.5 h-3.5" aria-hidden="true" /></button>
                <button type="button" className="btn-tool touch-hit" aria-label={`下移 ${row.id}`} title={reorderable ? '下移' : '勾选后可调顺序'} disabled={busy || !reorderable || naturalIndex < 0 || naturalIndex >= configuredRowIds.length - 1} onClick={() => move(row.id, 1)}><ArrowDown className="w-3.5 h-3.5" aria-hidden="true" /></button>
              </div>
              <button type="button" className="btn-tool touch-hit text-xs flex-shrink-0" disabled={busy || !row.configured || row.canVerify === false}
                title={!row.configured ? '保存后可验证' : row.canVerify === false ? '媒体模型：请在对应工具里验证' : '发一次真实短文本请求'}
                onClick={() => void verify([row.id])}>
                {checking ? '验证中…' : row.canVerify === false ? '媒体模型' : '验证'}
              </button>
            </li>
          )
        })}
        {!filtered.length && <li className="px-3 py-3 text-sm text-pi-dim2">没有匹配的模型</li>}
      </ul>}
      {verifying && progress.total > 0 && <p role="status" className="text-xs text-pi-accent">验证中 {progress.done}/{progress.total}… 可点「停止」，剩余模型不会继续发请求。</p>}
      {error && <p role="alert" className="text-sm text-pi-danger break-words">{error}</p>}
      {results && <p role="status" className="text-sm text-pi-success break-words">{results}</p>}
    </div>
  )
}
