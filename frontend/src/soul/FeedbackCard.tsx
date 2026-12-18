import { useState } from 'react'
import useSWR from 'swr'
import { api, SystemApi } from '../api'
import './feedback-inbox.css'

type Proof = { change: string; verify: string }
const categories = { local: '本机异常', external: '外部自动上报', feedback: '用户反馈', idea: '功能建议' }
type Category = keyof typeof categories
type Item = {
  category?: Category; source?: string; type?: string
  id: string; at: number; title: string; detail?: string; status: string; signature?: string
  platform?: string; version?: string; build?: string; deviceKey?: string; ticketId?: string
  contact?: string; advice?: string; automated?: boolean; recurrenceOf?: string; env?: { occurredAt?: number }
  proposal?: string; verification?: Proof; replyTo?: string
  replies?: { id: string; at: number; text: string; relayed: boolean }[]
}
type Health = { configured: boolean; destination?: string; enabled: boolean; devMachine: boolean; hasBuild: boolean; lastDecision?: string }
const tabs = ['待处理', '待验证', '历史'] as const
const intakeMessages = {
  'mail-failed': '邮箱同步失败，请检查网络和邮箱授权',
  'mail-stale': '邮箱已超过 15 分钟未同步，请检查同步进程',
  'cloud-failed': '云端同步失败，请检查网络和接收端配置',
  'cloud-stale': '云端已超过 15 分钟未同步，请检查同步进程',
  queue: '有反馈超过 5 分钟未入箱，请检查收件箱容量和导入日志',
  unknown: '反馈同步状态读取失败，请检查工作空间权限',
}
type Tab = typeof tabs[number]
function classify(i: Item): Category {
  if (i.category) return i.category
  if (i.type === 'idea') return 'idea'
  if (i.source === 'local') return 'local'
  return i.source === 'public' && i.title.startsWith('[自动上报]') ? 'external' : 'feedback'
}
const stage = (i: Item): Tab => i.status !== 'open' ? '历史' : i.proposal ? '待验证' : '待处理'
const date = (n: number) => new Date(n).toLocaleString('zh-CN', { hour12: false, dateStyle: 'short', timeStyle: 'short' })
function channel(h?: Health) {
  if (!h) return '服务端待更新，当前仅供查看'
  if (h.configured && h.destination === '') return '上报地址无效，请配置 HTTPS 地址'
  if (h.enabled === false) return h.destination ? '未开启上报 · 接收方 ' + h.destination : '自动记录与上报已关闭'
  if (h.devMachine) return '开发机不自动外发'
  if (!h.configured) return '本机未配置上报地址'
  return [h.destination, h.lastDecision === 'failed' ? '最近一次上报失败' : h.lastDecision === 'sent' ? '最近一次上报已确认' : '已配置上报地址', !h.hasBuild && '缺少构建号'].filter(Boolean).join(' · ')
}

