import { useEffect, useState } from 'react'
import useSWR, { mutate as globalMutate } from 'swr'
import { Bug, Lightbulb, Send, Inbox } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { api, getApiBase } from '../../api'
import SectionHeader from '../SectionHeader'

import FeedbackCard from '../../soul/FeedbackCard'

// 远程连接时发到所连服务器的公开收集端点；2026-11-18 起源码与构建产物里不写任何私人域名
const feedbackUrl = () => `${getApiBase().replace(/\/+$/, '')}/api/public/feedback`
const DEV_ISSUES_URL = 'https://github.com/xueshao1716/yuanshu/issues'
const DRAFT_KEY = 'yuanshu.feedback.draft'

function isLocalWorkbench(): boolean {
  const base = getApiBase()
  if (!base) return true
  try { return ['127.0.0.1', 'localhost', '::1'].includes(new URL(base).hostname) } catch { return false }
}

export default function FeedbackPanel() {
  const local = isLocalWorkbench()
  const [type, setType] = useState<'bug' | 'idea'>('bug')
  const [title, setTitle] = useState('')
  const [detail, setDetail] = useState('')
  const [contact, setContact] = useState('')
  const [withDiag, setWithDiag] = useState(true)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [showInbox, setShowInbox] = useState(false)
  const [draft, setDraft] = useState<string | null>(() => { try { return localStorage.getItem(DRAFT_KEY) } catch { return null } })

  // 上次提交失败暂存的草稿：面板打开时提示一键重试
  useEffect(() => {
    if (!draft) return
    try { const d = JSON.parse(draft); if (d?.title) setMsg('有一条未送出的反馈，点击下方“重试发送”再试一次') } catch { }
  }, [draft])

  // 2026-10-26：每份反馈带工单号 / 安装号——回信时双方能对上号
  // （公网端点不一定给回信地址，但这套号是我们自己造的，写进正文里也能人工对）
  function ticketFor() {
    let installId = ''
    try {
      const k = 'ys-install-id'
      installId = localStorage.getItem(k) || ''
      if (!installId) { installId = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()); localStorage.setItem(k, installId) }
    } catch { /* 隐私模式拿不到 localStorage 就不带 */ }
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const ticketId = 'T-' + day + '-' + Math.random().toString(36).slice(2, 6).toUpperCase()
    return { installId, ticketId }
  }

  async function submit(retryBody?: string) {
    const base = retryBody ? JSON.parse(retryBody) : { type, title, detail, contact, withDiagnostics: local && withDiag }
    const t = ticketFor()
    const payload = JSON.stringify({ ...base, installId: base.installId || t.installId, ticketId: base.ticketId || t.ticketId })
    if (!retryBody && !title.trim()) { setMsg('标题不能为空'); return }
    setBusy(true); setMsg('')
    try {
      let ack: { ok?: boolean; id?: string } | null
      if (local) {
        // 本机就是工作台服务器：直接落自己的收件箱
        ack = await api('/api/feedback', { method: 'POST', body: payload })
      } else {
        // 发所连服务器的公开收集端点（text/plain 避免预检依赖；免令牌，服务端 IP 限频）
        const res = await fetch(feedbackUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: payload })
        if (!res.ok) {
          const j = await res.json().catch(() => ({}))
          throw new Error(j?.error || `HTTP ${res.status}`)
        }
        ack = await res.json().catch(() => null)
      }
      if (ack?.ok !== true || typeof ack.id !== 'string' || !ack.id.trim()) throw new Error('未收到工单回执')
      try { localStorage.removeItem(DRAFT_KEY); setDraft(null) } catch { }
      setMsg('工作台已收件 · ' + JSON.parse(payload).ticketId)
      if (!retryBody) { setTitle(''); setDetail(''); setContact('') }
    } catch (e: any) {
      try { localStorage.setItem(DRAFT_KEY, payload); setDraft(payload) } catch { }
      setMsg(`反馈通道暂不可达（${e?.message || '网络错误'}），内容已保留在本机——可点“重试发送”，或复制去 GitHub Issues`)
    }
    finally { setBusy(false); void globalMutate('soul-feedback'); void globalMutate('soul-feedback-triage') }
  }

  const { data: telemetryOn, mutate: mutateTele } = useSWR<boolean>(local ? 'telemetry' : null, () => api('/api/telemetry'))
  const [saving, setSaving] = useState(false)
  const [settingError, setSettingError] = useState('')
  async function toggleTelemetry() {
    if (saving || telemetryOn === undefined) return
    setSaving(true)
    setSettingError('')
    try {
      await api('/api/telemetry', { method: 'POST', body: JSON.stringify({ enabled: !telemetryOn }) })
      await mutateTele(!telemetryOn)
      void globalMutate('soul-feedback')
    } catch { setSettingError('设置保存失败，请重试') }
    finally { setSaving(false) }
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        icon={Bug as LucideIcon}
        title="反馈与建议"
        description="反馈会送到当前连接的工作台。"
      />

      <div className="flex gap-2">
        <button onClick={() => setType('bug')}
          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${type === 'bug' ? 'border-blue-500 text-blue-500 bg-blue-500/5' : 'border-neutral-200 dark:border-neutral-700 text-pi-dim2 hover:bg-neutral-50 dark:hover:bg-neutral-800'}`}>
          <Bug size={13} /> 问题报告
        </button>
        <button onClick={() => setType('idea')}
          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${type === 'idea' ? 'border-blue-500 text-blue-500 bg-blue-500/5' : 'border-neutral-200 dark:border-neutral-700 text-pi-dim2 hover:bg-neutral-50 dark:hover:bg-neutral-800'}`}>
          <Lightbulb size={13} /> 改进意见
        </button>
      </div>

      <div className="space-y-3">
        <input value={title} onChange={e => setTitle(e.target.value)} maxLength={120}
          placeholder={type === 'bug' ? '一句话说清问题（必填）' : '一句话说清建议（必填）'}
          className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
        <textarea value={detail} onChange={e => setDetail(e.target.value)} rows={4} maxLength={8000}
          placeholder={type === 'bug' ? '怎么触发的？预期是什么、实际看到了什么？（越具体越好修）' : '希望怎么做、解决什么问题？'}
          className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
        <div className="flex items-center flex-wrap gap-3">
          <input value={contact} onChange={e => setContact(e.target.value)} maxLength={200}
            placeholder="联系方式（可选）"
            className="flex-1 text-xs px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          {local && <label className="flex items-center gap-1.5 text-xs text-neutral-500 cursor-pointer select-none">
            <input type="checkbox" checked={withDiag} onChange={e => setWithDiag(e.target.checked)} className="accent-blue-600" />
            附带诊断信息（版本/系统/错误日志尾，不含令牌密钥）
          </label>}
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button onClick={() => submit()} disabled={busy || !title.trim()}
            className="flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 transition-colors">
            <Send size={13} /> {busy ? '提交中…' : '提交反馈'}
          </button>
          {draft && (
            <button onClick={() => { if (draft) { setBusy(true); submit(draft).finally(() => setBusy(false)) } }} disabled={busy}
              className="text-sm px-3 py-2 rounded-lg border border-amber-500/40 text-amber-600 hover:bg-amber-500/5 transition-colors">
              重试发送未送出的反馈
            </button>
          )}
          {msg && <span className="text-xs text-neutral-500 flex-1 min-w-0">{msg}
            {msg.includes('GitHub Issues') && <a href={DEV_ISSUES_URL} target="_blank" rel="noopener noreferrer" className="ml-1 text-blue-500 underline">去 Issues</a>}
          </span>}
        </div>
      </div>

      {local && (
        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <button onClick={() => setShowInbox(v => !v)}
            className="flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors">
            <Inbox size={13} /> {showInbox ? '收起质量中心' : '产品质量中心'}
          </button>
          {showInbox && (
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs text-neutral-500 cursor-pointer select-none" title="向已配置的接收端上报崩溃和重启">
                  <input type="checkbox" disabled={saving || telemetryOn === undefined} checked={telemetryOn === true} onChange={toggleTelemetry} className="accent-blue-600" />
                  自动记录异常并向已配置的接收端上报
                </label>
              </div>
              {settingError && <p role="alert">{settingError}</p>}
              <FeedbackCard />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
