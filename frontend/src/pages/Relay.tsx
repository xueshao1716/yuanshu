import { useState } from 'react'
import useSWR from 'swr'
import { Smartphone, Monitor, Play, Pause, Square, ShieldCheck, WifiOff, Send, RotateCcw, Trash2, ExternalLink } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { RelayApi, withFileToken, type RelayCapability, type RelayDevice, type RelayJob } from '../api'
import { toast } from '../components/shell/Toast'

// 多端接力：手机发起 → 电脑执行 → 手机暂停/停止/预览。
// 暂停/停止/继续先进入「待确认」，只有执行端回执后才显示已停止/已暂停；执行端离线时保持待确认。
// 设备能力（查看/发起/接收执行/控制/预览）与撤权由这台电脑的主机授权；撤权后不能再派发。
const CAP_LABELS: Record<string, string> = { view: '查看', initiate: '发起', receive: '接收执行', control: '控制', preview: '预览' }
const STATUS_LABELS: Record<string, string> = {
  queued: '待执行端接单', running: '执行中', paused: '已暂停', completed: '已完成', failed: '失败', stopped: '已停止', cancelled: '已取消',
  stopping: '停止待确认', pausing: '暂停待确认', resuming: '继续待确认',
}
const TERMINAL = new Set(['completed', 'failed', 'stopped', 'cancelled'])
const newReqId = () => {
  try { return (globalThis.crypto as any)?.randomUUID?.() || `req-${Date.now()}-${Math.random().toString(36).slice(2)}` } catch { return `req-${Date.now()}-${Math.random().toString(36).slice(2)}` }
}
const fmt = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
const errorText = (e: any) => String(e?.message || e || '操作失败').slice(0, 200)
function pendingLabel(job: RelayJob) {
  const p = job.pendingControl
  if (!p) return ''
  const act = p.action === 'stop' ? '停止' : p.action === 'pause' ? '暂停' : '继续'
  return `${act}待确认${job.executorOnline ? '（等待执行端回执）' : '（执行端离线，等待回执）'}`
}