export default function FeedbackCard() {
  const { data, error, mutate } = useSWR('soul-feedback', () => api<{ items: Item[]; health?: Health; intakeAlerts?: (keyof typeof intakeMessages)[] }>('/api/feedback'), { refreshInterval: 60000 })
  const triage = useSWR('soul-feedback-triage', SystemApi.feedbackTriage, { refreshInterval: 60000 })
  const [tab, setTab] = useState<Tab>('待处理')
  const [filter, setFilter] = useState<Category | 'all'>('all')
  const [drafts, setDrafts] = useState<Record<string, Proof>>({})
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const act = async (i: Item, action: 'save' | 'close' | 'reply' | 'ignore', proof: Proof) => {
    setBusy(true)
    setMsg('')
    try {
      if (action === 'reply') {
        const result = await SystemApi.feedbackReply(i.id, { kind: 'resolved', ...proof })
        setMsg(result.relay?.ok ? '已结案并回信' : '已结案，回信未送达，仅保存在本机')
      } else {
        const status = action === 'save' ? 'open' : action === 'close' ? 'done' : 'wontfix'
        await SystemApi.feedbackMark(i.id, status, action === 'save' ? { change: proof.change } : action === 'close' ? proof : undefined)
        setMsg(action === 'save' ? '已存入待验证' : action === 'close' ? '已验证并归档' : '已归档为不修')
      }
      await Promise.all([mutate(), triage.mutate()])
      if (action === 'save') setTab('待验证')
    } catch (e) { setMsg(e instanceof Error ? e.message : '操作失败，请重试') }
    finally { setBusy(false) }
  }
  if (!data) return error ? <button type="button" onClick={() => void mutate()}>收件箱读取失败，重试</button> : <p>读取中…</p>

  const now = Date.now()
  const week = 7 * 86400000
  const items = filter === 'all' ? data.items : data.items.filter(i => classify(i) === filter)
  const recent = items.filter(i => i.at >= now - week)
  const previous = items.filter(i => i.at >= now - 2 * week && i.at < now - week)
  const devices = new Set(recent.map(i => i.deviceKey).filter(Boolean))
  const groups = new Map<string, Item[]>()
  for (const i of items.filter(i => stage(i) === tab)) {
    const key = data.health && i.signature || i.id
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(i)
  }
  const verdicts = new Map(triage.data?.items.map(t => [t.id, t]))
  return <div className="feedback-inbox">
    <div className="fi-row fi-toolbar">
      <div className="fi-row fi-tabs">
        {tabs.map(t => <button key={t} type="button" aria-pressed={t === tab} onClick={() => { setTab(t); setMsg('') }}>
          {t} {items.filter(i => stage(i) === t).length}
        </button>)}
      </div>
      <select aria-label="反馈分类" value={filter} onChange={e => { setFilter(e.target.value as Category | 'all'); setMsg('') }}>
        <option value="all">全部分类 {data.items.length}</option>
        {Object.entries(categories).map(([key, label]) =>
          <option key={key} value={key}>{label} {data.items.filter(i => classify(i) === key).length}</option>)}
      </select>
    </div>
    <p className="fi-meta">近 7 天新增 <b>{recent.length}</b> · 前 7 天 {previous.length}
      {data.health && <> · 复发 {recent.filter(i => i.recurrenceOf).length} · 已识别设备 {devices.size}</>}
    </p>
    <p className="fi-meta">{channel(data.health)}{items.length > 0 && ' · 最近收件 ' + date(items[0].at)}</p>
    {data.intakeAlerts?.map(code => intakeMessages[code] && <p role="status" key={code}>{intakeMessages[code]}</p>)}
    {error && <p role="alert">刷新失败，当前为上次数据</p>}
    {msg && <p role="status">{msg}</p>}
    {!groups.size && <p className="fi-empty">{tab === '历史' ? '还没有归档记录' : '暂无' + tab + '反馈'}</p>}
    {Array.from(groups, ([key, list]) => {
      const first = list[0]
      return <details key={tab + key} className="fi-group">
        <summary>
          <strong>{first.title.replace(/^\[自动上报\]\s*/, '')}</strong>{list.length > 1 && ' × ' + list.length}
          <span className="fi-meta">{[categories[classify(first)], first.platform, first.version, date(first.at), list.some(i => i.recurrenceOf) && '修复后复发'].filter(Boolean).join(' · ')}</span>
        </summary>
        {list.map(i => {
          const v = verdicts.get(i.id)
          const proof = drafts[i.id] ?? { change: i.proposal || '', verify: '' }
          const ready = !busy && !!proof.change.trim() && !!proof.verify.trim()
          return <article key={i.id}>
            <p className="fi-meta">{[i.ticketId, date(i.at), i.source === 'public' && '公开入口', i.deviceKey && '设备 ' + i.deviceKey.slice(0, 8), i.build, i.contact, i.recurrenceOf && '复发自 ' + i.recurrenceOf.slice(0, 8)].filter(Boolean).join(' · ')}</p>
            {i.advice && <p>{i.advice}</p>}
            {i.automated && v && !v.matchable && <p>{v.reasons.join('、')}</p>}
            {i.detail && <details><summary>报告原文</summary><p className="fi-text">{i.detail}</p></details>}
            {classify(i) !== 'local' && v?.reply && <details><summary>研判回信</summary><p className="fi-text">{v.reply}</p>
              <button type="button" onClick={async () => {
                try { await navigator.clipboard.writeText(v.reply); setMsg('已复制回信') }
                catch { setMsg('请选中回信手动复制') }
              }}>复制回信</button></details>}
            {i.replies?.map(r => <p key={r.id} className="fi-text">{date(r.at)} · {r.relayed ? '已送达' : '仅本地'}　{r.text}</p>)}
            {i.status === 'done' && (i.verification ? <div className="fi-text">修复内容　{i.verification.change}<br />验证结果　{i.verification.verify}</div> : <p>已归档 · 未留验证记录</p>)}
            {i.status === 'wontfix' && <p>已归档 · 不修</p>}
            {i.status === 'open' && data.health && <fieldset disabled={busy || !!error}>
              <label>修复方案<textarea rows={2} maxLength={1000} value={proof.change} onChange={e => setDrafts({ ...drafts, [i.id]: { ...proof, change: e.target.value } })} /></label>
              <label>实际验证结果<textarea rows={2} maxLength={2000} value={proof.verify} onChange={e => setDrafts({ ...drafts, [i.id]: { ...proof, verify: e.target.value } })} /></label>
              <div className="fi-row">
                <button type="button" disabled={!proof.change.trim()} onClick={() => act(i, 'save', proof)}>{i.proposal ? '保存方案' : '提交待验证'}</button>
                <button type="button" disabled={!ready} onClick={() => act(i, 'close', proof)}>验证通过并归档</button>
                {i.replyTo && <button type="button" disabled={!ready} onClick={() => act(i, 'reply', proof)}>结案并回信</button>}
                <button type="button" onClick={() => act(i, 'ignore', proof)}>不修</button>
              </div>
            </fieldset>}
          </article>
        })}
      </details>
    })}
  </div>
}
