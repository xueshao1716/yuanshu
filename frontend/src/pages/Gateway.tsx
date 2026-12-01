import useSWR from 'swr'
import { useState } from 'react'
import { api } from '../api'
import AutoPatchCard from '../soul/AutoPatchCard'
import PageHeader from '../components/PageHeader'
import SectionHeader from '../components/SectionHeader'

/**
 * 事务台（2026-10-28 改版）
 *
 * 用户反馈：「接口台这个界面有点工程化，不够工作化，不好上手」
 * 改法：
 *   · 第一屏先给结论（进来几件 / 发出几条 / 在办几件 / 几条弯路）
 *   · 五个区块全换工作语言：外面进来的事 / 我发出去的 / 正在办的事 / 同事留言 / 走过的弯路
 *   · 技术细节（接口路径、分支、scope）收进「怎么让它自动进来？」这种折叠里
 */
type InEvent = { id: string; at: number; source: string; kind: string; text: string; severity: string; matched: string[] }
type Delivery = { at: number; channel: string; kind: string; ok: boolean; detail: string; text: string; fallbacks: number }
type Watch = { id: string; title: string; status: string }
type Loop = { key: string; title: string; status: string; attempts: number }
type Claim = { id: string; task: string; agent: string; scope: string[]; state: string; createdAt: number; expiresAt: number }
type Msg = { id: string; at: number; from: string; to: string; kind: string; text: string }
type Failure = { id: string; at: number; agent: string; area: string; attempt: string; why: string; source: string; files: string[] }
type Job = { id: string; kind: string; title: string; status: string; queuedAt?: number; startedAt?: number; finishedAt?: number; durationMs?: number; resultPreview?: string; error?: string }
type Feedback = { id: string; at: number; type: string; title: string; detail: string; status: string; contact?: string }
type Evo = { id: string; kind?: string; analysis?: string; traces?: number; target?: { type?: string; name?: string }; createdAt?: number }

const time = (ms: number) => (ms ? new Date(ms).toLocaleString('zh-CN', { hour12: false, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—')

const SOURCE_LABEL: Record<string, string> = {
  email: '邮件', imap: '邮箱', gmail: 'Gmail', outlook: 'Outlook',
  dingtalk: '钉钉', manual: '手动', wechat: '微信', monitor: '监控', news: '资讯',
}
const CHANNEL_LABEL: Record<string, string> = { wechat: '微信', email: '邮件', webhook: 'Webhook', pushplus: '服务号推送' }

const fmtDuration = (ms?: number) => {
  const n = Number(ms) || 0
  if (n <= 0) return ""
  const s2 = Math.round(n / 1000)
  if (s2 < 60) return s2 + " 秒"
  const m = Math.floor(s2 / 60)
  return m + " 分" + (s2 % 60 ? " " + (s2 % 60) + " 秒" : "")
}
const pill = (primary = false): React.CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 32, padding: '0 13px',
  borderRadius: 999, fontSize: 12.5, cursor: 'pointer',
  border: `1px solid ${primary ? 'var(--pi-accent, #2f6bff)' : 'var(--pi-border-soft, #bfc4cb)'}`,
  background: primary ? 'var(--pi-accent-soft, rgba(47,107,255,0.12))' : 'var(--pi-bg3, #eef0f3)',
  color: primary ? 'var(--pi-accent, #2f6bff)' : 'var(--pi-text, #222)', fontWeight: primary ? 600 : 400,
})
const input: React.CSSProperties = {
  minHeight: 32, padding: '0 10px', fontSize: 12.5, borderRadius: 8,
  border: '1px solid var(--pi-border-soft, #bfc4cb)', background: 'var(--pi-surface)', color: 'var(--pi-text, #222)',
}
const chip: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'baseline', gap: 6, padding: '6px 12px', borderRadius: 10,
  border: '1px solid var(--pi-border-soft, #bfc4cb)', background: 'var(--pi-surface)', color: 'var(--pi-text)', fontSize: 12.5,
}

/** 收件箱归类：真实反馈 / 系统告警 / 自动上捞。 */
function feedbackGroup(f: { title?: string; type?: string }): 'human' | 'alert' | 'harvest' {
  const t = String(f?.title || "");
  if (/自动上报|自动上捞/.test(t)) return "harvest";   // 真实前缀是「[自动上报]」；两种写法都认
  if (/watchdog|crash|restart|重启|崩溃|内存|磁盘|泄漏|leak|OOM|error rate|失败率/i.test(t)) return "alert";
  return "human";
}

