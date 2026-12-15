import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { UserRound, Pencil, Trash2 } from 'lucide-react'
import { AboutMeApi, FollowupApi } from '../api'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import './personal.css'
import { toast } from '../components/shell/Toast'

// 关于你（2026-11-29，学小豆的「关于你」）：她记得你什么，一页看全，记错的当场改掉或删掉。
// 来源：关系记忆 / 纠正记忆 / 固定约定（markdown 按段）+ 记忆库里的偏好和事实（sqlite 按条）。
// 每次改动服务端都留了改前改后（记忆/运行时/关于你-改动.jsonl），删错了能找回。

function Editable({ title, body, onSave, onRemove }: {
  title: string; body: string; onSave: (body: string) => Promise<void>; onRemove: () => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(body)
  const [busy, setBusy] = useState(false)
  const run = async (work: () => Promise<void>) => {
    setBusy(true)
    try { await work(); setEditing(false) }
    catch (e: any) { toast(e?.message || '操作失败', 'error') }
    finally { setBusy(false) }
  }
  return (
    <li className="memory-row" data-slot="about-block">
      <div className="memory-copy">
        {title && <p className="font-medium text-sm">{title}</p>}
        {!editing && <p className="text-sm whitespace-pre-wrap text-pi-dim">{body || '（空）'}</p>}
        {editing && (
          <div className="space-y-2">
            <textarea autoFocus className="input-pi w-full" value={draft} onChange={e => setDraft(e.target.value)} aria-label="记忆内容" />
            <button type="button" className="btn-primary min-h-11 px-3" disabled={busy || !draft.trim()} onClick={() => void run(() => onSave(draft))}>保存</button>
            <button type="button" className="min-h-11 px-3 text-sm" disabled={busy} onClick={() => setEditing(false)}>取消</button>
          </div>
        )}
      </div>
      {!editing && <div className="memory-actions">
          <button type="button" className="min-h-11 min-w-11 inline-flex items-center justify-center text-pi-dim" aria-label={`改「${title || body.slice(0, 20)}」`} onClick={() => { setDraft(body); setEditing(true) }}><Pencil size={14} aria-hidden="true" /></button>
          <button type="button" className="min-h-11 min-w-11 inline-flex items-center justify-center text-pi-danger" aria-label={`删除「${title || body.slice(0, 20)}」`} disabled={busy}
            onClick={() => { if (confirm(`删掉这段记忆？\n\n${(title ? title + '\n' : '') + body.slice(0, 200)}`)) void run(onRemove) }}><Trash2 size={14} aria-hidden="true" /></button>
      </div>}
    </li>
  )
}

type Entry = { id: string; title: string; body: string; save: (text: string) => Promise<void>; remove: () => Promise<void> }
type Group = { key: string; label: string; entries: Entry[]; total?: number }

const requestedGroup = () => new URLSearchParams(location.hash.split('?')[1]).get('group')

export default function AboutMe() {
  const options = { shouldRetryOnError: false }
  const about = useSWR('about-me', AboutMeApi.get, options)
  const follow = useSWR('followups', FollowupApi.list, options)
  const pref = useSWR('about-facts-preference', () => AboutMeApi.facts('preference'), options)
  const fact = useSWR('about-facts-fact', () => AboutMeApi.facts('fact'), options)
  const [selected, select] = useState(requestedGroup)
  const [limit, setLimit] = useState(10)
  useEffect(() => {
    const sync = () => { select(requestedGroup()); setLimit(10) }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const requests = [about, follow, pref, fact]
  const failed = requests.some(r => r.error)
  const loading = requests.some(r => r.isLoading)
  const groups: Group[] = []
  function addSource(key: string) {
    const src = about.data?.sources.find(s => s.key === key)
    if (!src?.blocks.length) return
    groups.push({ key, label: src.label, entries: src.blocks.map(b => ({
      id: b.id, title: b.heading, body: b.body,
      save: async text => { await AboutMeApi.edit(b.id, text); void about.mutate() },
      remove: async () => { await AboutMeApi.remove(b.id); void about.mutate() },
    })) })
  }
  function addFacts(key: string, label: string, request: typeof pref) {
    if (!request.data?.items.length) return
    groups.push({ key, label, total: request.data.total, entries: request.data.items.map(item => ({
      id: item.id, title: '', body: item.summary,
      save: async text => { await AboutMeApi.editFact(item.id, text); void request.mutate() },
      remove: async () => { await AboutMeApi.removeFact(item.id); void request.mutate() },
    })) })
  }
  addSource('relation')
  addFacts('preference', '偏好', pref)
  addFacts('fact', '事实', fact)
  addSource('correction')
  addSource('fixed')
  const muted = follow.data?.muted || []
  if (muted.length) groups.push({ key: 'muted', label: '别再提', entries: [], total: muted.length })
  const active = groups.find(g => g.key === selected) || groups[0]
  const unmute = async (key: string) => {
    try { await FollowupApi.unmute(key); void follow.mutate() }
    catch { toast('移出失败，请重试', 'error') }
  }
  return (
    <div className="personal-page">
      <PageHeader title="关于你" />
      {failed && <p role="alert" className="text-sm text-pi-danger">部分记忆读取失败，请刷新重试</p>}
      {loading && !active && <p role="status">读取中…</p>}
      {!failed && !loading && groups.length === 0 && <EmptyState icon={UserRound} title="还没有个人记忆" />}
      {active && <>
        <div className="personal-tabs" role="group" aria-label="记忆分类">
          {groups.map(g => (
            <button key={g.key} type="button" aria-pressed={active.key === g.key}
              onClick={() => {
                select(g.key)
                setLimit(10)
                history.replaceState(history.state, '', '#/aboutme?group=' + g.key)
              }}>
              {g.label} <span>{g.total ?? g.entries.length}</span>
            </button>
          ))}
        </div>
        {active.key === 'muted' ? (
          <ul>{muted.map(m => (
            <li key={m.key} className="flex items-center gap-3 border-b border-pi-border">
              <span className="flex-1 text-sm">{m.text}</span>
              <button type="button" className="min-h-11 px-2 text-sm" onClick={() => void unmute(m.key)}>移出</button>
            </li>
          ))}</ul>
        ) : (
          <ul key={active.key}>
            {active.entries.slice(0, limit).map(item => (
              <Editable key={item.id} title={item.title} body={item.body} onSave={item.save} onRemove={item.remove} />
            ))}
          </ul>
        )}
        {active.entries.length > limit ?
          <button type="button" className="min-h-11 text-sm text-pi-accent" onClick={() => setLimit(n => n + 10)}>显示更多</button>
          : active.key !== 'muted' && (active.total || 0) > active.entries.length &&
            <p className="mt-3 text-xs text-pi-dim">这里只列最近 {active.entries.length} 条，全部内容在「知识 · 记忆库」。</p>}
      </>}
    </div>
  )
}
