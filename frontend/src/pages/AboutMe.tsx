import { useState } from 'react'
import useSWR from 'swr'
import { UserRound, Pencil, Trash2 } from 'lucide-react'
import { AboutMeApi, FollowupApi, type AboutBlock, type AboutSource } from '../api'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import SectionHeader from '../components/SectionHeader'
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
    <li className="panel space-y-2" data-slot="about-block">
      <div className="flex items-start gap-2">
        {title && <p className="flex-1 min-w-0 text-sm text-pi-text font-medium break-words">{title}</p>}
        {!title && <span className="flex-1" />}
        {!editing && <>
          <button type="button" className="min-h-11 min-w-11 inline-flex items-center justify-center text-pi-dim" aria-label={`改「${title || body.slice(0, 20)}」`} onClick={() => { setDraft(body); setEditing(true) }}><Pencil size={14} aria-hidden="true" /></button>
          <button type="button" className="min-h-11 min-w-11 inline-flex items-center justify-center text-pi-danger" aria-label={`删除「${title || body.slice(0, 20)}」`} disabled={busy}
            onClick={() => { if (confirm(`删掉这段记忆？\n\n${(title ? title + '\n' : '') + body.slice(0, 200)}`)) void run(onRemove) }}><Trash2 size={14} aria-hidden="true" /></button>
        </>}
      </div>
      {editing ? (
        <div className="space-y-2">
          <textarea className="input-pi w-full min-h-[8rem]" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="记忆内容" />
          <div className="flex gap-2">
            <button type="button" className="btn-primary min-h-11 px-3" disabled={busy || !draft.trim()} onClick={() => void run(() => onSave(draft))}>保存</button>
            <button type="button" className="min-h-11 px-3 text-sm" disabled={busy} onClick={() => setEditing(false)}>取消</button>
          </div>
        </div>
      ) : body ? <p className="text-sm text-pi-dim whitespace-pre-wrap break-words">{body}</p> : <p className="text-xs text-pi-dim2">（空）</p>}
    </li>
  )
}

function MdSource({ src, onChanged, collapsed }: { src: AboutSource; onChanged: () => void; collapsed?: boolean }) {
  const blocks = src.blocks
  const list = (
    <ul className="space-y-2">
      {blocks.map((b: AboutBlock) => (
        <Editable key={b.id} title={b.heading} body={b.body}
          onSave={async (body) => { await AboutMeApi.edit(b.id, body); toast('改好了', 'ok'); onChanged() }}
          onRemove={async () => { await AboutMeApi.remove(b.id); toast('删掉了', 'ok'); onChanged() }} />
      ))}
    </ul>
  )
  return (
    <section className="space-y-3">
      {collapsed ? (
        <details>
          <summary className="text-sm text-pi-text cursor-pointer">{src.label}（{blocks.length} 段，含项目约定和状态）</summary>
          <div className="mt-3">{list}</div>
        </details>
      ) : <>
        <SectionHeader title={`${src.label}（${blocks.length}）`} description={src.key === 'correction' ? '你纠正过她的做法，她每次都会带着这些提醒自己。' : undefined} />
        {blocks.length ? list : <p className="text-sm text-pi-dim">还没有。</p>}
      </>}
    </section>
  )
}

function FactSource({ type, label }: { type: 'preference' | 'fact'; label: string }) {
  const { data, mutate } = useSWR(`about-facts-${type}`, () => AboutMeApi.facts(type), { shouldRetryOnError: false })
  const items = data?.items || []
  if (!items.length) return null
  return (
    <section className="space-y-3">
      <SectionHeader title={`${label}（${data!.total}）`} description={data!.total > items.length ? `只列最近 ${items.length} 条，全部在「知识 · 记忆库」` : undefined} />
      <ul className="space-y-2">
        {items.map((it) => (
          <Editable key={it.id} title="" body={it.summary}
            onSave={async (summary) => { await AboutMeApi.editFact(it.id, summary); toast('改好了', 'ok'); void mutate() }}
            onRemove={async () => { await AboutMeApi.removeFact(it.id); toast('删掉了', 'ok'); void mutate() }} />
        ))}
      </ul>
    </section>
  )
}

export default function AboutMe() {
  const { data, error, mutate } = useSWR('about-me', AboutMeApi.get, { revalidateOnFocus: true, shouldRetryOnError: false })
  const { data: fu, mutate: mutateFu } = useSWR('followups', FollowupApi.list, { shouldRetryOnError: false })
  const sources = data?.sources || []
  const pick = (k: AboutSource['key']) => sources.find((s) => s.key === k)
  const relation = pick('relation'), correction = pick('correction'), fixed = pick('fixed')
  const refresh = () => void mutate()
  const empty = data && sources.every((s) => !s.blocks.length)
  return (
    <div className="page-shell space-y-6">
      <PageHeader title="关于你" description="小语记得的关于你的事都在这里。记错了、过时了、不想让她记的，直接改掉或删掉。" />
      {error && <p role="alert" className="text-sm text-pi-danger">读取失败，请刷新重试</p>}
      {empty && <EmptyState icon={UserRound} title="她还不太了解你" hint="多聊几句「我喜欢…」「以后别…」，这里就会慢慢有内容。" />}
      {relation && <MdSource src={relation} onChanged={refresh} />}
      <FactSource type="preference" label="记住的偏好" />
      <FactSource type="fact" label="记住的事实" />
      {correction && <MdSource src={correction} onChanged={refresh} />}
      {(fu?.muted || []).length > 0 && (
        <section className="space-y-3">
          <SectionHeader title="别再提" description="你说过不用再提的事，跟进和提醒都会绕开。" />
          <ul className="flex flex-wrap gap-2">
            {fu!.muted.map((m) => (
              <li key={m.key} className="inline-flex items-center gap-1 px-2 py-1 rounded-pi-pill border border-pi-border text-sm">
                <span className="break-all">{m.text}</span>
                <button type="button" className="min-h-8 px-1 text-pi-dim text-xs" onClick={async () => { await FollowupApi.unmute(m.key); void mutateFu() }}>移出</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {fixed && <MdSource src={fixed} onChanged={refresh} collapsed />}
    </div>
  )
}
