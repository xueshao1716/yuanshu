import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'
import { useApp } from '../../store'
import { api } from '../../api'

// 2026-11-20 手机端新版本提醒：UpdateNotice 只管电脑上的代码，APK 有没有新版 App 自己不知道。
// 只在元枢安卓 App 里出现（有 window.YuanshuUpdate）；版本比对用电脑「安装包」目录里最新的 APK。
type UpdateBridge = { version: () => string; install: () => void; installVersion?: (version: string) => void }
type Latest = { ok: boolean; workbenchVersion?: string; notify?: string; android: { version: string; size: number } | null }
type Progress = { state: 'downloading' | 'installing' | 'failed'; percent: number; error: string }

const DISMISSED_KEY = 'yuanshu_apk_dismissed_version'
// 2026-11-23 更新太勤有人嫌烦：只有中间夹着「大更新」（服务端 notify）才弹窗；
// 小版本不弹，只告诉「更多」菜单有新版（事件 yuanshu-apk-available），用户想装自己点（事件 yuanshu-apk-show）
export const APK_AVAILABLE_EVENT = 'yuanshu-apk-available'
export const APK_SHOW_EVENT = 'yuanshu-apk-show'
let available = ''
export const availableApk = () => available
const bridge = () => (globalThis as { YuanshuUpdate?: UpdateBridge }).YuanshuUpdate
const validVersion = (v: unknown): v is string => typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v)
function markAvailable(version: string) {
  available = version
  window.dispatchEvent(new CustomEvent(APK_AVAILABLE_EVENT, { detail: version }))
}

export function newerVersion(a: string, b: string): boolean {
  const pa = a.split('.').map(n => Number(n) || 0), pb = b.split('.').map(n => Number(n) || 0)
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0)
  return false
}

