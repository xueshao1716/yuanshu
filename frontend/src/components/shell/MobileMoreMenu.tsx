import { useEffect, useRef, useState } from 'react'
import {
  Activity, Bot, Film, BrainCircuit, ClipboardCheck, Cpu, Factory, FolderKanban, GitCompare,
  Globe2, LayoutDashboard, LayoutGrid, UserRound, MonitorCog, PackageCheck, Layers, Palette, PanelRight, ShieldCheck, Sparkles, Workflow,
  TerminalSquare, X, Download, Target, ListTodo,
} from 'lucide-react'
import ProfileManager from '../onboarding/ProfileManager'
import { APK_AVAILABLE_EVENT, APK_SHOW_EVENT, availableApk } from './AppUpdateNotice'
import type { Route } from '../../hooks/useHashRoute'
import { ROUTE_LABELS, railOwner } from '../../nav'

export type UtilityPanelKey = 'workspace' | 'deliveries' | 'terminal' | 'activity' | 'tui' | 'inspect'

// 手机底部栏只有 对话/会话/资产/任务/更多，工作台、创作、能力只在这里能到，不能删。
// 但「改动验收」不再单列：它已并入工作台作为页内视图（#/review 仍是深链别名），
// 和「工作台」并列就是同一个页面出现两次。
const MORE_ROUTES: { route: Route; icon: typeof Sparkles; label: string }[] = [
  { route: 'soul', icon: Sparkles, label: ROUTE_LABELS.soul },
  { route: 'goals', icon: Target, label: ROUTE_LABELS.goals },
  { route: 'followups', icon: ListTodo, label: ROUTE_LABELS.followups },
  { route: 'sop', icon: Workflow, label: ROUTE_LABELS.sop },
  { route: 'aboutme', icon: UserRound, label: ROUTE_LABELS.aboutme },
  { route: 'grants', icon: ShieldCheck, label: ROUTE_LABELS.grants },
  { route: 'tv', icon: Film, label: ROUTE_LABELS.tv },
  { route: 'board', icon: LayoutDashboard, label: ROUTE_LABELS.board },
  { route: 'workshop', icon: Factory, label: ROUTE_LABELS.workshop },
  // 2026-11-19：对比台、自动补丁是独立页面，桌面有入口，手机以前到不了
  { route: 'canvas', icon: Workflow, label: ROUTE_LABELS.canvas },
  { route: 'models', icon: BrainCircuit, label: ROUTE_LABELS.models },
  { route: 'apps', icon: LayoutGrid, label: ROUTE_LABELS.apps },
  { route: 'engine', icon: Cpu, label: ROUTE_LABELS.engine },
  { route: 'agents', icon: Bot, label: ROUTE_LABELS.agents },
  { route: 'themes', icon: Palette, label: ROUTE_LABELS.themes },
  { route: 'gateway', icon: Layers, label: ROUTE_LABELS.gateway },
  { route: 'health', icon: Activity, label: ROUTE_LABELS.health },
  { route: 'autopatch', icon: GitCompare, label: ROUTE_LABELS.autopatch },
  { route: 'system', icon: MonitorCog, label: ROUTE_LABELS.system },
]

const PANEL_ACTIONS: { panel: UtilityPanelKey; icon: typeof Sparkles; label: string }[] = [
  { panel: 'inspect', icon: ClipboardCheck, label: '任务检查' },
  { panel: 'workspace', icon: FolderKanban, label: '工作空间' },
  { panel: 'deliveries', icon: PackageCheck, label: '交付物' },
  { panel: 'terminal', icon: TerminalSquare, label: '终端' },
  { panel: 'activity', icon: Activity, label: '活动' },
  { panel: 'tui', icon: PanelRight, label: 'TUI' },
]