export default function Relay() {
  const [title, setTitle] = useState('')
  const [prompt, setPrompt] = useState('')
  const [executor, setExecutor] = useState('host')
  const [requestId, setRequestId] = useState(newReqId)
  const [busy, setBusy] = useState('')
  const { data: devData, error: devError, mutate: mutateDevices } = useSWR('relay-devices', RelayApi.devices, { refreshInterval: 5000, revalidateOnFocus: true })
  const { data: jobData, error: jobError, mutate: mutateJobs } = useSWR('relay-jobs', RelayApi.jobs, { refreshInterval: 1500, revalidateOnFocus: true })
  const self = jobData?.self || devData?.self
  const isHost = self?.kind === 'host'
  const selfCaps: RelayCapability[] = (self?.capabilities || []) as RelayCapability[]
  const canInitiate = isHost || selfCaps.includes('initiate')
  const canControl = isHost || selfCaps.includes('control')
  const devices = devData?.items || []
  const jobs = jobData?.items || []
  const receivers = devices.filter(d => d.capabilities.includes('receive'))
  const caps = devData?.capabilities || ['view', 'initiate', 'receive', 'control', 'preview']

  async function run(key: string, work: () => Promise<unknown>) {
    if (busy) return
    setBusy(key)
    try { await work() }
    catch (e) { toast(errorText(e), 'error') }
    finally { setBusy('') }
  }
  const createJob = () => {
    if (!title.trim() && !prompt.trim()) { toast('写一下要电脑做什么', 'error'); return }
    void run('create', async () => {
      await RelayApi.create({ title: title.trim() || prompt.trim().slice(0, 30), prompt: prompt.trim(), executor, clientRequestId: requestId })
      setTitle(''); setPrompt(''); setRequestId(newReqId())
      await mutateJobs()
      toast('已发起接力，等待电脑接单执行', 'ok')
    })
  }
  const control = (job: RelayJob, action: 'pause' | 'resume' | 'stop') => {
    void run(`${action}:${job.id}`, async () => {
      const r = await RelayApi.control(job.id, action)
      await mutateJobs()
      const p = r.job.pendingControl
      if (p) toast(`已请求${p.action === 'stop' ? '停止' : p.action === 'pause' ? '暂停' : '继续'}；等待执行端回执，收到回执前显示「待确认」`, 'ok')
    })
  }
  const toggleCap = (d: RelayDevice, cap: RelayCapability) => {
    if (!isHost) { toast('只有这台电脑（主机）可以修改设备能力授权', 'error'); return }
    const next = d.capabilities.includes(cap) ? d.capabilities.filter(c => c !== cap) : [...d.capabilities, cap]
    void run(`cap:${d.id}:${cap}`, async () => {
      await RelayApi.setCapabilities(d.id, next)
      await mutateDevices()
      toast(`已更新「${d.name}」能力`, 'ok')
    })
  }
  const revoke = (d: RelayDevice) => {
    if (!isHost) { toast('只有这台电脑（主机）可以撤权设备', 'error'); return }
    if (!window.confirm(`撤销设备「${d.name}」？\n撤权后它不能再派发或控制接力任务，立即生效。`)) return
    void run(`revoke:${d.id}`, async () => {
      await RelayApi.revokeDevice(d.id)
      await Promise.all([mutateDevices(), mutateJobs()])
      toast('设备已撤权', 'ok')
    })
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-5 space-y-4">
        <PageHeader title="多端接力" description="手机发起 → 电脑执行 → 手机暂停 / 停止 / 看预览。" />
        <p className="text-xs text-pi-dim leading-relaxed">
          授权设备的能力清单由这台电脑（主机）管理；设备撤权后立即不能再派发或控制。暂停、停止、继续都会先显示<strong className="text-pi-text">待确认</strong>，
          <strong className="text-pi-text">只有收到执行端回执才显示已停止 / 已暂停</strong>；执行端离线时保持待确认。重连、重复提交或重复接单不会重复启动任务。
        </p>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-4">
          <div className="space-y-4 min-w-0">
            <section className="panel p-4 space-y-3" aria-label="发起接力">
              <h2 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5"><Send size={15} aria-hidden="true" />发起一个接力任务</h2>
              {!canInitiate && <p role="alert" className="text-xs text-pi-danger">当前设备没有「发起」能力；请在电脑主机上打开本页，在右侧设备清单里勾选「发起」。</p>}
              <div className="flex flex-wrap gap-2">
                <input className="input-pi min-h-11 text-sm flex-1 min-w-[200px]" aria-label="接力任务标题" placeholder="标题（可选，如：剪 30 秒预告）" value={title} onChange={e => setTitle(e.target.value)} maxLength={120} disabled={!canInitiate} />
                <select className="input-pi min-h-11 text-sm" aria-label="执行端" value={executor} onChange={e => setExecutor(e.target.value)} disabled={!canInitiate}>
                  <option value="host">这台电脑（执行端）</option>
                  {receivers.map(d => <option key={d.id} value={d.id}>{d.name}（接收执行）</option>)}
                </select>
              </div>
              <textarea className="input-pi w-full min-h-24 text-sm" aria-label="要电脑做的事" placeholder="要电脑做什么？例如：把昨天的素材剪成 30 秒预告，保留开场字幕。" value={prompt} onChange={e => setPrompt(e.target.value)} maxLength={4000} disabled={!canInitiate} />
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="btn-primary min-h-11 px-4 text-sm inline-flex items-center gap-1.5" disabled={!!busy || !canInitiate || !prompt.trim()} onClick={createJob}><Send size={14} aria-hidden="true" />{busy === 'create' ? '发起中…' : '发起接力'}</button>
                <span className="text-[11px] text-pi-dim2">重试会复用同一请求编号，不会重复启动；执行端需有「接收执行」能力。</span>
              </div>
            </section>

            {jobError && <p role="alert" className="panel p-3 text-sm text-pi-danger">任务读取失败：{errorText(jobError)}</p>}
            <section className="space-y-2" aria-label="接力任务列表">
              <h2 className="text-sm font-semibold text-pi-text">接力任务 <span className="text-pi-dim2 font-normal text-xs">（每 1.5 秒同步进度；新的在前）</span></h2>
              {!jobData && !jobError && <p className="text-xs text-pi-dim2">正在读取…</p>}
              {jobData && jobs.length === 0 && <p className="panel p-4 text-sm text-pi-dim2">还没有接力任务。手机或电脑都可以在这里发起，由这台电脑或已授权接收执行的设备来做。</p>}
              <ul className="space-y-2">
                {jobs.map(job => {
                  const isInitiator = self && self.kind === job.initiator.kind && self.id === job.initiator.id
                  const pending = !!job.pendingControl
                  const terminal = TERMINAL.has(job.status)
                  const pct = Math.max(0, Math.min(100, Number(job.progress?.percent) || 0))
                  const canPress = canControl && !pending && !terminal && (isInitiator || isHost || selfCaps.includes('control'))
                  const previewUrl = job.preview?.url && job.preview.url.startsWith('/api/ws/file') ? withFileToken(job.preview.url) : ''
                  return <li key={job.id} className="panel p-4 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-pi-text break-words">{job.title}</h3>
                        <p className="text-[11px] text-pi-dim2 mt-0.5 break-all">{job.initiator.name} → {job.executorName} · 发起于 {fmt(job.createdAt)} · {job.id}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[11px] px-2 py-0.5 rounded-pi-pill border ${terminal ? (job.status === 'completed' ? 'border-pi-success/50 text-pi-success' : 'border-pi-border text-pi-dim') : 'border-pi-accent/40 text-pi-text'}`}>{STATUS_LABELS[job.displayStatus] || job.displayStatus}</span>
                        {!job.executorOnline && job.executor !== 'host' && <span className="text-[11px] text-pi-warning inline-flex items-center gap-1"><WifiOff size={12} aria-hidden="true" />执行端离线</span>}
                      </div>
                    </div>
                    <p className="text-xs text-pi-dim whitespace-pre-wrap break-words">{job.prompt}</p>
                    <div>
                      <div className="h-1.5 w-full rounded overflow-hidden bg-pi-bg2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="任务进度">
                        <div className="h-full bg-pi-accent transition-[width] duration-500" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-[11px] text-pi-dim2 mt-1 break-words">{pct}% · {job.progress?.message || '等待执行端接单'}{job.progress?.updatedAt ? ` · ${fmt(job.progress.updatedAt)}` : ''}</p>
                    </div>
                    {pending && <div role="status" className="rounded-pi-md border border-pi-warning/50 bg-pi-warning-soft/20 p-2.5 text-xs text-pi-text">
                      <strong>{pendingLabel(job)}</strong>
                      {job.pendingControl?.requestedAt ? <span className="text-pi-dim2"> · 请求于 {fmt(job.pendingControl.requestedAt)}</span> : null}
                      <p className="text-pi-dim2 mt-0.5">收到执行端回执前，不会显示为已停止 / 已暂停；执行端离线时会一直保持待确认。</p>
                    </div>}
                    {job.preview?.text && <div className="rounded-pi-md border border-pi-border-soft p-2.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-pi-dim2"><span>最新预览回执</span>{job.preview.at && <span>{fmt(job.preview.at)}</span>}
                        {previewUrl && <a className="btn-ghost min-h-8 px-2 text-xs inline-flex items-center gap-1" href={previewUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={12} aria-hidden="true" />打开预览</a>}
                      </div>
                      <p className="text-pi-text mt-1 whitespace-pre-wrap break-words">{job.preview.text}</p>
                    </div>}
                    {job.error && <p className="text-xs text-pi-danger break-words" role="alert">{job.error}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      {canPress && job.status === 'running' && <button type="button" className="btn-ghost min-h-10 px-3 text-xs inline-flex items-center gap-1" disabled={!!busy} onClick={() => control(job, 'pause')}><Pause size={13} aria-hidden="true" />暂停</button>}
                      {canPress && job.status === 'paused' && <button type="button" className="btn-ghost min-h-10 px-3 text-xs inline-flex items-center gap-1" disabled={!!busy} onClick={() => control(job, 'resume')}><RotateCcw size={13} aria-hidden="true" />继续</button>}
                      {canPress && ['queued', 'running', 'paused'].includes(job.status) && <button type="button" className="btn-ghost min-h-10 px-3 text-xs inline-flex items-center gap-1 text-pi-danger" disabled={!!busy} onClick={() => control(job, 'stop')}><Square size={12} aria-hidden="true" />停止</button>}
                      {pending && <span className="text-[11px] text-pi-dim2">等待执行端回执…</span>}
                      {!canControl && !terminal && <span className="text-[11px] text-pi-dim2">当前设备没有「控制」能力，不能暂停 / 停止</span>}
                      {(job.sessionId || job.runId) && <span className="text-[11px] text-pi-dim2 ml-auto break-all">会话 {job.sessionId || '—'}{job.runId ? ` · run ${job.runId}` : ''}</span>}
                    </div>
                  </li>
                })}
              </ul>
            </section>
          </div>

          <aside className="space-y-4 min-w-0">
            <section className="panel p-4 space-y-3" aria-label="设备与能力授权">
              <h2 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5"><ShieldCheck size={15} aria-hidden="true" />授权设备能力清单</h2>
              {self && <p className="text-[11px] text-pi-dim2">当前身份：{isHost ? '这台电脑（主机）' : `设备「${self.name}」`}{!isHost ? ' · 只能查看自己的授权' : ' · 可修改下方设备能力与撤权'}</p>}
              {devError && <p role="alert" className="text-xs text-pi-danger">设备读取失败：{errorText(devError)}</p>}
              <div className="rounded-pi-md border border-pi-border-soft p-2.5 text-sm">
                <div className="flex items-center gap-2"><Monitor size={15} aria-hidden="true" /><strong className="text-pi-text">这台电脑</strong><span className="text-[11px] text-pi-dim2">主机 · 执行端</span></div>
                <div className="flex flex-wrap gap-1 mt-1.5">{caps.map(c => <span key={c} className="text-[10px] px-1.5 py-0.5 rounded-pi-pill border border-pi-border text-pi-dim">{CAP_LABELS[c] || c}</span>)}</div>
              </div>
              <ul className="space-y-2">
                {devices.map(d => <li key={d.id} className="rounded-pi-md border border-pi-border-soft p-2.5 text-sm space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Smartphone size={14} aria-hidden="true" />
                    <strong className="text-pi-text break-words">{d.name || '未命名设备'}</strong>
                    <span className={`text-[10px] ${d.online ? 'text-pi-success' : 'text-pi-dim2'}`}>{d.online ? '在线' : '离线/未上报'}</span>
                    {isHost && <button type="button" className="btn-ghost min-h-8 px-2 text-xs text-pi-dim ml-auto inline-flex items-center gap-1" disabled={!!busy} onClick={() => revoke(d)}><Trash2 size={12} aria-hidden="true" />撤权</button>}
                  </div>
                  <p className="text-[10px] text-pi-dim2 break-all">{d.id}{d.lastSeenAt ? ` · 最近 ${fmt(d.lastSeenAt)}` : ''}</p>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${d.name || d.id} 的能力`}>
                    {(caps as RelayCapability[]).map(cap => {
                      const on = d.capabilities.includes(cap)
                      const chip = <span>{CAP_LABELS[cap] || cap}</span>
                      return isHost
                        ? <button key={cap} type="button" aria-pressed={on} disabled={!!busy} onClick={() => toggleCap(d, cap)} className={`text-[11px] min-h-9 px-2 rounded-pi-pill border ${on ? 'bg-pi-accent text-pi-on-accent border-pi-accent' : 'border-pi-border-soft text-pi-dim'}`}>{chip}{on ? ' ✓' : ''}</button>
                        : <span key={cap} className={`text-[11px] px-2 py-0.5 rounded-pi-pill border ${on ? 'border-pi-accent/50 text-pi-text' : 'border-pi-border-soft text-pi-dim2'}`}>{chip}{on ? ' ✓' : ''}</span>
                    })}
                  </div>
                  {isHost && <p className="text-[10px] text-pi-dim2">「接收执行」= 可接手机发来的任务；「控制」= 可暂停/停止；撤权后立即不能派发。</p>}
                </li>)}
                {devDevicesEmpty(devData, devError) && <li className="text-xs text-pi-dim2">还没有已配对设备。在「系统 → 扫码配对」里让手机加入后，会出现在这里。</li>}
              </ul>
            </section>

            <section className="panel p-4 space-y-2 text-xs text-pi-dim" aria-label="多端接力说明">
              <h3 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5"><Play size={14} aria-hidden="true" />接力规则</h3>
              <ul className="space-y-1 list-disc pl-4">
                <li><strong className="text-pi-text">手机发起</strong>：手机（设备令牌）提交标题和任务内容，执行端默认是这台电脑。</li>
                <li><strong className="text-pi-text">电脑执行</strong>：电脑主机在服务端启动一个真实会话/运行，手机可轮询进度与最新预览；电脑页面上也能打开同一任务。</li>
                <li><strong className="text-pi-text">手机控制</strong>：暂停 / 继续 / 停止先进入待确认；执行端离线时保持待确认，不显示已停止。</li>
                <li><strong className="text-pi-text">重连不重复</strong>：同一请求编号只建一次任务；任务已接单后重复轮询或重连只同步，不会再启动一份。</li>
                <li><strong className="text-pi-text">撤权即断</strong>：设备撤权或失去相应能力后，不能再派发/控制；排队任务取消，运行中的任务停止。</li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}

function devDevicesEmpty(devData: any, devError: any) {
  return devData && !devError && Array.isArray(devData.items) && devData.items.length === 0
}
