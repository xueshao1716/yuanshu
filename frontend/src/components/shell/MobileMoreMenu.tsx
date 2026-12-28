import { useEffect, useRef, useState } from 'react'
import {
  Inbox, ChevronRight, Images, ListTodo, Activity, Bot, Film, BrainCircuit, ClipboardCheck, Cpu, Factory, FolderKanban,
  LayoutDashboard, LayoutGrid, UserRound, MonitorCog, PackageCheck, Layers, Palette, PanelRight, ShieldCheck, Sparkles, Workflow,
  TerminalSquare, X, Download, Target, RefreshCw, Database,
} from 'lucide-react'
import type { StudioNav } from '../../hooks/useStudioNav'
import ProfileManager from '../onboarding/ProfileManager'
import { PatchBadge } from '../../soul/usePatches'
import { APK_AVAILABLE_EVENT, APK_SHOW_EVENT, availableApk } from './AppUpdateNotice'
import type { Route } from '../../hooks/useHashRoute'
import { ROUTE_LABELS, groupRoutes, railOwner } from '../../nav'

export type UtilityPanelKey = 'workspace' | 'deliveries' | 'terminal' | 'activity' | 'tui' | 'inspect'

// 手机底部栏只有 首页/对话/工作台/更多，资产、任务和创作从这里进入。
// 但「改动验收」不再单列：它已并入工作台作为页内视图（#/review 仍是深链别名），
// 和「工作台」并列就是同一个页面出现两次。
const MORE_ROUTES: { route: Route; icon: typeof Sparkles; label: string }[] = [
  { route: 'soul', icon: Sparkles, label: ROUTE_LABELS.soul },
  { route: 'goals', icon: Target, label: ROUTE_LABELS.goals },
  { route: 'projects', icon: FolderKanban, label: ROUTE_LABELS.projects },
  { route: 'relay', icon: RefreshCw, label: ROUTE_LABELS.relay },
  { route: 'guard', icon: Database, label: ROUTE_LABELS.guard },
  { route: 'autonomy', icon: ShieldCheck, label: ROUTE_LABELS.autonomy },
  { route: 'sop', icon: Workflow, label: ROUTE_LABELS.sop },
  { route: 'aboutme', icon: UserRound, label: ROUTE_LABELS.aboutme },
  { route: 'grants', icon: ShieldCheck, label: ROUTE_LABELS.grants },
  { route: 'tv', icon: Film, label: ROUTE_LABELS.tv },
  { route: 'assets', icon: Images, label: ROUTE_LABELS.assets },
  { route: 'tasks', icon: ListTodo, label: ROUTE_LABELS.tasks },
  { route: 'board', icon: LayoutDashboard, label: ROUTE_LABELS.board },
  { route: 'workshop', icon: Factory, label: ROUTE_LABELS.workshop },
  { route: 'canvas', icon: Workflow, label: ROUTE_LABELS.canvas },
  { route: 'models', icon: BrainCircuit, label: ROUTE_LABELS.models },
  { route: 'assistant', icon: Bot, label: ROUTE_LABELS.assistant },
  { route: 'apps', icon: LayoutGrid, label: ROUTE_LABELS.apps },
  { route: 'engine', icon: Cpu, label: ROUTE_LABELS.engine },
  { route: 'agents', icon: Bot, label: ROUTE_LABELS.agents },
  { route: 'themes', icon: Palette, label: ROUTE_LABELS.themes },
  { route: 'gateway', icon: Layers, label: ROUTE_LABELS.gateway },
  { route: 'health', icon: Activity, label: ROUTE_LABELS.health },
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

export default function MobileMoreMenu({ dynamicUnread, onOpenDynamics, open, onClose, route, nav, onOpenPanel, onOpenTheme, onLogout, shortcuts }: {
  shortcuts?: StudioNav
  dynamicUnread: number
  onOpenDynamics: () => void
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

  const frequent: Route[] = shortcuts ? [...new Set<Route>(['workshop', 'assets', 'tasks', ...shortcuts.pins])].filter(r => r !== 'models') : []
  const recent = shortcuts?.recent.filter(r => !frequent.includes(r) && r !== 'models').slice(0, 3) || []
  const quick = (routes: Route[], label: string) => routes.length > 0 && <section className="mb-3">
    <h3 className="text-xs text-pi-dim px-2">{label}</h3>
    <div className="grid grid-cols-3">{routes.map(r =>
      <button key={r} className="mobile-more-action text-sm" onClick={() => openRoute(r)}>{ROUTE_LABELS[r]}</button>
    )}</div>
  </section>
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
          <h2 id="mobile-more-title" className="text-[15px] font-semibold text-pi-text">更多功能</h2>
          <button ref={closeButtonRef} className="mobile-more-action ml-auto !min-w-11 rounded-pi-md text-pi-dim hover:bg-pi-bg3 hover:text-pi-text" aria-label="关闭更多菜单" onClick={onClose}>
            <X className="h-[18px] w-[18px]" />
          </button>
        </header>

        <div className="max-h-[min(68vh,560px)] overflow-y-auto px-4 py-3">
          <button className="dynamic-entry" onClick={onOpenDynamics}>
            <Inbox size={22} aria-hidden/>
            <span>动态<small>电子狗、定时任务、出图和小语消息</small></span>
            {dynamicUnread > 0 && <b className="dynamic-badge">{dynamicUnread > 99 ? '99+' : dynamicUnread}</b>}
            <ChevronRight size={17} aria-hidden/>
          </button>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <button className="mobile-more-action gap-2 rounded-pi-md bg-pi-bg2 text-sm" onClick={() => setAccountsOpen(true)}>
              <UserRound size={17} />登录管理
            </button>
            <button className="mobile-more-action gap-2 rounded-pi-md bg-pi-bg2 text-sm" onClick={() => openRoute('models')}>
              <BrainCircuit size={17} />模型管理
            </button>
          </div>
          {quick(frequent, '常用')}
          {quick(recent, '最近使用')}
          {groupRoutes(MORE_ROUTES.filter(item => item.route !== 'models' && !frequent.includes(item.route))).map(group => (
            <section key={group.label} className="mb-3">
              <h3 className="px-2 pb-1 text-xs font-medium text-pi-dim">{group.label}</h3>
              <div className="grid grid-cols-2 gap-x-2">
                {group.items.map(item => (
                  <button
                    key={item.route}
                    className={`mobile-more-action !justify-start gap-2 rounded-pi-md px-2 text-sm ${railOwner(route) === item.route ? 'bg-pi-accent/10 text-pi-text' : 'text-pi-text hover:bg-pi-bg3'}`}
                    aria-current={railOwner(route) === item.route ? 'page' : undefined}
                    onClick={() => openRoute(item.route)}
                  >
                    <item.icon className="h-4 w-4 shrink-0 text-pi-dim" strokeWidth={1.8} />
                    <span>{item.label}</span>
                    {item.route === 'soul' && <PatchBadge />}
                  </button>
                ))}
              </div>
            </section>
          ))}

          <div className="my-3 border-t border-pi-border-soft" />
          <p className="px-2 pb-1 text-xs font-medium text-pi-dim">辅助面板</p>
          <div className="grid grid-cols-2 gap-x-2">
            {PANEL_ACTIONS.map(item => (
              <button
                key={item.panel}
                className="mobile-more-action !justify-start gap-2 rounded-pi-md px-2 text-sm text-pi-text hover:bg-pi-bg3"
                onClick={() => { onClose(); onOpenPanel(item.panel) }}
              >
                <item.icon className="h-4 w-4 shrink-0 text-pi-dim" strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* 小版本不弹窗（2026-11-23），新版入口放这里 */}
          {'YuanshuUpdate' in globalThis && (
            <button
              className="mobile-more-action mt-2 w-full justify-start gap-2 rounded-pi-md bg-pi-bg2 px-3 text-xs text-pi-text hover:bg-pi-bg3"
              onClick={() => { onClose(); window.dispatchEvent(new CustomEvent(APK_SHOW_EVENT)) }}
            >
              <Download className="h-[18px] w-[18px] text-pi-accent" strokeWidth={1.8} />
              {apk ? <span>安装新版 App</span> : <span>检查更新</span>}
              {apk && <span className="ml-auto text-pi-dim">v{apk}</span>}
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
