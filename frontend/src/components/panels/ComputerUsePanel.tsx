import ThemedSelect from '../ThemedSelect'
import { useEffect, useRef, useState } from 'react'
import useSWR from 'swr'
import { Monitor, Square } from 'lucide-react'
import { api, ConfirmApi, SessionsApi } from '../../api'
import SectionHeader from '../SectionHeader'
import { useApp } from '../../store'

type Status = {
  supported: boolean; enabled: boolean; busy: boolean
  appApproval?: boolean; apps?: { process: string; name: string; approvedAt: number }[]
  grant: { scope?: 'desktop'; sessionId: string; trust?: boolean; coordinates?: boolean; fullScreen?: boolean; dryRun?: boolean; expiresAt: number } | null
  pending: { id: string; sessionId: string; reason: string }[]
}

type Live = {
  ok: boolean; error?: string; title?: string; width?: number; height?: number
  at?: number; ageMs?: number; fresh?: boolean; foreground?: boolean; fullScreen?: boolean; image?: string
}

export default function ComputerUsePanel() {
  // Keep one visible permission concept: a time-limited desktop session.
  // The observation target is chosen at observe time (default: foreground window),
  // never bound to the grant.
  const { selectSession, currentSessionId } = useApp()
  const { data: status, error: statusError, mutate } = useSWR<Status>('computer-status', () => api('/api/computer/status'), {
    refreshInterval: data => data?.enabled ? 2000 : 0, revalidateOnFocus: true, shouldRetryOnError: false,
  })
  const [sessions, setSessions] = useState<{ id: string; name?: string }[]>([])
  const [sessionId, setSessionId] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [stopping, setStopping] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [minutes, setMinutes] = useState(30)
  const [trust, setTrust] = useState(false)
  const [coordinates, setCoordinates] = useState(false)
  const [fullScreen, setFullScreen] = useState(false)
  const [dryRun, setDryRun] = useState(false)
  const [liveOpen, setLiveOpen] = useState(false)
  const [live, setLive] = useState<Live | null>(null)
  const [liveError, setLiveError] = useState('')
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])

  async function perform(work: () => Promise<void>) {
    if (busy) return
    setBusy(true); setError(''); setMessage('')
    try { await work() }
    catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : '请求失败，请重试') }
    finally { if (mounted.current) { setBusy(false); void mutate() } }
  }
  async function loadSessions() {
    const chats = await SessionsApi.list()
    if (!mounted.current) return
    setSessions(chats.sessions)
    // 2026-12-15：默认就选好当前会话。授权不再绑窗口，观察哪个窗口在 observe 时决定。
    setSessionId(prev => prev || (
      (currentSessionId && chats.sessions.some(s => s.id === currentSessionId)) ? currentSessionId
        : (chats.sessions[0]?.id || '')
    ))
    setLoaded(true)
  }
  // 进页面自动读会话，不用先点按钮
  useEffect(() => {
    if (!loaded && status?.supported && !status?.enabled) void perform(loadSessions)
  }, [status?.supported, status?.enabled, loaded])
  async function grant() {
    await api('/api/computer/grant', { method: 'POST', body: { sessionId, minutes, trust, coordinates, fullScreen, dryRun } })
    if (mounted.current) setMessage(
      (dryRun ? '本次桌面操作为试运行（dry-run）：只预览将执行的动作，不真正点击/输入；随时可以立即停止，连按两次 Esc 也可急停。'
        : trust && coordinates ? '本次桌面操作已授权，点击/输入与坐标操作都不再逐步确认；观察哪个窗口在 observe 时决定（默认前台窗口）；随时可以立即停止，连按两次 Esc 也可急停。'
        : trust ? '本次桌面操作已授权，点击和输入不再逐步确认；观察哪个窗口在 observe 时决定（默认前台窗口）；随时可以立即停止。'
          : coordinates ? '本次桌面操作已授权，坐标操作已允许（默认每步仍需确认）；观察哪个窗口在 observe 时决定（默认前台窗口）；随时可以立即停止。'
            : '本次桌面操作已授权，按控件树逐步确认；观察哪个窗口在 observe 时决定（默认前台窗口）；随时可以立即停止。')
        + (fullScreen ? ' 已允许全屏坐标（Drive 模式，可操作任意窗口；window:"screen"）。' : '')
    )
  }
  async function answer(session: string, id: string, allowed: boolean) {
    const result = await ConfirmApi.answer(session, id, allowed)
    if (!result.ok) throw new Error((result as { error?: string }).error || '确认已过期，请重新观察窗口')
  }
  async function stop() {
    setStopping(true); setError('')
    try {
      await api('/api/computer/stop', { method: 'POST' })
      if (mounted.current) { setMessage('已停止并撤销授权。已执行的操作不能自动撤销。'); void mutate() }
    } catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : '停止失败，请重试') }
    finally { if (mounted.current) setStopping(false) }
  }
  const active = status?.enabled && status.grant
  useEffect(() => {
    if (!liveOpen || !status?.enabled || !status.grant) { setLive(null); setLiveError(''); return }
    let cancelled = false
    const tick = async () => {
      try {
        const r = await api<Live>('/api/computer/live')
        if (!cancelled) { setLive(r); setLiveError('') }
      } catch (e) {
        if (!cancelled) setLiveError(e instanceof Error ? e.message : '读取实时画面失败')
      }
    }
    void tick()
    const timer = setInterval(() => { void tick() }, 1000)
    return () => { cancelled = true; clearInterval(timer) }
  }, [liveOpen, status?.enabled, status?.grant?.sessionId, status?.grant?.expiresAt])
  return (
    <section data-slot="computer-use" className="mb-8">
      <SectionHeader title="电脑操作（一次授权）" description={status?.appApproval
        ? '已开启应用级持久授权：先给一个本次桌面会话授权，每个新应用第一次观察时会单独弹「允许操作应用」卡，批准后长期记住（仅本机可批，可随时撤销）。观察哪个窗口在 observe 时决定；真正改变内容时只确认那一步。'
        : '只需开一个本次桌面授权：会话级授权覆盖整个桌面，不需要分别给元枢、应用或窗口开权限。观察哪个窗口在 observe 时决定（默认前台窗口，也可按标题/进程/列表 id 指定）；真正改变内容时只确认那一步。'} />
      <div className="panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-pi-text"><Monitor size={18} aria-hidden="true" />
            {statusError ? '本机连接不可用' : !status ? '读取状态…' : active ? '本次桌面授权已开' : '未授权 · 默认关闭'}
          </span>
          <button type="button" className="btn-ghost min-h-11 px-3 inline-flex items-center gap-2" disabled={stopping} onClick={stop}>
            <Square size={14} aria-hidden="true" />{stopping ? '正在停止…' : '立即停止'}
          </button>
        </div>
        <p className="text-sm leading-relaxed text-pi-dim">
              选好会话，点一次授权即可。默认按控件树操作，每步都要你确认；观察哪个窗口在 observe 时决定。授权期间连按两次 Esc 可立即急停。
          <details className="mt-2 text-xs">
            <summary className="cursor-pointer select-none text-pi-muted hover:text-pi-text">说明与限制</summary>
            <div className="mt-2 space-y-1 leading-relaxed">
              <p>这是一个限时的本次桌面授权，覆盖整个桌面，不拆成应用权限或窗口权限。支持桌面上可被 Windows 无障碍接口读取的应用（含浏览器与终端窗口）；凭据/密码、锁屏、安全中心、系统设置、任务管理器、注册表等安全界面仍会被拦截。</p>
              <p>读取到的屏幕文字与截图会进入所选会话，并可能发送给该会话使用的模型，请先关闭敏感内容。</p>
              <p>默认按控件树元素操作；模型观察时可以用截图看当前观察窗口（默认前台窗口，也可以在 observe 时指定标题/进程/id）。坐标点击/拖动/输入/按键默认关闭，勾选「允许坐标操作」后才可用（每步仍按下面的确认规则执行）。截图模式下无法自动识别密码框，请勿授权密码管理、银行或安全设置类窗口。</p>
              <p>「允许全屏坐标（Drive 模式）」默认关闭：勾选后模型可 observe mode:"screen" window:"screen" 获取整个虚拟桌面截图（坐标以虚拟桌面左上角为原点），点击/拖动/输入/按键可作用于任意窗口；每步仍按确认规则执行（免确认时先过快速风险判断），命中凭据/任务管理器/系统设置等高风险进程会被本机拒绝；全屏不提供控件树 elementId 操作。全屏画面包含整个桌面（可能含敏感内容），请慎用；停止授权即停。</p>
              <p>桌面驾驶（连续规划）：模型可调用 computer_use 的 drive 动作（goal，可选 window 指定窗口或 &quot;screen&quot;，maxSteps 默认 8、上限 30）。每步重新截屏交给当前会话的视觉模型（需模型支持图片输入），模型只输出一行命令，经确认/免确认+风险快判后执行，再截屏进入下一步；dry-run 授权下不执行；随时可停止或双 Esc；过程会多次调用模型，可能产生费用。</p>
              <p>语音驾驶（通话中）：在语音通话里说「帮我操作电脑…」时，通话模型可调用 computer_drive 开始同一套桌面驾驶——前提是本机已为当前会话授权并勾选「允许全屏坐标（Drive 模式）」和「免逐步确认（trust）」，否则会明确提示去授权中心。说「停 / 别动了」可调用 computer_stop；双 Esc 也可急停。语音规划仍由当前会话的视觉模型完成，每步风险快判照旧。</p>
              <p>勾选「只预览不执行（dry-run）」后，模型的动作只返回将执行什么（坐标/按键/控件），不会真正点击、输入或弹确认卡，适合先看计划；要真执行就取消勾选并重新授权。</p>
              <p>授权期间全局监听「连按两次 Esc」：无论当前焦点在哪个窗口，连按两次 Esc 都会立即撤销授权并中止正在进行的操作（同一个按键短时间连按两次才会触发）。</p>
              <p>授权期间会为观察过的窗口保留一份连续画面流（约 0.8 秒一帧，只抓该窗口区域）：页面可开「实时预览」；模型 observe screen 时若最新帧够新且窗口在前台会直接复用，少一次截图冷启动。授权停止/过期即停；画面只在本机预览，模型仍只在 observe 时取一帧。</p>
              <p>选「免逐步确认（trust）」时，真正的点击/输入/按键前还会先用辅助模型快判一次「是否可能不可逆」（发送、删除、支付、覆盖、卸载等）：判为危险会强制弹出单步确认卡；快判模型不可用或超时会按原规则直接执行（fail-open）。快判只发送动作类型、窗口标题和控件名，不外发输入的文字/按键内容。</p>
            </div>
          </details>
        </p>
        {active ? <div className="space-y-2 text-sm text-pi-text">
          <p className="break-words">授权范围：本次受控桌面会话（普通应用）</p>
          <p className="break-words">观察哪个窗口在 observe 时决定（默认前台窗口）；不需要另开窗口权限。</p>
          {active.dryRun && <p className="text-pi-accent">试运行（dry-run）：只预览、不执行；取消勾选并重新授权才会真正操作。</p>}
          <p>授权截至 {new Date(active.expiresAt).toLocaleTimeString()}，离开本页不会立即撤销。{active.trust ? '点击和输入不逐步确认。' : '点击和输入逐步确认（手机上也能批准）。'}{active.coordinates ? '坐标操作已允许（截图坐标）。' : '坐标操作未开启（点击/输入仍按控件树元素）。'}{active.fullScreen ? '全屏 Drive 已允许（可操作任意窗口）。' : ''} 连按两次 Esc 可立即急停。</p>
          <button type="button" className="btn-ghost min-h-11 px-3 inline-flex items-center" onClick={() => { selectSession(active.sessionId); location.hash = '#/chat' }}>回到操作会话</button>
          <div className="space-y-2 border-t border-pi-border-soft pt-3">
            <button type="button" className="btn-ghost min-h-11 px-3" onClick={() => setLiveOpen(v => !v)}>{liveOpen ? '关闭实时预览' : '实时预览（当前观察窗口）'}</button>
            {liveOpen && <div className="space-y-2">
              {liveError && <p role="alert" className="text-sm text-pi-danger break-words">{liveError}</p>}
              {live?.ok && live.image && <img src={live.image} alt="授权窗口实时画面" className="max-w-full rounded-pi-md border border-pi-border-soft" />}
              {live?.ok && <p className="text-xs text-pi-dim2 break-words">{live.title ? `窗口：${live.title} · ` : ''}{live.width}×{live.height} · {live.foreground ? '窗口在前台' : '窗口不在前台（模型观察时会回退到按需截图）'}{live.ageMs != null ? ` · 更新于 ${(Math.round(live.ageMs / 100) / 10).toFixed(1)} 秒前` : ''}{live.fresh === false ? '（画面已停止更新）' : ''}</p>}
              {live && !live.ok && <p className="text-xs text-pi-dim2 break-words">先让元枢 observe 一次窗口的 screen（mode:&quot;screen&quot;），实时画面会自动开始；停止授权即停。</p>}
            </div>}
          </div>
        </div> : <>
          {!loaded && <button type="button" className="btn-primary min-h-11 px-4" disabled={busy || !status?.supported || !!statusError} onClick={() => perform(loadSessions)}>
            {busy ? '正在读取会话…' : '读取可用会话'}
          </button>}
          {status && !status.supported && <p className="text-sm text-pi-dim">需要在 Windows 电脑上运行元枢，并保持桌面已登录。</p>}
          {loaded && <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-sm text-pi-text space-y-2">操作会话
                <ThemedSelect aria-label="操作会话" className="input-pi min-h-11 w-full min-w-0 block" value={sessionId} onChange={e => setSessionId(e.target.value)}>
                  <option value="">请选择会话</option>{sessions.map(s => <option key={s.id} value={s.id}>{s.name || s.id}</option>)}
                </ThemedSelect>
              </label>
            </div>
            {!sessions.length && <p className="text-sm text-pi-dim">请先创建一个聊天会话，再回来授权。</p>}
            <label className="inline-flex items-center gap-2 min-h-11 text-sm text-pi-text"><input type="checkbox" checked={coordinates} onChange={e => setCoordinates(e.target.checked)} />允许坐标操作（截图后按 x/y 点击、拖动、输入、按键）</label>
            <label className="inline-flex items-center gap-2 min-h-11 text-sm text-pi-text"><input type="checkbox" checked={fullScreen} onChange={e => { const v = e.target.checked; setFullScreen(v); if (v) setCoordinates(true) }} />允许全屏坐标（Drive 模式：可操作任意窗口；window:&quot;screen&quot;；高风险，默认关闭）</label>
            <label className="inline-flex items-center gap-2 min-h-11 text-sm text-pi-text"><input type="checkbox" checked={dryRun} onChange={e => setDryRun(e.target.checked)} />只预览不执行（dry-run；不点击/不输入，只返回将执行的动作）</label>
            <details className="text-sm text-pi-text">
              <summary className="cursor-pointer select-none text-pi-muted hover:text-pi-text min-h-9 inline-flex items-center">更多选项（时长 · 是否逐步确认）</summary>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <label className="inline-flex items-center gap-2">时长
                  <ThemedSelect aria-label="授权时长" className="input-pi min-h-11" value={String(minutes)} onChange={e => setMinutes(Number(e.target.value))}>
                    {[10, 30, 60, 120].map(m => <option key={m} value={m}>{m} 分钟</option>)}
                  </ThemedSelect>
                </label>
                <label className="inline-flex items-center gap-2 min-h-11"><input type="checkbox" checked={trust} onChange={e => setTrust(e.target.checked)} />免逐步确认（点击/输入/坐标动作直接执行）</label>
              </div>
            </details>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn-primary min-h-11 px-4" disabled={busy || !sessionId} onClick={() => perform(grant)}>授权并开始（{minutes} 分钟）</button>
              <button type="button" className="btn-ghost min-h-11 px-3 text-xs" disabled={busy} onClick={() => perform(loadSessions)}>重新读取会话</button>
            </div>
          </div>}
        </>}
        {status?.pending.map(p => <div key={p.id} className="border-t border-pi-border-soft pt-4 space-y-3">
          <p className="font-medium text-sm text-pi-text">只确认这一步操作</p>
          <p className="text-sm text-pi-text whitespace-pre-wrap break-words">{p.reason}</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-ghost min-h-11 px-4" disabled={busy} onClick={() => perform(() => answer(p.sessionId, p.id, false))}>拒绝本次</button>
            <button type="button" className="btn-primary min-h-11 px-4" disabled={busy} onClick={() => perform(() => answer(p.sessionId, p.id, true))}>仅允许这一步</button>
          </div>
        </div>)}
        {status?.appApproval && <div className="border-t border-pi-border-soft pt-4 space-y-2">
          <p className="font-medium text-sm text-pi-text">应用级长期授权（已记住 {status.apps?.length || 0} 个）</p>
          {!status.apps?.length && <p className="text-xs text-pi-dim2">还没有长期允许的应用；第一次观察新应用并批准后会出现在这里。</p>}
          {!!status.apps?.length && <ul className="divide-y divide-pi-border-soft text-sm">
            {status.apps.map(a => <li key={a.process} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0 break-words">{a.name} <span className="text-pi-dim2 text-xs">（{a.process}）</span></span>
              <button type="button" className="btn-ghost min-h-11 px-3 text-xs flex-shrink-0" disabled={busy} onClick={() => perform(async () => {
                await api('/api/computer/apps/revoke', { method: 'POST', body: { process: a.process } })
                if (mounted.current) setMessage(`已撤销应用「${a.name}」的长期授权`)
              })}>撤销长期授权</button>
            </li>)}
          </ul>}
        </div>}
        {(error || statusError) && <p role="alert" className="text-sm text-pi-danger break-words">{error || statusError?.message}</p>}
        {message && <p role="status" className="text-sm text-pi-dim break-words">{message}</p>}
      </div>
    </section>
  )
}
