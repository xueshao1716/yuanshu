import { useState } from 'react'
import WeatherCity from './WeatherCity'
import useSWR from 'swr'
import { HerViewApi, type HerViewItem } from '../api'
import { toast } from '../components/shell/Toast'
import { errorText } from './shared'

// 她眼中的你（2026-12-18）：长期偏好/印象。查来源、纠正、停用、删除。
// 注入在系统提示的长期记忆段；本轮明确要求优先；停用/删除后不再注入，删除也不会被旧摘要自动恢复。
const CATEGORIES = ['称呼', '沟通', '工作习惯', '内容偏好', '雷区', '其他']
const fmt = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
function sourceText(it: HerViewItem) {
  const s = it.source
  if (!s) return '未记录'
  const types: Record<string, string> = { manual: '手动补充', conversation: '对话', summary: '旧记忆摘要', feedback: '反馈', goal: '目标' }
  const parts: string[] = []
  if (s.type) parts.push(types[s.type] || s.type)
  if (s.label) parts.push(s.label)
  if (s.sessionName) parts.push(`会话「${s.sessionName}」`)
  if (s.sessionId) parts.push(s.sessionId)
  if (s.file) parts.push(s.file)
  if (s.at) parts.push(fmt(s.at))
  if (s.quote) parts.push(`原话：「${s.quote}」`)
  return parts.join(' · ') || '未记录'
}