const GROUP_LABEL: Record<string, string> = { human: '人工反馈', alert: '系统告警', harvest: '自动上报' };
export default function Gateway() {
  const inb = useSWR('gateway-in', () => api<{ ok: boolean; items: InEvent[] }>('/api/inbound/events?limit=20'), { refreshInterval: 15000 })
  const out = useSWR('gateway-out', () => api<{ ok: boolean; items: Delivery[] }>('/api/outbound/deliveries?limit=20'), { refreshInterval: 15000 })
  const pro = useSWR('gateway-pro', () => api<{ ok: boolean; watches: Watch[]; loops: Loop[] }>('/api/proactive'), { refreshInterval: 30000 })
  const clm = useSWR('gateway-claim', () => api<{ ok: boolean; items: Claim[] }>('/api/claim'), { refreshInterval: 15000 })
  const fail = useSWR('gateway-fail', () => api<{ ok: boolean; items: Failure[] }>('/api/failure'), { refreshInterval: 30000 })
  const jobs = useSWR('gateway-jobs', () => api<{ running?: number; queued?: number; concurrency?: number; jobs?: Job[] }>('/api/jobs'), { refreshInterval: 5000 })
  const fps = useSWR('gateway-fingerprints', () => api<{ models?: { provider: string; requested: string; served: string; changes?: number }[]; history?: { requested: string; from: string; to: string; at: number }[]; line?: string }>('/api/model/fingerprints'), { refreshInterval: 60000 })
  const evo = useSWR('gateway-evo', () => api<{ proposals: Evo[] }>('/api/evolution/proposals'), { refreshInterval: 30000 })
  const fb = useSWR('gateway-feedback', () => api<{ items: Feedback[] }>('/api/feedback'), { refreshInterval: 30000 })
  const ro = useSWR('guard-readonly', () => api<{ ok: boolean; on: boolean; source?: string }>('/api/guard/readonly'), { refreshInterval: 30000 })
  const mbox = useSWR('gateway-msg', () => api<{ ok: boolean; inbox: Msg[]; recent: Msg[] }>('/api/agent/msg?for=小语&unread=0&limit=12'), { refreshInterval: 15000 })

  const [text, setText] = useState('')
  const [sev, setSev] = useState('normal')
  const [msg, setMsg] = useState('')
  const [claimTaskText, setClaimTaskText] = useState('')
  const [claimScope, setClaimScope] = useState('')
  const [claimMsg, setClaimMsg] = useState('')
  const [msgText, setMsgText] = useState('')
  const [msgTo, setMsgTo] = useState('')
  const [msgHint, setMsgHint] = useState('')
  const [roHint, setRoHint] = useState('')
  // 收件箱分组：默认只展开人工反馈（自动上捞会把真东西淹了）
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({ human: true })

  const readonlyOn = ro.data?.on === true
  const jobList = (jobs.data?.jobs || [])
  const runningJobs = jobList.filter((j) => j.status === "running" || j.status === "queued")
  const recentJobs = jobList.filter((j) => j.status !== "running" && j.status !== "queued").slice(0, 3)
  const feedback = fb.data?.items || []
  const openFeedback = feedback.filter((f) => f.status === "open")
  const groupedFeedback = (() => {
    const g: Record<string, Feedback[]> = { human: [], alert: [], harvest: [] }
    for (const f of openFeedback) g[feedbackGroup(f)].push(f)
    return g
  })()
  const rollbackPolicyTo = async (id: string) => {
    setPolicyMsg('')
    const out: any = await api('/api/policy/rollback', { method: 'POST', body: { id } }).catch((e: any) => ({ ok: false, error: e?.message }))
    setPolicyMsg(out?.ok ? '已回滚到上一版，立即生效' : `回滚失败：${out?.error || '未知'}`)
    if (out?.ok) { void policy.mutate(); void policyHistory.mutate() }
  }
  const savePolicy = async () => {
    setPolicyMsg('')
    try {
      const rules = JSON.parse(policyDraft || '[]')
      const out: any = await api('/api/policy', { method: 'POST', body: { rules } })
      setPolicyMsg(out?.ok ? '策略已保存，立即生效' : `保存失败：${out?.error || '未知'}`)
      if (out?.ok) { setEditingPolicy(false); void policy.mutate() }
    } catch (e: any) { setPolicyMsg(`JSON 解析失败：${e?.message || ''}`) }
  }
  const runBenchNow = async () => {
    await api('/api/bench/run', { method: 'POST', body: { tag: 'panel' } }).catch(() => null)
    void jobs.mutate()
  }
  const cancelJob = async (id: string) => {
    await api('/api/jobs/cancel', { method: 'POST', body: { id } }).catch(() => null)
    void jobs.mutate()
  }
  const policy = useSWR('policy', () => api<{ rules: any[]; source: string; path: string; error?: string }>('/api/policy'), { refreshInterval: 60000 })
  const policyHistory = useSWR('policy-history', () => api<{ history: any[] }>('/api/policy/history'), { refreshInterval: 60000 })
  const [policyDraft, setPolicyDraft] = useState('')
  const [editingPolicy, setEditingPolicy] = useState(false)
  const [policyMsg, setPolicyMsg] = useState('')
  const pending = useSWR('router-pending', () => api<{ items: any[] }>('/api/router/pending?state=pending'), { refreshInterval: 20000 })
  const confirmAsk = async (id: string, approve: boolean) => {
    const out: any = await api('/api/router/confirm', { method: 'POST', body: { id, approve } }).catch((e: any) => ({ ok: false, error: e?.message }))
    setRouteMsg(out?.ok ? (approve ? '已批准，正在派活' : '已拒绝') : `失败：${out?.error || '未知'}`)
    if (out?.ok) { void pending.mutate(); void router.mutate() }
  }
  const router = useSWR('router-decisions', () => api<{ items: any[] }>('/api/router/decisions?limit=8'), { refreshInterval: 20000 })
  const [routeText, setRouteText] = useState('')
  const [routeMsg, setRouteMsg] = useState('')
  const judgeNow = async () => {
    setRouteMsg('判断中…')
    const out: any = await api('/api/router/judge', { method: 'POST', body: { source: 'manual', text: routeText } }).catch((e: any) => ({ ok: false, error: e?.message }))
    setRouteMsg(out?.ok ? `判定：${out.action}（${out.reason || ''}）` : `失败：${out?.error || '未知'}`)
    if (out?.ok) { setRouteText(''); void router.mutate() }
  }
  const brain = useSWR('brain-regions', () => api<{ regions: any[]; weights: any; effects: any }>('/api/brain/regions'), { refreshInterval: 30000 })
  const [brainMsg, setBrainMsg] = useState('')
  const setBrain = async (id: string, value: number) => {
    setBrainMsg('')
    const out: any = await api('/api/brain/regions', { method: 'POST', body: { patch: { [id]: value } } }).catch((e: any) => ({ ok: false, error: e?.message }))
    if (out?.ok) { void brain.mutate(); setBrainMsg('已生效') } else setBrainMsg(out?.error || '保存失败')
  }
  const delivery = useSWR('delivery-ledger', () => api<{ items: any[] }>('/api/delivery/ledger'), { refreshInterval: 30000 })
  const audit = useSWR('audit-tail', () => api<{ rows: any[] }>('/api/audit/tail?limit=30'), { refreshInterval: 15000 })
  const bench = useSWR('bench-latest', () => api<{ cases: { id: string; title: string }[]; latest: any; previous: any }>('/api/bench/latest'), { refreshInterval: 60000 })
  // 只显示"before/denied"的行：after 行是结果，成对看太吵
  const auditRows = (audit.data?.rows || []).filter((r) => r.phase === "before" || r.phase === "denied").slice(-8).reverse()
  const benchCases = bench.data?.cases || []
  const benchLatest = bench.data?.latest || null
  const benchPrev = bench.data?.previous || null
  const fpModels = fps.data?.models || []
  const fpLine = String(fps.data?.line || "")
  const fpChanged = (fps.data?.history || []).length > 0
  const evoList = evo.data?.proposals || []
  const [skillGoal, setSkillGoal] = useState('')
  const [skillName, setSkillName] = useState('')
  const [skillMsg, setSkillMsg] = useState('')
  const authorSkill = async () => {
    setSkillMsg('建会话中…')
    try {
      const r: any = await api('/api/learning/skill/author', { method: 'POST', body: { goal: skillGoal, name: skillName } })
      if (!r?.ok) { setSkillMsg(`失败：${r?.error || '未知'}`); return }
      if (r?.name) setSkillName(r.name)
      // 建完会话直接派单，让她当场开写
      try {
        const run: any = await api('/api/runs', { method: 'POST', body: { sessionId: r.sessionId, message: r.prompt, clientRequestId: 'skill-' + Date.now(), backgroundRecovery: false } })
        setSkillMsg(run?.runId ? `已派给她写：${r.targetFile}，写完点「收下」` : `会话已建，但派单没成功（${run?.error || '未知'}）`)
      } catch (e: any) {
        setSkillMsg(`会话已建，但派单失败：${e?.message || '接口报错'}`)
      }
    } catch (e: any) { setSkillMsg(`失败：${e?.message || '接口报错'}`) }
  }
  const adoptSkill = async () => {
    setSkillMsg('校验中…')
    try {
      const r: any = await api('/api/learning/skill/adopt', { method: 'POST', body: { name: skillName } })
      setSkillMsg(r?.ok ? `已收下 ${r.name}（${r.bytes} 字节）` : `没收下：${(r?.errors || [r?.error]).filter(Boolean).join('；') || '未知'}`)
    } catch (e: any) { setSkillMsg(`没收下：${e?.message || '接口报错'}`) }
  }
  // 2026-12-01：技能候选——做成过的多步任务，点「起草」才花 token，点「安装」才落盘
  const skillCands = useSWR('skill-candidates', () => api<{ items: any[] }>('/api/learning/skill/candidates'), { refreshInterval: 60000 })
  const [candMsg, setCandMsg] = useState('')
  // 2026-12-01：技能锁——锁住后她不能改这个技能（写文件/编辑/终端/安装都拦）
  const skillLocks = useSWR('skill-locks', () => api<{ items: any[] }>('/api/learning/skill/locks'))
  const [lockMsg, setLockMsg] = useState('')
  const toggleLock = async (s: any) => {
    setLockMsg('处理中…')
    try {
      const r: any = await api('/api/learning/skill/lock', { method: 'POST', body: { name: s.name, root: s.root, locked: !s.locked } })
      setLockMsg(r?.ok ? `${r.name} 已${r.locked ? '锁定' : '解锁'}` : `没成功：${r?.error || '未知'}`)
    } catch (e: any) { setLockMsg(`没成功：${e?.message || '接口报错'}`) }
    void skillLocks.mutate()
  }
  // 2026-12-01：技能整理员——久没用的技能建议归档（零 token），点了才挪，随时能恢复
  const curator = useSWR('skill-curator', () => api<{ staleDays: number; stale: any[]; archived: any[] }>('/api/learning/skill/curator'))
  const [curMsg, setCurMsg] = useState('')
  const curAct = async (action: 'archive' | 'restore', body: any, label: string) => {
    setCurMsg('处理中…')
    try {
      const r: any = await api(`/api/learning/skill/curator/${action}`, { method: 'POST', body })
      setCurMsg(r?.ok ? `${label} ${r.name}` : `没成功：${r?.error || '未知'}`)
    } catch (e: any) { setCurMsg(`没成功：${e?.message || '接口报错'}`) }
    void curator.mutate(); void skillLocks.mutate()
  }
  const [candOpen, setCandOpen] = useState('')
  const candAct = async (action: 'draft' | 'approve' | 'dismiss', id: string) => {
    setCandMsg(action === 'draft' ? '起草中（调辅助模型）…' : '处理中…')
    try {
      const r: any = await api(`/api/learning/skill/candidates/${action}`, { method: 'POST', body: { id } })
      if (!r?.ok) setCandMsg(`没成功：${(r?.errors || [r?.error]).filter(Boolean).join('；') || '未知'}`)
      else if (action === 'draft') { setCandOpen(id); setCandMsg(r.valid ? `草稿好了：${r.name}，看一眼再点「安装」` : `草稿没过校验：${(r.errors || []).join('；')}，可以再起草一次`) }
      else setCandMsg(action === 'approve' ? `已安装 ${r.name}` : '已忽略')
    } catch (e: any) { setCandMsg(`没成功：${e?.message || '接口报错'}`) }
    void skillCands.mutate()
  }
  const inbox = useSWR('inbox-pending', () => api<{ total: number; groups: any[] }>('/api/inbox/pending'), { refreshInterval: 30000 })
  const [evoMsg, setEvoMsg] = useState('')
  const evoAct = async (action: 'apply' | 'dismiss', id: string) => {
    setEvoMsg('处理中…')
    try {
      const r: any = await api(`/api/evolution/${action}`, { method: 'POST', body: { id } })
      setEvoMsg(r?.error ? `没成功：${r.error}` : (action === 'apply' ? '已用上这个改动' : '已忽略这条建议'))
    } catch (e: any) {
      setEvoMsg(`没成功：${e?.message || '接口报错'}`)
    }
    void evo.mutate()
  }
  const markFeedback = async (id: string, status: 'done' | 'wontfix') => {
    await api(`/api/feedback/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } }).catch(() => null)
    void fb.mutate()
  }
  const events = inb.data?.items || []
  const deliveries = out.data?.items || []
  const claims = clm.data?.items || []
  const messages = mbox.data?.recent || []
  const failures = fail.data?.items || []
  const watches = (pro.data?.watches || []).filter((w) => w.status === 'watching')
  const loops = (pro.data?.loops || []).filter((l) => l.status !== 'done')
  const failedDeliveries = deliveries.filter((d) => !d.ok).length

  const toggleReadOnly = async () => {
    const next = !(ro.data?.on === true)
    try {
      const r = await api<{ ok: boolean; on?: boolean; note?: string; error?: string }>('/api/guard/readonly', { method: 'POST', body: { on: next } })
      if (!r.ok) { setRoHint(r.error || '切换失败'); return }
      setRoHint(r.note || '已切换')
      void ro.mutate()
    } catch (e: any) { setRoHint(String(e?.message || e).slice(0, 120)) }
  }

  const post = async () => {
    const t = text.trim()
    if (!t) return
    try {
      const r = await api<{ ok: boolean; matched?: { title: string }[]; reported?: boolean; error?: string }>('/api/inbound/event', {
        method: 'POST', body: { source: 'manual', text: t, severity: sev, kind: sev === 'high' ? 'alert' : 'info' },
      })
      if (!r.ok) { setMsg(r.error || '没投进去'); return }
      setMsg(`已收下${r.matched?.length ? `，命中你在盯的「${r.matched.map((m) => m.title).join('、')}」` : ''}${r.reported ? '，已进汇报' : ''}`)
      setText('')
      void inb.mutate()
    } catch (e: any) { setMsg(String(e?.message || e).slice(0, 120)) }
  }

  const doClaim = async () => {
    const t = claimTaskText.trim()
    if (!t) return
    try {
      const scope = claimScope.split(/[,，\s]+/).filter(Boolean)
      const r = await api<{ ok: boolean; error?: string }>('/api/claim', { method: 'POST', body: { task: t, agent: '小语', scope } })
      if (!r.ok) { setClaimMsg(r.error || '认领失败'); return }
      setClaimMsg('已认领')
      setClaimTaskText(''); setClaimScope('')
      void clm.mutate()
    } catch (e: any) { setClaimMsg(String(e?.message || e).slice(0, 120)) }
  }

  const doRelease = async (id: string, done: boolean) => {
    await api('/api/claim/release', { method: 'POST', body: { id, done } }).catch(() => null)
    void clm.mutate()
  }

  const sendMsg = async () => {
    const t = msgText.trim()
    if (!t) return
    try {
      const r = await api<{ ok: boolean; error?: string }>('/api/agent/msg', { method: 'POST', body: { from: '小语', to: msgTo.trim(), text: t } })
      if (!r.ok) { setMsgHint(r.error || '没发出去'); return }
      setMsgHint(msgTo.trim() ? `已发给 ${msgTo.trim()}` : '已广播')
      setMsgText('')
      void mbox.mutate()
    } catch (e: any) { setMsgHint(String(e?.message || e).slice(0, 120)) }
  }

  return (
    <div data-gw className="mx-auto w-full max-w-[1040px] px-4 py-8 space-y-4">
      <PageHeader title="事务台" description="外面进来的事、我发出去的话、正在办和办砸过的——都在这一页。平时只需要看最上面那排数字。" />

      <div className="flex flex-wrap gap-2">
        <span style={chip}><strong>{events.length}</strong> 件进来</span>
        <span style={chip}>
          <strong>{deliveries.length}</strong> 条发出
          {failedDeliveries ? <span style={{ color: 'var(--pi-danger, #dc2626)' }}>（{failedDeliveries} 条没送到）</span> : null}
        </span>
        <span style={chip}><strong>{claims.length}</strong> 件在办</span>
        <span style={chip}><strong>{watches.length}</strong> 件在盯</span>
        <span style={chip}><strong>{failures.length}</strong> 条弯路</span>
      </div>

      {/* 待你处理：散在各处的待办合成一处 */}
      <section className="panel p-4 space-y-3">
        <SectionHeader title="待你处理" actions={<span className="text-xs text-pi-dim2">{inbox.data ? `${inbox.data.total} 件` : "读取中…"}</span>} />
        {inbox.data && inbox.data.total === 0 && (
          <p className="flex items-center gap-2 text-[12px] leading-6 text-pi-dim2"><span className="inline-block h-1.5 w-1.5 rounded-full bg-pi-ok/70" />没有要你拍板的事，散着就行。</p>
        )}
        {(inbox.data?.groups || []).filter((g) => g.count > 0).map((g) => (
          <div key={g.id} className="space-y-1">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-pi-text">{g.label}（{g.count}）</span>
              <a href={g.where} className="text-pi-accent underline underline-offset-2">去处理</a>
            </div>
            {g.items.slice(0, 3).map((it) => (
              <div key={it.id} className="text-[11px] text-pi-dim2 truncate">· {it.title}</div>
            ))}
          </div>
        ))}
      </section>
      {/* 只读模式：最常用的一个开关，放第一屏 */}
      <section className="panel">
        <SectionHeader
          title="只读模式"
          description={readonlyOn ? '她现在只能读文件、跑只读命令。改文件、删东西、装包都会被拦下。' : '她可以改文件、跑命令。担心她乱动的时候就打开这个开关。'}
          actions={<><span
                style={{
                  fontSize: 11.5, padding: '2px 8px', borderRadius: 999,
                  border: '1px solid var(--pi-border-soft, #bfc4cb)',
                  background: readonlyOn ? 'var(--pi-warn-soft, rgba(217,119,6,0.12))' : 'var(--pi-bg3, #eef0f3)',
                  color: readonlyOn ? 'var(--pi-warn, #d97706)' : 'var(--pi-dim2)',
                  fontWeight: readonlyOn ? 600 : 400,
                }}
              >
                {readonlyOn ? '已开启 · 只能看' : '已关闭 · 可以改'}
              </span><button type="button" style={pill(readonlyOn)} onClick={toggleReadOnly}>
            {readonlyOn ? '恢复可写' : '开启只读'}
          </button></>}
        />
        {roHint ? <p className="mt-2 text-xs text-pi-dim2">{roHint}</p> : null}
        <details className="mt-2 text-xs text-pi-dim2">
          <summary style={{ cursor: 'pointer' }}>开启后具体会拦下什么？</summary>
          <ul className="mt-1.5 space-y-1 leading-relaxed">
            <li>· 写文件：echo 重定向、rm、mv、mkdir、chmod</li>
            <li>· 改代码：git commit / push / reset / clean、sed -i</li>
            <li>· 装东西：npm install、pip install、node -e</li>
            <li>· 受保护文件：SOUL、IDENTITY、宪法.json、.token、记忆/ 下的文件</li>
            <li>· 危险命令：rm -rf、find -delete、truncate -s 0、Remove-Item -Recurse</li>
          </ul>
          <p className="mt-1.5">放行的：ls、cat、grep、git status、git diff、wc、node 跑一个脚本文件 这类只读命令。</p>
        </details>
      </section>
      {/* 小语改了自己：改动先放这儿，点头才生效 */}
      <section className="panel p-4 space-y-3">
        <AutoPatchCard />
      </section>
      <section className="panel space-y-3">
        <SectionHeader title="外面进来的事" description="邮件已经在自动进来了。别的系统（钉钉、监控、价格变动）只要往 /api/inbound/event 推一条 JSON：{ source, text, severity }。" />

        <div className="flex flex-wrap gap-2">
          <input
            style={{ ...input, flex: 1, minWidth: 240 }}
            value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void post() }}
            placeholder="试着投一条进来，比如「老师通知：明天交回执」"
          />
          <select style={input} value={sev} onChange={(e) => setSev(e.target.value)}>
            <option value="normal">普通</option>
            <option value="high">重要</option>
            <option value="low">不重要</option>
          </select>
          <button type="button" style={pill(true)} onClick={post}>收下</button>
        </div>
        {msg ? <p className="text-xs text-pi-dim2">{msg}</p> : null}

        {events.length ? (
          <ul className="space-y-2.5">
            {events.map((e) => (
              <li key={e.id} className="text-[12.5px] leading-relaxed">
                <span className="text-pi-dim2">
                  {time(e.at)} · {SOURCE_LABEL[e.source] || e.source}
                  {e.severity === 'high' ? <span className="ml-2 text-pi-danger">重要</span> : null}
                </span>
                <div className="text-pi-text">{e.text}</div>
                {e.matched?.length ? <div className="text-pi-dim2">和你盯的「{e.matched.join('、')}」有关</div> : null}
              </li>
            ))}
          </ul>
        ) : <p className="text-xs text-pi-dim2">还没有事情进来。</p>}
      </section>
      <section className="panel space-y-3">
        <SectionHeader title="我发出去的" description="小语的通报会走这里。" />
        {deliveries.length ? (
          <ul className="space-y-2">
            {deliveries.map((d, i) => (
              <li key={`${d.at}-${i}`} className="text-[12.5px] leading-relaxed">
                <span className={d.ok ? 'text-pi-dim2' : 'text-pi-danger'}>
                  {time(d.at)} · {CHANNEL_LABEL[d.channel] || d.channel} · {d.ok ? '送到了' : '没送到'}
                  {d.fallbacks ? `（换了 ${d.fallbacks} 个渠道才成功）` : ''}
                </span>
                <div className="text-pi-text">{d.text || d.detail}</div>
                {!d.ok ? <div className="text-pi-dim2">{d.detail}</div> : null}
              </li>
            ))}
          </ul>
        ) : <p className="text-xs text-pi-dim2">还没发过东西。</p>}
      </section>
      <section className="panel space-y-3">
        <SectionHeader title="正在办的事" description="同一件事不会被两个人同时办。" />
        <div className="flex flex-wrap gap-2">
          <input style={{ ...input, flex: 1, minWidth: 200 }} value={claimTaskText} onChange={(e) => setClaimTaskText(e.target.value)} placeholder="要办的事，比如「修微信发图」" />
          <input style={{ ...input, flex: 1, minWidth: 200 }} value={claimScope} onChange={(e) => setClaimScope(e.target.value)} placeholder="会动到哪些文件（可选）" />
          <button type="button" style={pill()} onClick={doClaim}>接下来办</button>
        </div>
        {claimMsg ? <p className="text-xs text-pi-dim2">{claimMsg}</p> : null}

        {claims.length ? (
          <ul className="space-y-2.5">
            {claims.map((c) => (
              <li key={c.id} className="text-[12.5px] leading-relaxed">
                <span className="text-pi-dim2">{c.agent} · {time(c.createdAt)} 开始</span>
                <div className="text-pi-text">{c.task}</div>
                {c.scope?.length ? <div className="text-pi-dim2">会动：{c.scope.join('、')}</div> : null}
                <div className="flex gap-2 mt-1.5">
                  <button type="button" style={{ ...pill(), minHeight: 26, fontSize: 12 }} onClick={() => void doRelease(c.id, true)}>办完了</button>
                  <button type="button" style={{ ...pill(), minHeight: 26, fontSize: 12 }} onClick={() => void doRelease(c.id, false)}>不办了</button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="text-xs text-pi-dim2">现在手上没有在办的事。</p>}

        {watches.length || loops.length ? (
          <div className="pt-2 border-t border-pi-border-soft">
            <p className="text-xs text-pi-dim2">
              在盯 {watches.length} 件{watches.length ? `：${watches.map((w) => w.title).join('、')}` : ''}
              {loops.length ? `；在追 ${loops.length} 件：${loops.slice(0, 3).map((l) => l.title).join('、')}` : ''}
            </p>
          </div>
        ) : null}
      </section>
      {/* 后台任务（像 DSH 顶上那几个） */}
      <section className="panel space-y-3">
        <SectionHeader title="后台任务" description="长活（渲染/调研/爬取）会自动登记在这里，可以随时取消。" actions={<span className="text-xs text-pi-dim2">
            {runningJobs.length ? `正在跑 ${runningJobs.length} 个` : "现在没有任务在跑"}
            {jobs.data?.queued ? ` · 排队 ${jobs.data.queued}` : ""}
            {jobs.data?.concurrency ? ` · 并发上限 ${jobs.data.concurrency}` : ""}
          </span>} />
        {runningJobs.length ? (
          <ul className="space-y-2">
            {runningJobs.map((j) => (
              <li key={j.id} className="text-[12.5px] leading-relaxed">
                <span className="text-pi-dim2">
                  {j.status === "running" ? "跑着" : "排队"}
                  {j.kind ? ` · ${j.kind}` : ""}
                  {j.startedAt ? ` · 已跑 ${fmtDuration(Date.now() - j.startedAt) || "刚刚开始"}` : ""}
                </span>
                <div className="text-pi-text">{j.title || "(无标题)"}</div>
                <button type="button" style={{ ...pill(), minHeight: 24, fontSize: 11 }} onClick={() => void cancelJob(j.id)}>取消</button>
              </li>
            ))}
          </ul>
        ) : null}

        {recentJobs.length ? (
          <details className="pt-2 border-t border-pi-border-soft">
            <summary className="cursor-pointer text-xs text-pi-dim2">最近完成 {recentJobs.length} 条（点开看结果与耗时）</summary>
            <ul className="mt-2 space-y-2">
              {recentJobs.map((j) => (
                <li key={j.id} className="text-[12px] leading-relaxed">
                  <span className={j.status === "failed" ? "text-pi-danger" : "text-pi-dim2"}>
                    {j.status === "failed" ? "失败" : j.status === "cancelled" ? "已取消" : "完成"}
                    {j.kind ? ` · ${j.kind}` : ""}
                    {j.durationMs ? ` · 耗时 ${fmtDuration(j.durationMs)}` : ""}
                    {j.finishedAt ? ` · ${time(j.finishedAt)}` : ""}
                  </span>
                  <div className="text-pi-text">{j.title || "(无标题)"}</div>
                  {j.error ? <div className="text-pi-danger">{String(j.error).slice(0, 140)}</div> : null}
                  {!j.error && j.resultPreview ? <div className="text-pi-dim2">{String(j.resultPreview).slice(0, 140)}</div> : null}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        {fpModels.length ? (
          <p className={"text-[11.5px] leading-relaxed " + (fpChanged ? "text-pi-text" : "text-pi-dim2")}>
            {fpChanged ? "⚠ " : ""}模型快照：
            {fpModels.slice(0, 2).map((m) => `${m.requested} → ${String(m.served).slice(0, 12)}`).join("；")}
            {fpChanged ? "（近期变过：行为漂移先看这里）" : "（没变过）"}
          </p>
        ) : null}
      </section>
      {/* 进化提案：她自己攒的改进建议 */}
      <section className="panel space-y-3">
        <SectionHeader title="进化提案" description="她自己攒的改进。攒够同类失败后会自己提。" actions={<span className="text-xs text-pi-dim2">{evoList.length} 条待决定</span>} />
        {evoList.length ? (
          <ul className="space-y-2">
            {evoList.slice(0, 6).map((e) => (
              <li key={e.id} className="text-[12.5px] leading-relaxed">
                <span className="text-pi-dim2">
                  {e.target?.type || "进化"} · {e.target?.name || ""}{typeof e.traces === "number" ? ` · 依据 ${e.traces} 条轨迹` : ""}
                </span>
                <div className="text-pi-text">{String(e.analysis || "").slice(0, 160)}</div>
                <div className="flex gap-2 mt-1.5">
                  <button type="button" style={{ ...pill(true), minHeight: 24, fontSize: 11 }} onClick={() => void evoAct("apply", e.id)}>用上</button>
                  <button type="button" style={{ ...pill(), minHeight: 24, fontSize: 11 }} onClick={() => void evoAct("dismiss", e.id)}>忽略</button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="text-xs text-pi-dim2">还没有提案。</p>}
              {evoMsg && <p className="text-[11px] text-pi-dim2">{evoMsg}</p>}
      </section>
      {/* 收件箱：反馈与建议 */}
      <section className="panel space-y-3">
        <SectionHeader title="收件箱" description="反馈与建议：人工提的，加上系统自己上报的告警和收获。" actions={<span className="text-xs text-pi-dim2">待处理 {openFeedback.length} · 全部 {feedback.length}</span>} />
        {openFeedback.length ? (
          <div className="space-y-3">
            {groupedFeedback.human.length === 0 ? (
              <p className="text-[12px] text-pi-dim2">人工反馈：没有待处理的（下面都是系统自己上报的）。</p>
            ) : null}
            {(["human", "alert", "harvest"] as const).map((g) => {
              const rows = groupedFeedback[g]
              if (!rows.length) return null
              const open = !!expandedGroups[g]
              return (
                <div key={g}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between rounded-lg px-1 py-1 text-left"
                    onClick={() => setExpandedGroups((prev) => ({ ...prev, [g]: !prev[g] }))}
                  >
                    <span className="text-[12.5px] font-medium text-pi-text">
                      {GROUP_LABEL[g]} <span className="font-normal text-pi-dim2">{rows.length}</span>
                    </span>
                    <span className="text-xs text-pi-dim2">{open ? "收起" : "展开"}</span>
                  </button>
                  {open ? (
                    <ul className="mt-1 space-y-2">
                      {rows.slice(0, 8).map((f) => (
                        <li key={f.id} className="text-[12.5px] leading-relaxed">
                          <span className="text-pi-dim2">{time(f.at)} · {f.type === "bug" ? "问题" : "建议"}</span>
                          <div className="text-pi-text">{f.title}</div>
                          {f.detail ? <div className="text-pi-dim2">{String(f.detail).slice(0, 120)}</div> : null}
                          <div className="flex gap-2 mt-1.5">
                            <button type="button" style={{ ...pill(), minHeight: 24, fontSize: 11 }} onClick={() => void markFeedback(f.id, "done")}>已处理</button>
                            <button type="button" style={{ ...pill(), minHeight: 24, fontSize: 11 }} onClick={() => void markFeedback(f.id, "wontfix")}>不修</button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              )
            })}
          </div>
        ) : <p className="text-xs text-pi-dim2">{feedback.length ? "待处理的都清了。" : "还没有反馈进来。"}</p>}
      </section>
      <section className="panel space-y-3">
        <SectionHeader title="走过的弯路" description="记下来，下次不再踩。补丁被门禁拦下时会自动记一条。" />
        {failures.length ? (
          <ul className="space-y-2.5">
            {failures.slice(0, 8).map((f) => (
              <li key={f.id} className="text-[12.5px] leading-relaxed">
                <span className="text-pi-dim2">{time(f.at)}{f.area ? ` · ${f.area}` : ''}</span>
                <div className="text-pi-text">试过：{f.attempt}</div>
                <div className="text-pi-danger">不行：{f.why}</div>
                {f.files?.length ? <div className="text-pi-dim2">涉及：{f.files.slice(0, 3).join('、')}</div> : null}
              </li>
            ))}
          </ul>
        ) : <p className="text-xs text-pi-dim2">还没有失败记录。</p>}
      </section>
      {/* 2026-11-16：不常看的机制区收进「高级」——第一屏只留要你拍板和每天看的事 */}
      <details data-gw-more className="space-y-4">
        <summary className="cursor-pointer select-none text-[13px] text-pi-dim2 hover:text-pi-text">高级：路由 · 题库 · 审计 · 脑区 · 交付门 · 策略 · 造技能 · 留言 · 插件</summary>
        <div className="mt-4 space-y-4">
          {/* 路由器：外面进来的事，先判断要不要做 */}
          <section className="panel p-4 space-y-3">
            <SectionHeader title="路由判断" description="快筛不花钱，慢判用轻量模型。dispatch 会派给定时引擎（+1 分钟）真跑；ask 需要你拍板；ignore 不打扰。" />
            {(pending.data?.items || []).length ? (
              <div className="space-y-1 border-t border-pi-border-soft pt-2">
                <p className="text-[11px] text-pi-dim2">待你拍板</p>
                {(pending.data?.items || []).map((a: any) => (
                  <div key={a.id} className="text-[12px]">
                    <span className="text-pi-text">{String(a.text || "").slice(0, 60)}</span>
                    <span className="ml-2 text-[11px] text-pi-dim2">{String(a.reason || "").slice(0, 30)}</span>
                    <div className="flex gap-2 pt-1">
                      <button type="button" style={{ ...pill(true), minHeight: 24, fontSize: 11 }} onClick={() => void confirmAsk(a.id, true)}>同意</button>
                      <button type="button" style={{ ...pill(), minHeight: 24, fontSize: 11 }} onClick={() => void confirmAsk(a.id, false)}>不用</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
            {(router.data?.items || []).slice(0, 5).map((d: any, i: number) => (
              <div key={`${d.at}-${i}`} className="text-[12px] leading-relaxed">
                <span style={{ color: d.action === "dispatch" ? "var(--pi-green)" : d.action === "ask" ? "var(--pi-yellow)" : "var(--pi-dim2)" }}>{d.action}</span>
                <span className="ml-2 text-[11px] text-pi-dim2">{d.by === "fast" ? "快筛" : "慢判"} · {String(d.source || "")}</span>
                <span className="ml-2 text-pi-text">{String(d.reason || "").slice(0, 60)}</span>
                {d.task ? <div className="text-[11px] text-pi-dim2">派活：{String(d.task).slice(0, 70)}</div> : null}
              </div>
            ))}
            <div className="flex gap-2">
              <input value={routeText} onChange={(e) => setRouteText(e.target.value)}
                placeholder="投一条事件试试，比如「CI 挂了，auth 测试失败」"
                className="flex-1 rounded-pi-md border border-pi-border-soft bg-pi-bg2 px-3 py-1.5 text-[12px] text-pi-text" />
              <button type="button" style={{ ...pill(), minHeight: 26, fontSize: 12 }} onClick={() => void judgeNow()} disabled={!routeText.trim()}>判断</button>
            </div>
            {routeMsg && <p className="text-[11px] text-pi-text">{routeMsg}</p>}
          </section>
          {/* 行为题库：像不像样，用跑分说 */}
          <section className="panel space-y-3">
            <SectionHeader title="行为题库" description="点「跑一遍」用真实对话跑题库：画图/跑命令/读网页/讲清楚一件事。几分钟起步。" actions={<span className="text-xs text-pi-dim2">
                {benchLatest ? `最近 ${benchLatest.passed}/${benchLatest.total}（${benchLatest.score}%）` : `${benchCases.length} 条用例 · 还没跑过`}
              </span>} />
            {benchLatest ? (
              <ul className="space-y-1.5">
                {(benchLatest.results || []).map((r: any) => (
                  <li key={r.id} className="text-[12.5px] leading-relaxed">
                    <span className={r.pass ? "text-pi-accent" : "text-pi-red"}>{r.pass ? "✔" : "✘"}</span>{" "}
                    <span className="text-pi-text">{r.title}</span>
                    {typeof r.durationMs === "number" && <span className="ml-2 text-[11px] text-pi-dim2">{fmtDuration(r.durationMs)}</span>}
                    {!r.pass && <div className="text-[11px] text-pi-red">{(r.failures || []).join("；")}</div>}
                  </li>
                ))}
              </ul>
            ) : null}
            {benchLatest && benchPrev && benchPrev.score !== undefined && (
              <p className="text-[11px] text-pi-dim2">上一次：{benchPrev.passed}/{benchPrev.total}（{benchPrev.score}%）</p>
            )}
            <button type="button" style={{ ...pill(), minHeight: 26, fontSize: 12 }} onClick={() => void runBenchNow()}>跑一遍</button>
          </section>
          {/* 最近动作：先记账再执行的证据（OpenBot 那条） */}
          <section className="panel p-4 space-y-3">
            <SectionHeader title="最近动作" description="每次工具调用都会先写一行审计再执行；拒绝的会标出来。" actions={<span className="text-xs text-pi-dim2">
                {auditRows.length ? `最近 ${auditRows.length} 次` : "还没有记录"}
              </span>} />
            {auditRows.length ? (
              <ul className="space-y-1.5">
                {auditRows.map((r, i) => (
                  <li key={`${r.at}-${i}`} className="text-[12px] leading-relaxed">
                    <span className={r.phase === "denied" ? "text-pi-red" : "text-pi-dim2"}>
                      {new Date(r.at).toLocaleTimeString("zh-CN", { hour12: false })}
                      {r.phase === "denied" ? " · 被拒" : " · 执行"}
                      {r.initiator && r.initiator !== "user" ? ` · ${r.initiator}` : ""}
                    </span>
                    <span className="ml-2 text-pi-text">{r.tool}</span>
                    {r.argsPreview ? <span className="ml-2 text-pi-dim2">{String(r.argsPreview).slice(0, 60)}</span> : null}
                    {r.phase === "denied" && r.reason ? <div className="text-[11px] text-pi-red">{r.ruleId}：{r.reason}</div> : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
          {/* 脑区：8 个旋钮，每个都绑着真机制 */}
          <section className="panel p-4 space-y-3">
            <SectionHeader title="脑区" description="验证=交付门严格度；记忆=蒸馏条数；社交=冷却；分析=回合上限；规划=批次大小；工具=工具档；创造=建议条数。改完即时生效。" actions={<span className="text-xs text-pi-dim2">
                {brain.data?.effects ? `验证 ${brain.data.effects.strictness} · 蒸馏 ${brain.data.effects.distillLimit} 条 · 冷却 ${brain.data.effects.nudgeCooldownHours} 小时` : '读取中'}
              </span>} />
            {(brain.data?.regions || []).map((r: any) => (
              <div key={r.id} className="text-[12px]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-pi-text">{r.name}<span className="ml-1 text-[11px] text-pi-dim2">{r.desc}</span></span>
                  <span className="text-[11px] text-pi-dim2">{(brain.data?.weights?.[r.id] ?? 0.5).toFixed(2)}{r.wired ? "" : " · 未接线"}</span>
                </div>
                <input type="range" min={0} max={1} step={0.05}
                  value={brain.data?.weights?.[r.id] ?? 0.5}
                  onChange={(e) => void setBrain(r.id, Number(e.target.value))}
                  className="w-full accent-pi-accent" />
                <div className="text-[11px] text-pi-dim2">{r.knob}</div>
              </div>
            ))}
            {brainMsg && <p className="text-[11px] text-pi-text">{brainMsg}</p>}
          </section>
          {/* 交付门：没有证据不算完成（GREEN / YELLOW / RED） */}
          <section className="panel p-4 space-y-3">
            <SectionHeader title="交付门" description="判定逻辑：改过的文件之后必须有一次验证（test / build / lint）才算覆盖；有失败或未覆盖 → RED，禁止说「完成」。" actions={<span className="text-xs text-pi-dim2">
                {(delivery.data?.items || []).length ? `最近 ${(delivery.data?.items || []).length} 次判定` : "还没有判定"}
              </span>} />
            {(delivery.data?.items || []).slice(0, 4).map((d: any, i: number) => (
              <div key={`${d.runId}-${i}`} className="text-[12px] leading-relaxed">
                <span style={{ color: d.verdict === "RED" ? "var(--pi-red)" : d.verdict === "YELLOW" ? "var(--pi-yellow)" : "var(--pi-green)" }}>
                  {d.verdict}
                </span>
                <span className="ml-2 text-pi-text">{String(d.summary || "").slice(0, 90)}</span>
                {Array.isArray(d.uncovered) && d.uncovered.length ? (
                  <div className="text-[11px] text-pi-dim2">未覆盖：{d.uncovered.slice(0, 4).join("、")}</div>
                ) : null}
              </div>
            ))}
          </section>
          {/* 动作策略：谁能干什么，写在这里 */}
          <section className="panel p-4 space-y-3">
            <SectionHeader title="动作策略" description={`改完立刻生效，不用重启。文件：${policy.data?.path || "记忆/运行时/动作策略.json"}`} actions={<span className="text-xs text-pi-dim2">
                {policy.data ? `${policy.data.rules?.length || 0} 条 · 来源 ${policy.data.source}` : "读取中"}
              </span>} />
            {(policy.data?.rules || []).map((r: any) => (
              <div key={r.id} className="text-[12px] leading-relaxed">
                <span className="text-pi-text">{r.reason || r.id}</span>
                <span className="ml-2 text-[11px] text-pi-dim2">{r.id}</span>
                <div className="text-[11px] text-pi-dim2">
                  {r.initiator ? `发起者：${r.initiator.join("/")}` : "所有发起者"} · 拦：{(r.deny || []).join("、")}
                </div>
              </div>
            ))}
            {policy.data?.error && <p className="text-[11px] text-pi-red">{policy.data.error}</p>}
            {editingPolicy ? (
              <div className="space-y-2">
                <textarea
                  value={policyDraft} onChange={(e) => setPolicyDraft(e.target.value)} rows={8}
                  className="w-full rounded-pi-md border border-pi-border-soft bg-pi-bg2 px-3 py-2 font-mono text-[11px] text-pi-text"
                />
                <div className="flex gap-2">
                  <button type="button" style={{ ...pill(true), minHeight: 26, fontSize: 12 }} onClick={() => void savePolicy()}>保存</button>
                  <button type="button" style={{ ...pill(), minHeight: 26, fontSize: 12 }} onClick={() => setEditingPolicy(false)}>取消</button>
                </div>
              </div>
            ) : (
              <button type="button" style={{ ...pill(), minHeight: 26, fontSize: 12 }} onClick={() => { setPolicyDraft(JSON.stringify(policy.data?.rules || [], null, 2)); setEditingPolicy(true) }}>编辑规则</button>
            )}
            {(policyHistory.data?.history || []).length > 0 && (
              <div className="space-y-1 border-t border-pi-border-soft pt-2">
                <p className="text-[11px] text-pi-dim2">策略历史（点一下回滚）</p>
                {(policyHistory.data?.history || []).slice(-3).reverse().map((h: any) => (
                  <button key={h.id} type="button" className="block text-left text-[11px] text-pi-dim2 hover:text-pi-text"
                    onClick={() => void rollbackPolicyTo(h.id)}>
                    {h.at ? new Date(h.at).toLocaleString('zh-CN', { hour12: false }) : h.id} · {(h.rules || []).length} 条规则
                  </button>
                ))}
              </div>
            )}
            {policyMsg && <p className="text-[11px] text-pi-text">{policyMsg}</p>}
            <p className="text-[11px]">
              <a className="text-pi-accent underline" href="https://gitee.com/linxinyu520xue/yuanshu/blob/main/docs/HOW-SHE-TALKS.md" target="_blank" rel="noreferrer" title="四种简报的触发条件、话术规则、编造守卫">她怎么跟你说话 →</a>
            </p>
          </section>
          {/* 造技能：她写 SKILL.md，你收下 */}
          <section className="panel p-4 space-y-3">
            <SectionHeader title="造技能" description="说清要什么能力，她去写；写完点「收下」，校验通过才装上。" />
            <input value={skillGoal} onChange={(e) => setSkillGoal(e.target.value)} placeholder="要什么能力，比如：把网页链接整理成周报"
              className="w-full rounded-pi-md border border-pi-border-soft bg-pi-bg2 px-2 py-1.5 text-[13px]" />
            <div className="flex flex-wrap items-center gap-2">
              <input value={skillName} onChange={(e) => setSkillName(e.target.value)} placeholder="技能名（可空）"
                className="min-w-0 flex-1 rounded-pi-md border border-pi-border-soft bg-pi-bg2 px-2 py-1.5 text-[12px]" />
              <button type="button" onClick={() => void authorSkill()} disabled={!skillGoal.trim()}
                className="min-h-9 px-3 rounded-pi-md bg-pi-accent text-pi-on-accent text-[12px] disabled:opacity-40">让她写</button>
              <button type="button" onClick={() => void adoptSkill()} disabled={!skillName.trim()}
                className="min-h-9 px-3 rounded-pi-md bg-pi-bg3 text-[12px] disabled:opacity-40">收下</button>
            </div>
            {skillMsg && <p className="text-[11px] text-pi-text break-all">{skillMsg}</p>}
            {(skillCands.data?.items || []).length > 0 && (
              <div className="space-y-2 border-t border-pi-border-soft pt-3">
                <p className="text-[12px] text-pi-dim2">她最近做成的多步任务，可以固化成技能：</p>
                {(skillCands.data?.items || []).map((c: any) => (
                  <div key={c.id} className="rounded-pi-md bg-pi-bg2 p-2 space-y-1">
                    <p className="text-[12px] text-pi-text break-all">{c.userText}</p>
                    <p className="text-[11px] text-pi-dim2 break-all">{(c.steps || []).map((s: any) => s.name).join(' → ')}{c.draftName ? ` · 草稿：${c.draftName}` : ''}</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => void candAct('draft', c.id)} className="min-h-8 px-3 rounded-pi-md bg-pi-bg3 text-[12px]">{c.draft ? '重新起草' : '起草'}</button>
                      {c.draft && <button type="button" onClick={() => setCandOpen(candOpen === c.id ? '' : c.id)} className="min-h-8 px-3 rounded-pi-md bg-pi-bg3 text-[12px]">{candOpen === c.id ? '收起' : '看草稿'}</button>}
                      <button type="button" onClick={() => void candAct('approve', c.id)} disabled={!c.draft || (c.draftErrors || []).length > 0}
                        className="min-h-8 px-3 rounded-pi-md bg-pi-accent text-pi-on-accent text-[12px] disabled:opacity-40">安装</button>
                      <button type="button" onClick={() => void candAct('dismiss', c.id)} className="min-h-8 px-3 rounded-pi-md bg-pi-bg3 text-[12px]">忽略</button>
                    </div>
                    {candOpen === c.id && c.draft && <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-[11px] text-pi-text">{c.draft}</pre>}
                  </div>
                ))}
                {candMsg && <p className="text-[11px] text-pi-text break-all">{candMsg}</p>}
              </div>
            )}
            <details className="border-t border-pi-border-soft pt-3">
              <summary className="cursor-pointer select-none text-[12px] text-pi-dim2">
                技能锁（已锁 {(skillLocks.data?.items || []).filter((s: any) => s.locked).length} / {(skillLocks.data?.items || []).length}）：锁住的技能她不能改
              </summary>
              <div className="mt-2 max-h-72 overflow-auto space-y-1">
                {(skillLocks.data?.items || []).map((s: any) => (
                  <div key={`${s.root}/${s.name}`} className="flex items-center gap-2 text-[12px]">
                    <span className="min-w-0 flex-1 truncate">{s.locked ? '🔒 ' : ''}{s.name}<span className="text-pi-dim2"> · {s.root}</span></span>
                    <button type="button" onClick={() => void toggleLock(s)}
                      className={`min-h-7 px-2 rounded-pi-md text-[11px] ${s.locked ? 'bg-pi-accent text-pi-on-accent' : 'bg-pi-bg3'}`}>{s.locked ? '解锁' : '锁定'}</button>
                  </div>
                ))}
              </div>
              {lockMsg && <p className="mt-1 text-[11px] text-pi-text break-all">{lockMsg}</p>}
            </details>
            <details className="border-t border-pi-border-soft pt-3">
              <summary className="cursor-pointer select-none text-[12px] text-pi-dim2">
                技能整理（建议归档 {(curator.data?.stale || []).length}，已归档 {(curator.data?.archived || []).length}）：超过 {curator.data?.staleDays ?? 60} 天没用过的技能，锁住的不算
              </summary>
              <div className="mt-2 max-h-72 overflow-auto space-y-1">
                {(curator.data?.stale || []).length === 0 && <p className="text-[11px] text-pi-dim2">没有需要整理的技能。</p>}
                {(curator.data?.stale || []).map((s: any) => (
                  <div key={`stale-${s.root}/${s.name}`} className="flex items-center gap-2 text-[12px]">
                    <span className="min-w-0 flex-1 truncate">{s.name}<span className="text-pi-dim2"> · {s.root} · {s.lastUsedAt ? `${s.idleDays} 天没用` : `建了 ${s.idleDays} 天没用过`}</span></span>
                    <button type="button" onClick={() => void curAct('archive', { name: s.name, root: s.root }, '已归档')}
                      className="min-h-7 px-2 rounded-pi-md text-[11px] bg-pi-bg3">归档</button>
                  </div>
                ))}
                {(curator.data?.archived || []).map((a: any) => (
                  <div key={`arch-${a.root}/${a.id}`} className="flex items-center gap-2 text-[12px]">
                    <span className="min-w-0 flex-1 truncate text-pi-dim2">📦 {a.name} · {a.root} · {a.archivedOn || ''} 归档</span>
                    <button type="button" onClick={() => void curAct('restore', { id: a.id, root: a.root }, '已恢复')}
                      className="min-h-7 px-2 rounded-pi-md text-[11px] bg-pi-bg3">恢复</button>
                  </div>
                ))}
              </div>
              {curMsg && <p className="mt-1 text-[11px] text-pi-text break-all">{curMsg}</p>}
            </details>
          </section>
          <section className="panel space-y-3">
            <SectionHeader title="同事留言" description="多个小语同时干活时，用这个对口径。" />
            <div className="flex flex-wrap gap-2">
              <input style={{ ...input, width: 140 }} value={msgTo} onChange={(e) => setMsgTo(e.target.value)} placeholder="发给谁（可空）" />
              <input
                style={{ ...input, flex: 1, minWidth: 220 }}
                value={msgText} onChange={(e) => setMsgText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void sendMsg() }}
                placeholder="留一句：我在改什么、哪条路走不通"
              />
              <button type="button" style={pill()} onClick={sendMsg}>留言</button>
            </div>
            {msgHint ? <p className="text-xs text-pi-dim2">{msgHint}</p> : null}
            {messages.length ? (
              <ul className="space-y-2">
                {messages.map((m) => (
                  <li key={m.id} className="text-[12.5px] leading-relaxed">
                    <span className="text-pi-dim2">{time(m.at)} · {m.from}{m.to ? ` → ${m.to}` : '（对所有人）'}</span>
                    <div className="text-pi-text">{m.text}</div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-xs text-pi-dim2">还没有留言。</p>}
          </section>
          {/* 2026-10-30：插件商店入口（左侧栏也有，这里再给一个显眼的） */}
          <section className="panel flex flex-wrap items-center justify-between gap-2">
            <div className="text-[13px] font-semibold text-pi-text" title="装技能包 / MCP / 工具包；工具包权限逐项核对">插件商店</div>
            <a className="btn-tool min-h-9 px-3 text-[12px]" href="#/plugins">打开插件商店</a>
          </section>
        </div>
      </details>
    </div>
  )
}