const FOCUSABLE_SELECTOR = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function MobileMoreMenu({ open, onClose, route, nav, onOpenPanel, onOpenTheme, onLogout }: {
  open: boolean
  onClose: () => void
  route: Route
  nav: (route: Route) => void
  onOpenPanel: (panel: UtilityPanelKey) => void
  onOpenTheme: () => void
  onLogout: () => void
}) {
  const [accountsOpen, setAccountsOpen] = useState(false)
  const [apk, setApk] = useState(() => availableApk())
  useEffect(() => {
    const on = (e: Event) => setApk(String((e as CustomEvent).detail || ''))
    window.addEventListener(APK_AVAILABLE_EVENT, on)
    return () => window.removeEventListener(APK_AVAILABLE_EVENT, on)
  }, [])
  const sheetRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open || accountsOpen) return
    closeButtonRef.current?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab') return

      const focusable = [...(sheetRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? [])]
        .filter(element => !element.hasAttribute('disabled') && element.getAttribute('aria-hidden') !== 'true')
      if (focusable.length === 0) {
        e.preventDefault()
        return
      }

      const activeElement = document.activeElement
      if (e.shiftKey && (activeElement === focusable[0] || !sheetRef.current?.contains(activeElement))) {
        e.preventDefault()
        focusable[focusable.length - 1]?.focus()
      } else if (!e.shiftKey && (activeElement === focusable[focusable.length - 1] || !sheetRef.current?.contains(activeElement))) {
        e.preventDefault()
        focusable[0]?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose, accountsOpen])

  if (!open) return null
  // 2026-11-21 账号管理原来渲染在菜单的滚动区里：被带 transform 的面板和 overflow 裁掉，点了看不见。
  // 打开时换成只显示账号管理，关掉回到菜单。
  if (accountsOpen) return <ProfileManager open onClose={() => setAccountsOpen(false)} onLogout={onLogout} />

  const openRoute = (nextRoute: Route) => {
    onClose()
    if (nextRoute === 'themes') onOpenTheme()
    else nav(nextRoute)
  }

  return (
    <div className="fixed inset-0 z-[var(--pi-z-dialog)] flex items-end" role="presentation">
      <button className="absolute inset-0 bg-black/50" aria-label="关闭更多菜单" onClick={onClose} />
      <section
        ref={sheetRef}
        className="mobile-more-sheet relative w-full rounded-t-pi-xl border-t border-pi-border bg-pi-bg1 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-more-title"
      >
        <header className="flex min-h-12 items-center gap-3 border-b border-pi-border-soft px-4">
          <div>
            <h2 id="mobile-more-title" className="text-[15px] font-semibold text-pi-text">更多功能</h2>
            <p className="text-xs text-pi-dim">功能页面与辅助工具</p>
          </div>
          {/* 账号管理挪到标题栏（2026-11-19），功能格让给外部智能体，仍保持 4×4 */}
          <button className="mobile-more-action ml-auto !min-w-11 rounded-pi-md text-pi-dim hover:bg-pi-bg3 hover:text-pi-text" aria-label="账号管理" title="账号管理" onClick={() => setAccountsOpen(true)}>
            <UserRound className="h-[18px] w-[18px]" />
          </button>
          <button ref={closeButtonRef} className="mobile-more-action !min-w-11 rounded-pi-md text-pi-dim hover:bg-pi-bg3 hover:text-pi-text" aria-label="关闭更多菜单" onClick={onClose}>
            <X className="h-[18px] w-[18px]" />
          </button>
        </header>

        <div className="max-h-[min(68vh,560px)] overflow-y-auto px-4 py-3">
          <p className="mb-2 text-[11px] font-medium text-pi-dim">功能页面</p>
          <div className="grid grid-cols-4 gap-2">
            {MORE_ROUTES.map(item => (
              <button
                key={item.route}
                className={`mobile-more-action flex-col gap-1 rounded-pi-md px-1 text-xs ${railOwner(route) === item.route ? 'bg-pi-accent/10 text-pi-text' : 'text-pi-dim hover:bg-pi-bg3 hover:text-pi-text'}`}
                aria-current={railOwner(route) === item.route ? 'page' : undefined}
                onClick={() => openRoute(item.route)}
              >
                <item.icon className="h-5 w-5" strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="my-3 border-t border-pi-border-soft" />
          <p className="mb-2 text-[11px] font-medium text-pi-dim">辅助面板</p>
          <div className="grid grid-cols-2 gap-2">
            {PANEL_ACTIONS.map(item => (
              <button
                key={item.panel}
                className="mobile-more-action justify-start gap-2 rounded-pi-md bg-pi-bg2 px-3 text-xs text-pi-text hover:bg-pi-bg3"
                onClick={() => { onClose(); onOpenPanel(item.panel) }}
              >
                <item.icon className="h-[18px] w-[18px] text-pi-accent" strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="my-3 border-t border-pi-border-soft" />
          <p className="mb-2 text-[11px] font-medium text-pi-dim">账号</p>
          <button
            className="mobile-more-action w-full justify-start gap-2 rounded-pi-md bg-pi-bg2 px-3 text-xs text-pi-text hover:bg-pi-bg3"
            onClick={() => setAccountsOpen(true)}
          >
            <UserRound className="h-[18px] w-[18px] text-pi-accent" strokeWidth={1.8} />
            <span>账号管理</span>
            <span className="ml-auto text-pi-dim">切换 / 添加登录账号</span>
          </button>
          {/* 小版本不弹窗（2026-11-23），新版入口放这里 */}
          {apk && (
            <button
              className="mobile-more-action mt-2 w-full justify-start gap-2 rounded-pi-md bg-pi-bg2 px-3 text-xs text-pi-text hover:bg-pi-bg3"
              onClick={() => { onClose(); window.dispatchEvent(new CustomEvent(APK_SHOW_EVENT)) }}
            >
              <Download className="h-[18px] w-[18px] text-pi-accent" strokeWidth={1.8} />
              <span>安装新版 App</span>
              <span className="ml-auto text-pi-dim">v{apk}</span>
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
