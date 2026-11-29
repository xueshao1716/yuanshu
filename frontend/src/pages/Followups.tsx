import { useState } from 'react'
import useSWR from 'swr'
import { ListTodo, Check, X, BellOff, Clock, RotateCcw, Plus } from 'lucide-react'
import { FollowupApi, type FollowupItem } from '../api'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import SectionHeader from '../components/SectionHeader'
import { toast } from '../components/shell/Toast'

// 跟进页（2026-11-29，学小豆的「帮你跟进」）：你在对话里说过要办的事、开封过的消耗品。
// 到点小语会问一句；同一件事最多问 2 次，没回就安静搁置；点「别再提」以后同类的都不抽不推。

const CLOSED_TEXT = { done: '办完了', dropped: '不用了', quiet: '问了两次没回，已搁置', pending: '' } as const

function when(iso: string) {
  const d = new Date(iso)
  if (!iso || Number.isNaN(d.getTime())) return ''
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function OpenRow({ it, onDone }: { it: FollowupItem; onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  const act = async (action: 'done' | 'drop' | 'mute' | 'snooze', days?: number) => {
    setBusy(true)
    try { await FollowupApi.resolve(it.id, action, days); onDone() }
    catch (e: any) { toast(e?.message || '操作失败', 'error') }
    finally { setBusy(false) }
  }
  const btn = 'min-h-11 px-3 text-sm inline-flex items-center gap-1'
  return (
    <li className="panel space-y-2" data-slot="followup-open">
      <p className="text-sm text-pi-text break-words">{it.text}</p>
      <p className="text-xs text-pi-dim">
        {it.overdue ? '到点了' : `${when(it.askAt)} 问你`}
        {it.asks > 0 && ` · 已提醒 ${it.asks} 次`}
        {it.kind === 'supply' && ' · 消耗品'}
        {it.source === 'manual' && ' · 你手动加的'}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btn} btn-primary`} disabled={busy} onClick={() => act('done')}><Check size={14} aria-hidden="true" />{it.kind === 'supply' ? '补上了' : '办完了'}</button>
        <button type="button" className={btn} disabled={busy} onClick={() => act('snooze', 1)}><Clock size={14} aria-hidden="true" />明天再问</button>
        <button type="button" className={btn} disabled={busy} onClick={() => act('drop')}><X size={14} aria-hidden="true" />不用了</button>
        <button type="button" className={`${btn} text-pi-dim`} disabled={busy} title="以后同类的事不再记、不再提" onClick={() => act('mute')}><BellOff size={14} aria-hidden="true" />别再提</button>
      </div>
    </li>
  )
}

export default function Followups() {
  const { data, error, mutate } = useSWR('followups', FollowupApi.list, { revalidateOnFocus: true, shouldRetryOnError: false })
  const [text, setText] = useState('')
  const [supply, setSupply] = useState('')
  const [days, setDays] = useState('')
  const refresh = () => void mutate()
  const add = async () => {
    if (!text.trim()) return
    try { await FollowupApi.add(text.trim()); setText(''); refresh() }
    catch (e: any) { toast(e?.message || '没加上', 'error') }
  }
  const opened = async () => {
    if (!supply.trim()) return
    try {
      const r = await FollowupApi.supply(supply.trim(), Number(days) || undefined)
      toast(r.estimate ? `记下了，约 ${r.estimate} 天后提醒补货` : '记下开封时间了，下次再开一份就能算出用量', 'ok')
      setSupply(''); setDays(''); refresh()
    } catch (e: any) { toast(e?.message || '没记上', 'error') }
  }
  const open = data?.open || []
  return (
    <div className="page-shell space-y-6">
      <PageHeader title="跟进" description="你在对话里说过要办的事（「明天要交房租」「提醒我周五体检」）和开封过的东西（「开了一袋猫粮」），小语到点问你一句。同一件事最多问两次。" />
      {error && <p role="alert" className="text-sm text-pi-danger">读取失败，请刷新重试</p>}

      <section className="space-y-3">
        <SectionHeader title={`在跟的（${open.length}）`} />
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void add() }}>
          <input className="input-pi flex-1 min-w-[12rem] min-h-11" value={text} onChange={(e) => setText(e.target.value)} placeholder="手动加一件，比如：周五去体检" aria-label="要跟进的事" />
          <button type="submit" className="btn-primary min-h-11 px-3 inline-flex items-center gap-1" disabled={!text.trim()}><Plus size={14} aria-hidden="true" />加上</button>
        </form>
        {data && open.length === 0 && <EmptyState icon={ListTodo} title="现在没有要跟的事" hint="在对话里说「我明天要…」「提醒我…」，这里就会出现。" />}
        <ul className="space-y-2">{open.map((it) => <OpenRow key={it.id} it={it} onDone={refresh} />)}</ul>
      </section>

      <section className="space-y-3">
        <SectionHeader title="消耗品" description="说过「开了一袋/一瓶…」的会记在这里。说了能用多久就按你说的；没说就按前后两次开封的间隔推算。" />
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void opened() }}>
          <input className="input-pi flex-1 min-w-[8rem] min-h-11" value={supply} onChange={(e) => setSupply(e.target.value)} placeholder="今天开了：猫粮" aria-label="开封的东西" />
          <input className="input-pi w-28 min-h-11" value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ''))} placeholder="能用几天" inputMode="numeric" aria-label="能用几天（可不填）" />
          <button type="submit" className="min-h-11 px-3 text-sm" disabled={!supply.trim()}>记一次开封</button>
        </form>
        {(data?.supplies || []).length > 0 && (
          <ul className="text-sm text-pi-dim space-y-1">
            {data!.supplies.map((s) => (
              <li key={s.name} className="break-words">
                {s.name} · 上次开封 {when(s.lastStart)}
                {s.days ? ` · ${s.explicit ? '你说' : '估计'}约 ${s.days} 天一${s.unit || '份'}` : ' · 还算不出用量（再开一次就有了）'}
              </li>
            ))}
          </ul>
        )}
      </section>

      {(data?.muted || []).length > 0 && (
        <section className="space-y-3">
          <SectionHeader title="别再提" description="这些你说过不用再提，同类的不会再记、也不会再推。" />
          <ul className="flex flex-wrap gap-2">
            {data!.muted.map((m) => (
              <li key={m.key} className="inline-flex items-center gap-1 px-2 py-1 rounded-pi-pill border border-pi-border text-sm">
                <span className="break-all">{m.text}</span>
                <button type="button" className="min-h-8 px-1 text-pi-dim" aria-label={`把「${m.text}」移出别再提`} title="移出" onClick={async () => { await FollowupApi.unmute(m.key); refresh() }}><X size={14} aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(data?.closed || []).length > 0 && (
        <details>
          <summary className="text-sm text-pi-text cursor-pointer">已结束（{data!.closed.length}）</summary>
          <ul className="mt-2 space-y-1 text-sm text-pi-dim">
            {data!.closed.map((it) => (
              <li key={it.id} className="flex flex-wrap items-center gap-2 break-words">
                <span>{it.text}</span>
                <span className="text-xs text-pi-dim2">{CLOSED_TEXT[it.status] || it.status}{it.closedAt ? ` · ${when(it.closedAt)}` : ''}</span>
                <button type="button" className="min-h-8 px-2 text-xs inline-flex items-center gap-1" onClick={async () => { try { await FollowupApi.resolve(it.id, 'reopen'); refresh() } catch (e: any) { toast(e?.message || '操作失败', 'error') } }}><RotateCcw size={12} aria-hidden="true" />重新跟</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
