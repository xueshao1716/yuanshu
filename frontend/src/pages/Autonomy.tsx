import { useState } from 'react'
import useSWR from 'swr'
import { ShieldCheck, Target, Play, Square, WifiOff, RotateCcw, AlertTriangle, CheckCircle2, Plus } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { AutonomyApi, type AutonomyRun, type AutonomyStep } from '../api'
import { toast } from '../components/shell/Toast'

// 有边界的自主工作：目标与有效授权一起立项；离线先拦住；
// 做一半触发预算、时限、数据范围或高风险动作时停下等伙伴；高风险动作必须逐次批准。
const DATA_SCOPES: [string, string][] = [['memory', '记忆'], ['projects', '项目'], ['sessions', '会话'], ['files', '文件'], ['network', '网络']]
const NORMAL_ACTIONS: [string, string][] = [['work', '执行'], ['read', '读取'], ['write', '写入'], ['analyze', '分析'], ['plan', '规划']]
const HIGH_RISK: Record<string, string> = { publish: '发布/上线', merge: '合并', spend: '花钱', delete: '删除/清空', message: '对外发消息', persona: '改人格', constitution: '改宪法', tunnel: '隧道', credential: '凭据' }
const STATUS_LABEL: Record<string, string> = { queued: '待执行', running: '执行中', waiting_partner: '等伙伴', blocked_offline: '离线已拦住', completed: '已完成', failed: '失败', cancelled: '已停止/撤回' }
const WAIT_LABEL: Record<string, string> = { offline: '离线先拦住', budget: '预算用完', time_limit: '时间预算用完', deadline: '到时限', expired: '授权过期', data_scope: '数据范围不够', action_scope: '动作不在授权内', high_risk: '高风险动作等批准', revoked: '授权已撤回', auth_unavailable: '授权无法核验' }
const TERMINAL = new Set(['completed', 'failed', 'cancelled'])
const errText = (e: any) => String(e?.message || e || '操作失败').slice(0, 220)
const fmtTime = (ms?: number) => {
  if (!ms) return ''
  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
const fmtMin = (ms: number) => ms >= 3600000 ? `${(ms / 3600000).toFixed(1)} 小时` : `${Math.max(1, Math.round(ms / 60000))} 分钟`

function stepIcon(s: AutonomyStep) {
  if (s.status === 'done') return '✓'
  if (s.status === 'failed') return '✗'
  if (s.status === 'cancelled') return '—'
  if (s.status === 'running') return '…'
  return '·'
}
function computeExtendPatch(run: AutonomyRun): Record<string, unknown> | null {
  const w = run.waiting, g = run.grant, u = run.usage, now = Date.now()
  if (!w) return null
  const pending = run.steps.filter(s => s.status === 'pending').length
  const nextCost = run.remaining?.nextStepCostCents ?? 0
  const patch: Record<string, unknown> = {}
  if (w.kind === 'budget') {
    patch.maxSteps = Math.max(g.maxSteps, u.steps) + Math.max(1, pending)
    patch.maxCostCents = Math.max(g.maxCostCents, Number(w.needed) || 0, u.costCents + nextCost) + 100
  } else if (w.kind === 'time_limit') {
    patch.timeLimitMs = Math.max(g.timeLimitMs * 2, now - u.startedAt + 3600000)
  } else if (w.kind === 'deadline') {
    patch.deadline = Math.max(now + 3600000, (g.deadline || 0) + 3600000)
  } else if (w.kind === 'expired') {
    patch.expiresAt = Math.max(now + 24 * 3600000, (g.expiresAt || 0) + 24 * 3600000)
  } else if (w.kind === 'data_scope') {
    patch.dataScopes = [...new Set([...g.dataScopes, ...(w.requiredScopes || [])])]
  } else if (w.kind === 'action_scope') {
    patch.allowedActions = [...new Set([...g.allowedActions, w.requiredAction].filter(Boolean))]
  } else return null
  // 其他等待项的放宽也可能碰上时间/截止/授权已过期：一并延到未来，避免放宽后仍被同一条闸拦住
  if (!patch.expiresAt && g.expiresAt <= now) patch.expiresAt = now + 24 * 3600000
  if (!patch.deadline && g.deadline && g.deadline <= now) patch.deadline = Math.max(now + 3600000, g.deadline + 3600000)
  if (!patch.timeLimitMs && u.startedAt && u.startedAt + g.timeLimitMs <= now) patch.timeLimitMs = Math.max(g.timeLimitMs * 2, now - u.startedAt + 3600000)
  return patch
}

export default function Autonomy() {
  const { data, error, mutate } = useSWR('autonomy-runs', AutonomyApi.list, { refreshInterval: 1500, revalidateOnFocus: true })
  const [busy, setBusy] = useState('')
  const [title, setTitle] = useState('')
  const [objective, setObjective] = useState('')
  const [stepsText, setStepsText] = useState('')
  const [scopes, setScopes] = useState<string[]>(['projects', 'memory', 'files'])
  const [actions, setActions] = useState<string[]>(['work', 'read'])
  const [maxSteps, setMaxSteps] = useState(3)
  const [reserve, setReserve] = useState(1)
  const [maxCostCents, setMaxCostCents] = useState(100)
  const [timeLimitMin, setTimeLimitMin] = useState(30)
  const [expiresHours, setExpiresHours] = useState(24)
  const [deadlineLocal, setDeadlineLocal] = useState('')
  const runs = data?.items || []

  async function doRun(key: string, work: () => Promise<unknown>) {
    if (busy) return
    setBusy(key)
    try { await work(); await mutate() }
    catch (e) { toast(errText(e), 'error') }
    finally { setBusy('') }
  }
  const toggle = (arr: string[], set: (v: string[]) => void, val: string) => set(arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val])
  const create = () => void doRun('create', async () => {
    if (!title.trim() || !objective.trim()) { toast('填写标题和目标说明', 'error'); return }
    const steps = stepsText.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    const deadline = deadlineLocal ? new Date(deadlineLocal).getTime() : 0
    const now = Date.now()
    const r = await AutonomyApi.create({
      title: title.trim(), objective: objective.trim(), steps: (steps.length ? steps : [objective.trim()]).map(instruction => ({ instruction, estimateCostCents: Math.max(1, Math.ceil(reserve)) })),
      grant: { maxSteps: Number(maxSteps), maxCostCents: Number(maxCostCents), timeLimitMs: Math.max(1, Number(timeLimitMin)) * 60000, deadline, expiresAt: now + Math.max(1, Number(expiresHours)) * 3600000, dataScopes: scopes, allowedActions: actions },
    })
    setTitle(''); setObjective(''); setStepsText('')
    toast(`已立项并开始：${r.run.title}（授权一起生效）`, 'ok')
  })
  const control = (id: string, action: 'offline' | 'online' | 'stop') => void doRun(`${action}:${id}`, async () => {
    await AutonomyApi.control(id, action)
    toast(action === 'offline' ? '已标记离线：下一步前先拦住' : action === 'online' ? '已恢复在线：下一步前会重新校验授权' : '已撤回授权，已请求停止', 'ok')
  })
  const approve = (run: AutonomyRun) => void doRun(`approve:${run.id}`, async () => { await AutonomyApi.partner(run.id, { decision: 'approve', note: '伙伴批准本次高风险动作' }); toast('已批准本次高风险动作（仅限这一次）', 'ok') })
  const reject = (run: AutonomyRun) => {
    if (!window.confirm('拒绝并停止这个自主项目？')) return
    void doRun(`reject:${run.id}`, async () => { await AutonomyApi.partner(run.id, { decision: 'reject', note: '伙伴拒绝' }); toast('已拒绝并停止', 'ok') })
  }
  const extend = (run: AutonomyRun) => {
    const grantPatch = computeExtendPatch(run)
    if (!grantPatch) { toast('这一项需要逐项批准或重新立项', 'error'); return }
    void doRun(`extend:${run.id}`, async () => { await AutonomyApi.partner(run.id, { decision: 'extend', grantPatch, note: '伙伴按所需边界放宽' }); toast('已放宽所需边界并继续', 'ok') })
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-5 space-y-4">
        <PageHeader title="自主工作" description="目标与有效授权一起立项；离线先拦住；预算、时限、数据范围或高风险动作触发时停下等伙伴。" />
        <p className="text-xs text-pi-dim leading-relaxed">
          每一步都要在授权范围内。<strong className="text-pi-text">离线先拦住</strong>，高风险动作逐次等你批准。
          已派发的任务离线、超时或达到回报费用上限时会请求停止，不自动重试。
        </p>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-4">
          <section className="space-y-3" aria-label="自主项目列表">
            <h2 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5"><Target size={15} aria-hidden="true" />自主项目 <span className="text-[11px] text-pi-dim2 font-normal">（每 1.5 秒同步；新的在前）</span></h2>
            {error && <p role="alert" className="panel p-3 text-sm text-pi-danger">读取失败：{errText(error)}</p>}
            {!data && !error && <p className="text-sm text-pi-dim2">正在读取…</p>}
            {data && runs.length === 0 && <p className="panel p-4 text-sm text-pi-dim2">还没有自主项目。在右侧写好目标和授权，点「立项并开始」。</p>}
            <ul className="space-y-3">
              {runs.map(run => {
                const w = run.waiting
                const terminal = TERMINAL.has(run.status) || run.status === 'stopping'
                const pct = run.steps.length ? Math.round((run.steps.filter(s => s.status === 'done').length / run.steps.length) * 100) : 0
                const badgeClass = run.status === 'waiting_partner' || run.status === 'blocked_offline' ? 'border-pi-warning/50 text-pi-text' : terminal ? (run.status === 'completed' ? 'border-pi-success/50 text-pi-success' : 'border-pi-border text-pi-dim') : 'border-pi-accent/40 text-pi-text'
                return <li key={run.id} className="panel p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-pi-text break-words">{run.title}</h3>
                      <p className="text-[11px] text-pi-dim2 mt-0.5 break-all">{run.id} · 创建 {fmtTime(run.createdAt)} · 数据范围 {run.grant.dataScopes.map(s => DATA_SCOPES.find(x => x[0] === s)?.[1] || s).join('/') || '无'} · 动作 {run.grant.allowedActions.map(a => NORMAL_ACTIONS.find(x => x[0] === a)?.[1] || a).join('/') || '无'}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`text-[11px] px-2 py-0.5 rounded-pi-pill border ${badgeClass}`}>{run.steps.some(s => s.status === 'running' && s.stopRequested) ? '正在停止，等待回执' : STATUS_LABEL[run.status] || run.status}</span>
                      {run.online === false && <span className="text-[11px] text-pi-warning inline-flex items-center gap-1"><WifiOff size={12} aria-hidden="true" />离线已拦住</span>}
                    </div>
                  </div>
                  <p className="text-xs text-pi-dim whitespace-pre-wrap break-words">{run.objective}</p>
                  <div className="text-[11px] text-pi-dim2 flex flex-wrap gap-x-3 gap-y-1">
                    <span>步数 {run.usage.steps}/{run.grant.maxSteps}</span>
                    <span>预算占用 {run.usage.costCents}/{run.grant.maxCostCents} 美分</span>
                    <span>时间预算 {fmtMin(run.grant.timeLimitMs)}</span>
                    {run.grant.deadline ? <span>时限 {fmtTime(run.grant.deadline)}</span> : null}
                    <span>授权到期 {fmtTime(run.grant.expiresAt)}</span>
                    {run.remaining && !terminal ? <span>剩余步数 {run.remaining.steps} · 剩余预算 {run.remaining.costCents} 美分</span> : null}
                  </div>
                  <div>
                    <div className="h-1.5 w-full rounded overflow-hidden bg-pi-bg2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="步骤进度"><div className="h-full bg-pi-accent transition-[width] duration-500" style={{ width: `${pct}%` }} /></div>
                  </div>
                  {w && <div role="status" className="rounded-pi-md border border-pi-warning/50 bg-pi-warning-soft/20 p-2.5 text-xs text-pi-text space-y-1">
                    <div className="font-medium">{WAIT_LABEL[w.kind] || w.kind}：{w.message}</div>
                    {w.kind === 'high_risk' && <div className="text-pi-dim">待批准动作：<strong className="text-pi-text">{HIGH_RISK[w.action || ''] || w.action}</strong>{w.instruction ? ` · ${w.instruction}` : ''}</div>}
                    {w.kind === 'data_scope' && w.requiredScopes?.length ? <div className="text-pi-dim">缺少的数据范围：{w.requiredScopes.map(s => DATA_SCOPES.find(x => x[0] === s)?.[1] || s).join('、')}</div> : null}
                    {w.kind === 'action_scope' && w.requiredAction ? <div className="text-pi-dim">缺少的动作：{w.requiredAction}</div> : null}
                    {w.kind === 'budget' && <div className="text-pi-dim">已用 {w.used}/{w.limit}{w.budget === 'cost' && w.needed != null ? `；下一步预计需要到 ${w.needed} 美分` : ''}</div>}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {w.kind === 'high_risk' && <>
                        <button type="button" className="btn-primary min-h-9 px-3 text-xs inline-flex items-center gap-1" disabled={!!busy} onClick={() => approve(run)}><ShieldCheck size={13} aria-hidden="true" />批准本次高风险动作</button>
                        <button type="button" className="btn-ghost min-h-9 px-3 text-xs text-pi-danger" disabled={!!busy} onClick={() => reject(run)}>拒绝并停止</button>
                      </>}
                      {['budget', 'time_limit', 'deadline', 'expired', 'data_scope', 'action_scope'].includes(w.kind) && <>
                        <button type="button" className="btn-primary min-h-9 px-3 text-xs inline-flex items-center gap-1" disabled={!!busy} onClick={() => extend(run)}><RotateCcw size={13} aria-hidden="true" />同意并放宽所需边界，继续</button>
                        <button type="button" className="btn-ghost min-h-9 px-3 text-xs text-pi-danger" disabled={!!busy} onClick={() => reject(run)}>拒绝并停止</button>
                      </>}
                      {w.kind === 'offline' && <>
                        <button type="button" className="btn-primary min-h-9 px-3 text-xs inline-flex items-center gap-1" disabled={!!busy} onClick={() => control(run.id, 'online')}><RotateCcw size={13} aria-hidden="true" />恢复在线</button>
                        <button type="button" className="btn-ghost min-h-9 px-3 text-xs text-pi-danger" disabled={!!busy} onClick={() => control(run.id, 'stop')}>停止</button>
                      </>}
                      {['revoked', 'auth_unavailable'].includes(w.kind) && <span className="text-pi-dim2 text-[11px]">授权已不可用，只能停止后重新立项授权。</span>}
                    </div>
                  </div>}
                  <ol className="space-y-1.5">
                    {run.steps.map(s => <li key={s.id} className={`rounded-pi-md border p-2 text-xs ${s.status === 'done' ? 'border-pi-border-soft text-pi-dim' : s.status === 'failed' ? 'border-pi-danger/40 text-pi-danger' : s.status === 'running' ? 'border-pi-accent/40 text-pi-text' : 'border-pi-border-soft text-pi-dim2'}`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span aria-hidden="true">{stepIcon(s)}</span>
                        <span className="text-pi-text">{s.index + 1}. {s.title}</span>
                        {s.highRisk && <span className="text-[10px] px-1.5 py-0.5 rounded-pi-pill border border-pi-warning/50">{HIGH_RISK[s.action] || s.action}</span>}
                        {s.status === 'running' && <span className="text-[11px] text-pi-dim2">执行中…</span>}
                        {s.status === 'pending' && <span className="text-[11px] text-pi-dim2">待执行</span>}
                        {s.status === 'done' && <CheckCircle2 size={12} aria-hidden="true" />}
                        {s.status === 'failed' && <AlertTriangle size={12} aria-hidden="true" />}
                        <span className="text-[10px] text-pi-dim2 ml-auto">动作 {s.action}{s.dataScopes.length ? ` · 数据 ${s.dataScopes.join('/')}` : ''}{s.estimateCostCents ? ` · 预留 ${s.estimateCostCents} 美分` : ''}{s.reportedUsd != null && ` · 已回报 ${Number((s.reportedUsd * 100).toPrecision(6))} 美分`}</span>
                      </div>
                      {s.resultPreview && <p className="text-[11px] text-pi-dim mt-1 whitespace-pre-wrap break-words">{s.resultPreview}</p>}
                      {s.error && <p className="text-[11px] text-pi-danger mt-1 break-words">{s.error}</p>}
                    </li>)}
                  </ol>
                  {run.error && <p role="alert" className="text-xs text-pi-danger break-words">{run.error}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    {!terminal && run.online !== false && <button type="button" className="btn-ghost min-h-9 px-3 text-xs inline-flex items-center gap-1" disabled={!!busy} onClick={() => control(run.id, 'offline')}><WifiOff size={13} aria-hidden="true" />离线先拦住</button>}
                    {!terminal && run.online === false && <button type="button" className="btn-ghost min-h-9 px-3 text-xs inline-flex items-center gap-1" disabled={!!busy} onClick={() => control(run.id, 'online')}><RotateCcw size={13} aria-hidden="true" />恢复在线</button>}
                    {!terminal && <button type="button" className="btn-ghost min-h-9 px-3 text-xs inline-flex items-center gap-1 text-pi-danger" disabled={!!busy} onClick={() => control(run.id, 'stop')}><Square size={12} aria-hidden="true" />停止并撤回授权</button>}
                    {run.sessionId && <span className="text-[11px] text-pi-dim2 ml-auto break-all">会话 {run.sessionId}</span>}
                  </div>
                </li>
              })}
            </ul>
          </section>

          <aside className="space-y-4 min-w-0">
            <section className="panel p-4 space-y-3" aria-label="自主项目立项">
              <h2 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5"><Plus size={15} aria-hidden="true" />立项：目标 + 有效授权</h2>
              <input className="input-pi min-h-11 text-sm w-full" aria-label="自主项目标题" placeholder="标题（如：每周整理项目资料）" value={title} onChange={e => setTitle(e.target.value)} maxLength={100} />
              <textarea className="input-pi w-full min-h-20 text-sm" aria-label="目标说明" placeholder="目标说明：想达成什么、为什么要做" value={objective} onChange={e => setObjective(e.target.value)} maxLength={4000} />
              <textarea className="input-pi w-full min-h-20 text-sm" aria-label="步骤" placeholder="步骤（每行一步；留空则把目标作为一步）。例：&#10;读取项目记录，整理本周进展&#10;把总结写进报告文件" value={stepsText} onChange={e => setStepsText(e.target.value)} maxLength={8000} />
              <div>
                <div className="text-[11px] text-pi-dim2 mb-1">授权数据范围（步骤里出现这些词会自动需要对应范围）</div>
                <div className="flex flex-wrap gap-1.5">{DATA_SCOPES.map(([k, label]) => <button key={k} type="button" aria-pressed={scopes.includes(k)} onClick={() => toggle(scopes, setScopes, k)} className={`text-[11px] min-h-8 px-2 rounded-pi-pill border ${scopes.includes(k) ? 'bg-pi-accent text-pi-on-accent border-pi-accent' : 'border-pi-border-soft text-pi-dim'}`}>{label}</button>)}</div>
              </div>
              <div>
                <div className="text-[11px] text-pi-dim2 mb-1">授权允许的普通动作（高风险动作永远要逐次批准，不能写进授权）</div>
                <div className="flex flex-wrap gap-1.5">{NORMAL_ACTIONS.map(([k, label]) => <button key={k} type="button" aria-pressed={actions.includes(k)} onClick={() => toggle(actions, setActions, k)} className={`text-[11px] min-h-8 px-2 rounded-pi-pill border ${actions.includes(k) ? 'bg-pi-accent text-pi-on-accent border-pi-accent' : 'border-pi-border-soft text-pi-dim'}`}>{label}</button>)}</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-pi-dim2">步数预算<input type="number" min={1} max={200} className="input-pi min-h-10 w-full text-xs mt-1" value={maxSteps} onChange={e => setMaxSteps(Number(e.target.value))} /></label>
                <label className="text-[11px] text-pi-dim2">费用预算（美分）<input type="number" min={0} max={100000000} className="input-pi min-h-10 w-full text-xs mt-1" value={maxCostCents} onChange={e => setMaxCostCents(Number(e.target.value))} /></label>
                <label className="text-[11px] text-pi-dim2">时间预算（分钟）<input type="number" min={1} max={43200} className="input-pi min-h-10 w-full text-xs mt-1" value={timeLimitMin} onChange={e => setTimeLimitMin(Number(e.target.value))} /></label>
                <label className="text-[11px] text-pi-dim2">授权有效期（小时）<input type="number" min={1} max={720} className="input-pi min-h-10 w-full text-xs mt-1" value={expiresHours} onChange={e => setExpiresHours(Number(e.target.value))} /></label>
              </div>
              <label className="text-[11px] text-pi-dim2 block">每步预留（美分）
                <input type="number" min={1} className="input-pi min-h-10 w-full text-xs mt-1" value={reserve} onChange={e => setReserve(Number(e.target.value))} onBlur={() => setReserve(Math.max(1, Math.ceil(reserve)))} />
              </label>
              <p className="text-xs text-pi-dim">每步按预留与模型回报取较高值。部分模型不回报费用，预算不能替代服务商账单或限额。</p>
              <label className="text-[11px] text-pi-dim2 block">截止时限（可选）<input type="datetime-local" className="input-pi min-h-10 w-full text-xs mt-1" value={deadlineLocal} onChange={e => setDeadlineLocal(e.target.value)} /></label>
              <button type="button" className="btn-primary min-h-11 px-4 text-sm inline-flex items-center gap-1.5 w-full justify-center" disabled={!!busy || !title.trim() || !objective.trim()} onClick={create}><Play size={14} aria-hidden="true" />{busy === 'create' ? '立项中…' : '立项并开始'}</button>
              <p className="text-[11px] text-pi-dim2">授权与目标一起生效；没有有效授权不能立项。步骤里出现「发布/删除/花钱/合并/对外发送/改人格/宪法/凭据/隧道」会自动判为高风险动作，即使授权允许普通动作也必须逐次停下等你批准。步骤里出现「记忆/项目/会话/文件/网络」会自动要求对应数据范围。</p>
            </section>
            <section className="panel p-4 space-y-2 text-xs text-pi-dim" aria-label="边界规则">
              <h3 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5"><ShieldCheck size={14} aria-hidden="true" />边界规则</h3>
              <ul className="space-y-1 list-disc pl-4">
                <li><strong className="text-pi-text">目标与有效授权一起立项</strong>：缺授权、授权已过期、或把高风险动作写进授权都会被拒。</li>
                <li><strong className="text-pi-text">离线先拦住</strong>：离线时不执行下一步；恢复在线后重新校验授权，过期/撤回/超限继续拦住。</li>
                <li><strong className="text-pi-text">做一半触发预算/时限/数据范围</strong>：立即停下等伙伴；伙伴「放宽所需边界」后才会继续。</li>
                <li><strong className="text-pi-text">高风险动作</strong>：永远不能授权绕过，必须逐次批准本次动作；拒绝或停止立即撤回授权。</li>
                <li>每次伙伴决定、授权放宽、离线/在线、步骤起止都会留痕。</li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}