export default function AppUpdateNotice() {
  const { authed, token } = useApp()
  const [latest, setLatest] = useState<{ version: string; size: number; versions: string } | null>(null)
  const [progress, setProgress] = useState<Progress | null>(null)
  const request = useRef(0)
  const manualPending = useRef(false)
  const [message, setMessage] = useState('')
  const check = useCallback(async (manual = false) => {
    const b = bridge()
    if (!authed || !b || (!manual && manualPending.current)) return
    const id = ++request.current
    manualPending.current = manual
    if (manual) { setMessage('正在检查更新…'); setProgress(null) }
    try {
      const r = await api<Latest>('/api/app/latest', { cache: 'no-store', timeoutMs: 15000 })
      if (id !== request.current) return
      const mine = b.version()
      if (!validVersion(mine) || r?.ok !== true || (r.android !== null &&
        (!validVersion(r.android?.version) || !Number.isSafeInteger(r.android.size) || r.android.size <= 0))) {
        throw new Error('版本信息不完整')
      }
      // 旧工作台没有 workbenchVersion。notify 是提醒阈值，不能代替工作台版本或可下载版本。
      const workbench = validVersion(r.workbenchVersion) ? r.workbenchVersion : ''
      const versions = '手机 v' + mine + (r.android ? ' · 正式包 v' + r.android.version : '') +
        ' · 工作台' + (workbench ? ' v' + workbench : '版本未知')
      if (!r.android || !newerVersion(r.android.version, mine)) {
        markAvailable('')
        const reason = !r.android ? '服务器暂无安装包'
          : newerVersion(mine, r.android.version) ? '手机版本高于已发布的正式包，无需降级'
          : !workbench ? '手机与正式包版本一致'
          : newerVersion(workbench, mine) ? '工作台已更新，尚无对应的手机安装包'
          : '手机已是最新正式版'
        setMessage(old => manual || old ? reason + '。' + versions : '')
        return setLatest(null)
      }
      markAvailable(r.android.version)
      setMessage('')
      const next = { ...r.android, versions }
      if (manual) return setLatest(next)
      setLatest(old => old?.version === next.version ? old : null)
      if (!r.notify || !newerVersion(r.notify, mine)) return // 小更新：不打扰
      let dismissed = ''
      try { dismissed = localStorage.getItem(DISMISSED_KEY) || '' } catch {}
      if (dismissed !== r.android.version) setLatest(next)
    } catch (error) {
      if (id !== request.current) return
      markAvailable('')
      setLatest(null)
      const reason = (error as { status?: number })?.status === 503
        ? '检查失败，工作台暂时无法读取手机更新源。' : '检查失败，请确认工作台连接和版本信息后重试。'
      setMessage(old => manual || old ? reason : '')
    } finally {
      if (id === request.current) manualPending.current = false
    }
  }, [authed])

  useEffect(() => {
    setMessage(''); setLatest(null); setProgress(null)
    void check()
    // 切回前台再查一次：装完新版回来、或我刚放了新包
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      setProgress(p => p?.state === 'installing' ? null : p)
      void check()
    }
    document.addEventListener('visibilitychange', onVisible)
    const onProgress = (e: Event) => setProgress((e as CustomEvent<Progress>).detail)
    window.addEventListener('yuanshu-update', onProgress)
    // 「更多」菜单里点了「安装新版」：不管大小更新都直接弹出来
    const onShow = () => { void check(true) }
    window.addEventListener(APK_SHOW_EVENT, onShow)
    return () => {
      request.current++
      manualPending.current = false
      markAvailable('')
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('yuanshu-update', onProgress)
      window.removeEventListener(APK_SHOW_EVENT, onShow)
    }
  }, [check, token])

  if (!authed) return null
  if (message) return <section role="status" className="fixed z-[var(--pi-z-modal)] left-4 right-4 bottom-4 bg-pi-bg1 border border-pi-border rounded-pi-lg p-4 flex items-center justify-between">
    <span>{message}</span><button className="btn-tool min-h-11 px-3" onClick={() => {
      if (manualPending.current) { request.current++; manualPending.current = false }
      setMessage('')
    }}>关闭</button>
  </section>
  if (!latest) return null
  const later = () => { try { localStorage.setItem(DISMISSED_KEY, latest.version) } catch {}; setLatest(null) }
  const busy = progress?.state === 'downloading' || progress?.state === 'installing'
  return (
    <section role="dialog" aria-label="手机端有新版本" className="fixed z-[var(--pi-z-modal)] left-4 right-4 bottom-4 rounded-pi-lg border border-pi-accent/35 bg-pi-bg1 shadow-2xl p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-full bg-pi-accent/15 text-pi-accent p-2"><Download className="w-4 h-4" aria-hidden="true" /></div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-pi-text">元枢 App 有新版本 v{latest.version}</h2>
            <button type="button" className="btn-tool !p-1 min-h-11 min-w-11" onClick={later} aria-label="稍后"><X className="w-4 h-4" /></button>
          </div>
          <p className="mt-1 text-xs text-pi-dim">{latest.versions} · 安装包 {(latest.size / 1048576).toFixed(1)} MB，从你的电脑下载</p>
          <div className="mt-3 flex items-center gap-2">
            <button type="button" className="btn-primary text-sm px-4 min-h-11" disabled={busy} onClick={() => {
              setProgress(null)
              const b = bridge()
              if (b?.installVersion) b.installVersion(latest.version)
              else b?.install()
            }}>
              {progress?.state === 'downloading' ? `下载中 ${progress.percent}%` : progress?.state === 'installing' ? '请在系统安装界面确认' : '下载并安装'}
            </button>
            <button type="button" className="btn-tool text-sm px-3 min-h-11" disabled={busy} onClick={later}>这版不提醒</button>
          </div>
          {progress?.state === 'failed' && <p className="mt-2 text-xs text-pi-danger" role="status">{progress.error}</p>}
        </div>
      </div>
    </section>
  )
}