export default function HerView() {
  const { data, error, mutate } = useSWR('her-view', HerViewApi.list, { revalidateOnFocus: true, shouldRetryOnError: false })
  const [busy, setBusy] = useState('')
  const [newText, setNewText] = useState('')
  const [newCategory, setNewCategory] = useState('沟通')
  const [newSource, setNewSource] = useState('')
  const [editingId, setEditingId] = useState('')
  const [editText, setEditText] = useState('')
  const items = data?.items || []

  async function run(key: string, work: () => Promise<unknown>) {
    if (busy) return
    setBusy(key)
    try { await work(); await mutate() }
    catch (e) { toast(errorText(e), 'error') }
    finally { setBusy('') }
  }
  const add = () => {
    const text = newText.trim()
    if (text.length < 2) { toast('偏好内容至少 2 个字', 'error'); return }
    void run('add', async () => {
      await HerViewApi.add({ text, category: newCategory, ...(newSource.trim() ? { source: { type: 'manual', label: newSource.trim() } } : {}) })
      setNewText(''); setNewSource('')
      toast('已记下这条长期偏好，下一轮开始生效', 'ok')
    })
  }
  const saveEdit = (it: HerViewItem) => {
    const text = editText.trim()
    if (text.length < 2) { toast('偏好内容至少 2 个字', 'error'); return }
    void run(`edit:${it.id}`, async () => {
      await HerViewApi.update(it.id, { text })
      setEditingId(''); setEditText('')
      toast('已纠正，下一轮同类任务按新内容执行', 'ok')
    })
  }
  const toggle = (it: HerViewItem) => void run(`toggle:${it.id}`, async () => {
    await HerViewApi.update(it.id, { enabled: !it.enabled })
    toast(it.enabled ? '已停用：不再注入，旧摘要里的同样内容也会被过滤' : '已启用：下一轮重新注入', 'ok')
  })
  const remove = (it: HerViewItem) => {
    if (!window.confirm(`删除这条长期偏好？\n「${it.text.slice(0, 60)}」\n删除后不再注入，也不会从旧摘要自动恢复。`)) return
    void run(`del:${it.id}`, async () => {
      await HerViewApi.remove(it.id)
      toast('已删除并记录删除标记', 'ok')
    })
  }
  const importLegacy = () => void run('import', async () => {
    const r = await HerViewApi.importLegacy()
    toast(`从旧记忆摘要导入 ${r.added} 条${r.skipped.tombstoned ? `，跳过已删除 ${r.skipped.tombstoned} 条` : ''}${r.skipped.suppressed ? `，跳过停用/已纠正 ${r.skipped.suppressed} 条` : ''}${r.skipped.duplicate ? `，跳过重复 ${r.skipped.duplicate} 条` : ''}`, 'ok')
  })

  return (
    <div className="space-y-4">
      <WeatherCity />
      <p className="text-sm leading-relaxed text-pi-dim">
        她长期记住的关于你的偏好和印象。每条都能查来源、纠正、停用或删除；<strong className="text-pi-text">本轮你明确说出的要求优先于这些长期偏好</strong>；停用或删除后不再注入，也不会从旧摘要或旧对话里自动恢复。
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-ghost min-h-11 px-3 text-sm" disabled={!!busy} onClick={importLegacy}>{busy === 'import' ? '正在导入…' : '从旧记忆摘要导入'}</button>
        <span className="text-xs text-pi-dim2">已启用 {data?.enabledCount ?? 0} · 已停用 {data?.disabledCount ?? 0} · 已删除 {data?.deletedCount ?? 0}</span>
      </div>
      {error && <p role="alert" className="text-sm text-pi-danger">读取失败：{errorText(error)}</p>}
      {!data && !error && <p role="status" className="text-sm text-pi-dim2">正在读取…</p>}
      {data && items.length === 0 && <p className="text-sm text-pi-dim2">还没有长期偏好。可以在下面记一条，或从旧记忆摘要导入。</p>}
      <ul className="space-y-2">
        {items.map(it => <li key={it.id} className={`rounded-pi-md border p-3 ${it.enabled ? 'border-pi-border-soft' : 'border-pi-border-soft opacity-70'}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] px-1.5 py-0.5 rounded-pi-pill border border-pi-border text-pi-dim">{it.category || '其他'}</span>
            {!it.enabled && <span className="text-[11px] text-pi-dim2">已停用（不注入）</span>}
            <div className="ml-auto flex flex-wrap items-center gap-1">
              {editingId !== it.id && <button type="button" className="btn-ghost min-h-9 px-2 text-xs" disabled={!!busy} onClick={() => { setEditingId(it.id); setEditText(it.text) }}>纠正</button>}
              <button type="button" className="btn-ghost min-h-9 px-2 text-xs" disabled={!!busy} onClick={() => toggle(it)}>{it.enabled ? '停用' : '启用'}</button>
              <button type="button" className="btn-ghost min-h-9 px-2 text-xs text-pi-dim" disabled={!!busy} onClick={() => remove(it)}>删除</button>
            </div>
          </div>
          {editingId === it.id ? <div className="mt-2 flex flex-wrap gap-2">
            <input className="input-pi min-h-11 text-sm flex-1 min-w-[220px]" aria-label="纠正偏好内容" value={editText} onChange={e => setEditText(e.target.value)} maxLength={500} />
            <button type="button" className="btn-primary min-h-11 px-3 text-sm" disabled={!!busy} onClick={() => saveEdit(it)}>保存纠正</button>
            <button type="button" className="btn-ghost min-h-11 px-3 text-sm" onClick={() => { setEditingId(''); setEditText('') }}>取消</button>
          </div> : <p className="text-sm text-pi-text mt-1 break-words">{it.text}</p>}
          <p className="text-xs text-pi-dim2 mt-1 break-words">来源：{sourceText(it)}</p>
          {it.correctedAt && <p className="text-[11px] text-pi-dim2 mt-0.5">纠正于 {fmt(it.correctedAt)}</p>}
        </li>)}
      </ul>
      <div className="rounded-pi-md border border-pi-border-soft p-3 space-y-2">
        <h3 className="text-sm font-medium text-pi-text">记一条新的长期偏好</h3>
        <div className="flex flex-wrap gap-2">
          <input className="input-pi min-h-11 text-sm flex-1 min-w-[240px]" aria-label="新的长期偏好" placeholder="例如：做视频时开场节奏要慢一点" value={newText} onChange={e => setNewText(e.target.value)} maxLength={500} />
          <select className="input-pi min-h-11 text-sm" aria-label="偏好分类" value={newCategory} onChange={e => setNewCategory(e.target.value)}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <input className="input-pi min-h-11 text-sm flex-1 min-w-[220px]" aria-label="这条偏好的来源" placeholder="来源（可选，如：对话 · 崆峒山宣传片 · 原话：开场节奏慢）" value={newSource} onChange={e => setNewSource(e.target.value)} maxLength={200} />
          <button type="button" className="btn-primary min-h-11 px-3 text-sm" disabled={!!busy || newText.trim().length < 2} onClick={add}>{busy === 'add' ? '保存中…' : '记下来'}</button>
        </div>
      </div>
    </div>
  )
}
