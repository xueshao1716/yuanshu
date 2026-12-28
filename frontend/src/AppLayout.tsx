import { useMemo, useSyncExternalStore } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { House } from 'lucide-react'
import { useHomeDecision } from './hooks/useHomePresence'
import { currentScene, observeScene } from './theme/scene'
import StudioHeader from './components/shell/StudioHeader'
import Home, { type Launch, type Draft } from './pages/Home'
import { Suspense, lazy, useCallback, useEffect, useRef, useState, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import { Bot, Puzzle, Film, MessagesSquare, BrainCircuit, Images, Clock4, Download, LayoutGrid, LayoutDashboard, Settings2, FolderKanban, PanelLeftOpen, Sparkles, Factory, MonitorCog, Cpu, Palette, Database, GitCompare, LogOut, Ellipsis, Globe2, ShieldCheck, Workflow, PenLine, LayoutTemplate, UserRound, Plug, Network, Activity, Target, ListTodo, RefreshCw } from 'lucide-react'
import { useApp } from './store'
import { useIsMobile } from './hooks/useIsMobile'
import { useHashRoute, PageErrorBoundary, type Route } from './hooks/useHashRoute'
import Login from './components/onboarding/Login'
import PendingCallout from './components/chat/PendingCallout'
import ProfileManager from './components/onboarding/ProfileManager'
import TitleBar from './components/shell/TitleBar'
import SetupWizard from './components/onboarding/SetupWizard'
import { KeysApi, SystemApi, getApiBase, getToken, streamNotifications } from './api'
import { armBrowserNotifications, notifyTaskDone } from './lib/notify'
import DynamicCenter from './components/DynamicCenter'
import { ackNativePush, clearNativePush, syncNativePush } from './lib/native-push'
import Sidebar from './components/shell/Sidebar'
import ChatArea from './components/chat/ChatArea'
import ThemeSwitcher from './components/shell/ThemeSwitcher'
import CommandPalette from './components/shell/CommandPalette'
import MobileMoreMenu, { type UtilityPanelKey } from './components/shell/MobileMoreMenu'
import DesktopMoreMenu from './components/shell/DesktopMoreMenu'
import UtilityPanel from './components/panels/UtilityPanel'
import { useStudioNav } from './hooks/useStudioNav'
import { RAIL_MORE, RAIL_PRIMARY, ROUTE_LABELS, STUDIO_PRIMARY, railOwner } from './nav'
import * as T from '@radix-ui/react-tooltip'
import { applyWallpaper, currentWallpaper } from './theme/wallpaper.mjs'
import { installVisualViewportHeight } from './lib/viewport'
import { useThemePreferences } from './hooks/useThemePreferences'
import { useThemeLiquidGlass } from './components/shell/LiquidGlass'
import BrandMark from './components/BrandMark'
import AssistCard from './components/assist/AssistCard'
import { closeAssist, isAssistOpen, markNativeConsumed, openAssist, subscribeAssist, takeNativePending } from './lib/assist-store.mjs'

// 页面 lazy（路线图：每路由 lazy + ErrorBoundary）
const ModelHub = lazy(() => import('./pages/ModelHub'))
const Assets = lazy(() => import('./pages/Assets'))
const Tasks = lazy(() => import('./pages/Tasks'))
const Apps = lazy(() => import('./pages/Apps'))
const EnginePage = lazy(() => import('./pages/Engine'))
const AssistantPage = lazy(() => import('./pages/Assistant'))
const BoardPage = lazy(() => import('./pages/Board'))
const SystemPage = lazy(() => import('./pages/System'))
// 2026-11-10：运行健康——机制新鲜度 / 退化自评 / 定时审计 / 自证与旁路，全部只读
const HealthPage = lazy(() => import('./pages/Health'))
const SopFlowsPage = lazy(() => import('./pages/SopFlows'))
const ExternalAgentsPage = lazy(() => import('./pages/ExternalAgents'))
const SoulPage = lazy(() => import('./pages/Soul'))
const GatewayPage = lazy(() => import('./pages/Gateway'))
const GrantsPage = lazy(() => import('./pages/Grants'))
// 2026-11-29：目标页——长期目标的完整时间线（每轮想了什么、选了哪个方案、跳过了什么）
const GoalsPage = lazy(() => import('./pages/Planning'))
const ProjectsPage = lazy(() => import('./pages/Projects'))
const RelayPage = lazy(() => import('./pages/Relay'))
const GuardPage = lazy(() => import('./pages/Guard'))
const AutonomyPage = lazy(() => import('./pages/Autonomy'))
function FollowupsPage() { return <GoalsPage followups /> }
const AboutMePage = lazy(() => import('./pages/AboutMe'))
const TvPage = lazy(() => import('./pages/Tv'))
const ThemesPage = lazy(() => import('./pages/Themes'))
const WorkshopPage = lazy(() => import('./pages/Workshop'))
const CanvasPage = lazy(() => import('./pages/Canvas'))
const TuiTerminal = lazy(() => import('./components/TuiTerminal'))
const WorkSpace = lazy(() => import('./components/Workspace'))
const Deliveries = lazy(() => import('./components/Deliveries'))
const TerminalPanel = lazy(() => import('./components/panels/TerminalPanel'))
const LazyModelManager = lazy(() => import('./components/models-ui/ModelManager'))
const ActivityFeed = lazy(() => import('./components/ActivityFeed'))
const TaskInspector = lazy(() => import('./components/TaskInspector'))

// 深链别名：#/review 渲染工作台并把视图预设为「改动验收」
function BoardReviewPage() {
  return <BoardPage initialView="review" />
}
function BoardTeamPage() {
  return <BoardPage initialView="team" />
}
// 会话库并入工作台；#/sessiondb 渲染工作台的「会话库」视图
function BoardSessionsPage() {
  return <BoardPage initialView="sessions" />
}
// 下载中心并入资产；灵感并入知识；MCP 并入能力（深链别名）
function AssetsDownloadsPage() {
  return <Assets initialView="downloads" />
}
function AppsLingxiPage() {
  return <Apps initialTab="lingxi" />
}
function EngineMcpPage() {
  return <EnginePage openMcp />
}
// 技能商店并入能力（2026-11-19）：#/plugins 落到能力页的「技能商店」分区
function EngineStorePage() {
  return <EnginePage initialTab="store" />
}

// 深链别名：#/story 渲染创作并把 tab 预设为「连续创作」
function WorkshopStoryPage() {
  return <WorkshopPage initialTab="story" />
}

type PageRoute = {
  route: Exclude<Route, 'chat'>
  icon: typeof MessagesSquare
  label: string
  Page: ComponentType<any>
  nav?: boolean
}

// 页面注册表是路由、页面渲染和桌面导航的单一来源；移动端导航是刻意不同的信息架构。
const PAGE_ROUTES: PageRoute[] = [
  { route: 'soul', icon: Sparkles, label: ROUTE_LABELS.soul, Page: SoulPage },
  { route: 'goals', icon: Target, label: ROUTE_LABELS.goals, Page: GoalsPage },
  { route: 'projects', icon: FolderKanban, label: ROUTE_LABELS.projects, Page: ProjectsPage },
  { route: 'relay', icon: RefreshCw, label: ROUTE_LABELS.relay, Page: RelayPage },
  { route: 'guard', icon: Database, label: ROUTE_LABELS.guard, Page: GuardPage },
  { route: 'autonomy', icon: ShieldCheck, label: ROUTE_LABELS.autonomy, Page: AutonomyPage },
  { route: 'sop', icon: Workflow, label: ROUTE_LABELS.sop, Page: SopFlowsPage },
  { route: 'followups', icon: ListTodo, label: ROUTE_LABELS.followups, Page: FollowupsPage, nav: false },
  { route: 'aboutme', icon: UserRound, label: ROUTE_LABELS.aboutme, Page: AboutMePage },
  { route: 'grants', icon: ShieldCheck, label: ROUTE_LABELS.grants, Page: GrantsPage },
  { route: 'tv', icon: Film, label: ROUTE_LABELS.tv, Page: TvPage },
  { route: 'board', icon: LayoutDashboard, label: ROUTE_LABELS.board, Page: BoardPage },
  { route: 'autopatch', icon: GitCompare, label: ROUTE_LABELS.autopatch, Page: SoulPage, nav: false },
  // 2026-10-27：接口台——入站事件 / 出站投递 / 在盯的事
  { route: 'gateway', icon: Network, label: ROUTE_LABELS.gateway, Page: GatewayPage },
  { route: 'plugins', icon: Puzzle, label: ROUTE_LABELS.plugins, Page: EngineStorePage, nav: false },
  // 改动验收已并入工作台（页内视图）。保留 review 路由作为深链别名，
  // 让 #/review、手机「更多」和聊天右栏的「打开验收」继续可用。
  { route: 'review', icon: GitCompare, label: ROUTE_LABELS.review, Page: BoardReviewPage },
  { route: 'team', icon: LayoutDashboard, label: ROUTE_LABELS.team, Page: BoardTeamPage, nav: false },
  { route: 'lingxi', icon: Sparkles, label: ROUTE_LABELS.lingxi, Page: AppsLingxiPage, nav: false },
  { route: 'workshop', icon: Factory, label: ROUTE_LABELS.workshop, Page: WorkshopPage },
  // 无限画布从创作页内 Tab 解耦为独立页面（可深链 #/canvas）；图标与命令面板一致。
  { route: 'canvas', icon: Workflow, label: ROUTE_LABELS.canvas, Page: CanvasPage },
  // 连续创作已并入创作（页内视图）。保留 story 路由作为深链别名，
  // 让 #/story 与既有收藏继续可用。
  { route: 'story', icon: Sparkles, label: ROUTE_LABELS.story, Page: WorkshopStoryPage },
  { route: 'models', icon: BrainCircuit, label: ROUTE_LABELS.models, Page: ModelHub, nav: false },
  { route: 'assets', icon: Images, label: ROUTE_LABELS.assets, Page: Assets },
  { route: 'tasks', icon: Clock4, label: ROUTE_LABELS.tasks, Page: Tasks },
  { route: 'downloads', icon: Download, label: ROUTE_LABELS.downloads, Page: AssetsDownloadsPage, nav: false },
  { route: 'apps', icon: LayoutGrid, label: ROUTE_LABELS.apps, Page: Apps },
  { route: 'engine', icon: Cpu, label: ROUTE_LABELS.engine, Page: EnginePage },
  { route: 'assistant', icon: Bot, label: ROUTE_LABELS.assistant, Page: AssistantPage },
  { route: 'agents', icon: Bot, label: ROUTE_LABELS.agents, Page: ExternalAgentsPage },
  { route: 'themes', icon: Palette, label: ROUTE_LABELS.themes, Page: ThemesPage, nav: false },
  { route: 'sessiondb', icon: Database, label: ROUTE_LABELS.sessiondb, Page: BoardSessionsPage, nav: false },
  { route: 'mcp', icon: Plug, label: ROUTE_LABELS.mcp, Page: EngineMcpPage, nav: false },
  { route: 'health', icon: Activity, label: ROUTE_LABELS.health, Page: HealthPage },
  { route: 'system', icon: MonitorCog, label: ROUTE_LABELS.system, Page: SystemPage },
]
const APP_ROUTES: Route[] = ['home', 'chat', ...PAGE_ROUTES.map(p => p.route)]
const PAGE_BY_ROUTE = Object.fromEntries(PAGE_ROUTES.map(p => [p.route, p])) as Record<string, PageRoute>
const railItem = (route: (typeof RAIL_PRIMARY)[number] | (typeof RAIL_MORE)[number]) => {
  if (route === 'chat') return { route: 'chat' as Route, icon: MessagesSquare, label: ROUTE_LABELS.chat }
  const page = PAGE_BY_ROUTE[route]
  return { route: route as Route, icon: page.icon, label: page.label }
}

function PageLoader() {
  // 路由懒加载的兜底（2026-09-16 视觉整理）：以前是一行居中的「加载中…」。
  // 文字闪一下不如用灰块把"这一页正在成型"先画出来——它发生在**任何**页面，
  // 包括连续创作（那条路径下用户最容易以为"我的故事没了"）。
  return (
    <div className="flex-1 min-w-0 p-6 space-y-4" role="status" aria-label="加载中">
      <div className="h-6 w-40 rounded-pi-sm bg-pi-bg2 animate-pulse" />
      <div className="h-24 rounded-pi-md bg-pi-bg2 animate-pulse" />
      <div className="grid grid-cols-2 gap-4">
        <div className="h-16 rounded-pi-md bg-pi-bg2 animate-pulse" />
        <div className="h-16 rounded-pi-md bg-pi-bg2 animate-pulse" />
      </div>
      <div className="h-4 w-1/2 rounded-pi-sm bg-pi-bg2 animate-pulse" />
    </div>
  )
}

// 元枢壳框架：顶部自绘标题栏（浏览器里渲染为 null 不占位）+ 内容区占满剩余高度
function ShellFrame({ children, mast, mobile }: { children: ReactNode; mast?: ReactNode; mobile?: boolean }) {
  if (mobile) return children
  return (
    <div className="min-h-[100dvh] h-full flex flex-col relative overflow-hidden">
      <TitleBar />
      {mast}
      <div key="body" className="flex-1 flex min-h-0">{children}</div>
    </div>
  )
}

function PageBody({ route }: { route: Route }) {
  const page = PAGE_ROUTES.find(p => p.route === route)
  if (page) {
    const Page = page.Page
    return <Page />
  }
  return null
}

function MobileLaunch() {
  return <div role="status" className="mobile-launch"><img src="/branding/yuanshu-mark.svg" alt=""/>元枢</div>
}

export default function AppLayout() {
  const { authed, token, login, logout, selectSession, currentSessionId } = useApp()
  const themeReady = useThemePreferences(authed)
  useThemeLiquidGlass()
  // 首启向导：服务端 .setup-pending 标记（新装生成令牌时落盘）或 ?setup=1 唤出。
  // 新装 + 本机直连：自动领取令牌登录，不让用户先输令牌；手机/远程仍走登录页，登录后进向导。
  const [setupPhase, setSetupPhase] = useState<'checking' | 'needed' | 'none'>('checking')
  const needsSetup = setupPhase === 'needed'
  useEffect(() => {
    let alive = true
    ;(async () => {
      let forced = false
      try { forced = new URLSearchParams(location.search).get('setup') === '1' } catch {}
      const { needsSetup: pending } = await SystemApi.setupStatus()
      if (!alive) return
      if (!pending && !forced) { setSetupPhase('none'); return }
      if (pending) {
        const tk = await SystemApi.setupClaim()
        if (tk && tk !== getToken()) { try { await login(tk) } catch {} }
      }
      if (alive) setSetupPhase('needed')
    })()
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const isMobile = useIsMobile()
  // 原生壳标记（2026-09-18，真机截图后加）：安卓 WebView/Tauri 边到边绘制时**不报**状态栏
  // 高度（env(safe-area-inset-top) 退化成 0），标题会压在时钟上。这里标出"我在壳里"，
  // 让 CSS 兜一个状态栏高度（见 styles.css 的 html[data-app-shell]）。
  useEffect(() => {
    try {
      const w = window as any
      const inShell = !!w.__TAURI__ || !!w.__TAURI_INTERNALS__ || !!w.Capacitor || !!w.YuanshuBridge
        || /Capacitor|Tauri/i.test(navigator.userAgent)
        || window.matchMedia('(display-mode: standalone)').matches
        || window.matchMedia('(display-mode: fullscreen)').matches
      if (inShell) document.documentElement.dataset.appShell = '1'
    } catch {}
  }, [])
  // 服务端主动通知（长任务做完 / 智能体主动汇报）：不依赖当前打开的会话，网页、桌面端、手机端都订阅
  const watchedSessionRef = useRef(currentSessionId)
  watchedSessionRef.current = currentSessionId
  useEffect(() => {
    if (!authed) return
    armBrowserNotifications()
    return streamNotifications(n => {
      ackNativePush(n.seq)
      if (n.replay) return
      const watching = n.kind === 'run' && document.visibilityState === 'visible' && n.sessionId === watchedSessionRef.current
      const target = n.workspace ? {workspace:n.workspace,id:n.id} : undefined
      window.dispatchEvent(new CustomEvent('yuanshu-dynamics-refresh',{detail:!watching && target ? n : null}))
      if (!watching) void notifyTaskDone(n.title, n.body, n.kind === 'run' ? n.key : n.id, target)
    })
  }, [authed, token])
  // 手机壳：把服务器地址+令牌交给原生前台服务，App 进后台后它继续收通知；退出登录即清除
  const pushArmedRef = useRef(false)
  useEffect(() => {
    if (authed && token) { pushArmedRef.current = true; syncNativePush(getApiBase() || window.location.origin, token) }
    else if (!authed && pushArmedRef.current) { pushArmedRef.current = false; clearNativePush() }
  }, [authed, token])
  // 助理唤起（2026-11-23 改为轻量卡片）：通知栏磁贴 / 桌面卡片 / 长按图标 / 系统助理
  // 都走 yuanshu-assist，弹底部卡片，不再强制切页。
  // 两条路都走：原生会推送派发（暖启动），页面也可能在冷启动时挂好后主动补拉一次
  // （takeNativePending，拿的是 Activity 里存着的意图）——后者才是磁贴冷启动可靠的路径。
  const [assistOpen, setAssistOpen] = useState(() => isAssistOpen())
  useEffect(() => {
    const un = subscribeAssist(setAssistOpen)
    const w = window as any
    const onAssist = () => { markNativeConsumed(); openAssist() }
    const onNewChat = () => {
      markNativeConsumed()
      if (!location.hash.startsWith('#/chat')) { location.hash = '#/chat'; setTimeout(() => window.dispatchEvent(new Event('yuanshu-new-chat-open')), 500) }
      else window.dispatchEvent(new Event('yuanshu-new-chat-open'))
    }
    // 原生「问小语」浮层点「打开元枢」：落到它那段会话上
    const openSession = (id: string) => {
      const go = () => window.dispatchEvent(new CustomEvent('yuanshu-open-session', { detail: { id } }))
      if (!location.hash.startsWith('#/chat')) { location.hash = '#/chat'; setTimeout(go, 500) } else go()
    }
    const runPending = (p: string) => {
      if (p === 'assist') openAssist()
      else if (p === 'new-chat') onNewChat()
      else if (p.startsWith('session:')) openSession(p.slice(8))
    }
    const onNativePending = () => { runPending(takeNativePending()); markNativeConsumed() }
    window.addEventListener('yuanshu-assist', onAssist)
    window.addEventListener('yuanshu-new-chat', onNewChat)
    window.addEventListener('yuanshu-native-pending', onNativePending)
    runPending(takeNativePending())
    // 页面已经挂好，原生可以停止重发了（派发先于挂载的那些已经落在上面补拉里）
    w.__ysAssistReady = true
    return () => {
      un()
      w.__ysAssistReady = false
      window.removeEventListener('yuanshu-assist', onAssist)
      window.removeEventListener('yuanshu-new-chat', onNewChat)
      window.removeEventListener('yuanshu-native-pending', onNativePending)
    }
  }, [])
  const [route, nav] = useHashRoute(APP_ROUTES)
  const scene = useSyncExternalStore(observeScene, currentScene)
  const studio = scene.mode === 'scene'
  const shortcuts = useStudioNav(route)
  const chatDrafts = useMemo(() => new Map<string, string>(), [token])
  const draft = useMemo<Draft>(() => ({ text: '' }), [token])
  const dynamicIdentity = useMemo(() => crypto.getRandomValues(new Uint32Array(2)).join('-'), [token])
  const launchRef = useRef<Launch | null>(null)
  useEffect(() => {
    launchRef.current = null
  }, [token])
  const decision = useHomeDecision(authed && (studio || route === 'home'))
  const pending = decision?.count ?? 0
  // 桌面会话栏折叠（08-26）：持久化到 localStorage
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('pi_sidebar_collapsed') === '1' } catch { return false }
  })
  const toggleSidebar = () => setSidebarCollapsed(v => {
    try { localStorage.setItem('pi_sidebar_collapsed', v ? '0' : '1') } catch {}
    return !v
  })
  const [mobilePanel, setMobilePanel] = useState<'chat' | UtilityPanelKey>('chat')
  useEffect(() => {
    if (route !== 'chat') setMobilePanel('chat')
  }, [route])
  const [desktopPanel, setDesktopPanel] = useState<'chat' | UtilityPanelKey>(() => {
    try {
      const saved = localStorage.getItem('pi_right_panel')
      if (!saved && studio && window.innerWidth >= 1180) return 'deliveries'
      if (saved && ['inspect', 'workspace', 'deliveries', 'terminal', 'activity', 'tui'].includes(saved)) return saved as UtilityPanelKey
    } catch {}
    return 'chat'
  })
  const rightPanel = isMobile ? mobilePanel : desktopPanel
  const setRightPanel = isMobile ? setMobilePanel : setDesktopPanel
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const [panelExpanded, setPanelExpanded] = useState(false)
  const [voiceViewOpen, setVoiceViewOpen] = useState(false)
  const [compactDesktop, setCompactDesktop] = useState(() => window.matchMedia('(max-width: 1179px)').matches)
  useEffect(() => {
    const query = window.matchMedia('(max-width: 1179px)')
    const update = () => setCompactDesktop(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  const sidebarAutoHidden = compactDesktop && rightPanel !== 'chat'
  const [accountsOpen, setAccountsOpen] = useState(false)
  const [modelOpen, setModelOpen] = useState(false)
  // 移动端：sessions 抽屉与统一“更多”菜单
  const [sessionsOpen, setSessionsOpen] = useState(false)
  const closeSessions = useCallback(() => setSessionsOpen(false), [])
  useEffect(closeSessions, [closeSessions, isMobile, route, voiceViewOpen, rightPanel, token])
  const openDynamics = useRef<(() => void) | null>(null)
  const [badge, setBadge] = useState({ identity: '', unread: 0 })
  const dynamicUnread = badge.identity === dynamicIdentity ? badge.unread : 0
  const updateBadge = useCallback((unread: number) => setBadge({identity: dynamicIdentity, unread}), [dynamicIdentity])
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false)
  const mobilePanelOpen = !voiceViewOpen && isMobile && route === 'chat' && rightPanel !== 'chat'
  const mobileMoreTriggerRef = useRef<HTMLButtonElement>(null)
  // 2026-11-06：点在输入区、抬手指时却落到导航栏 → 一次点击触发发送+打开更多。
  // 只记"按下点的 Y"，导航栏的 click 里比对：起点在导航栏上方就一律忽略。
  const navRef = useRef<HTMLElement>(null)
  const navDownY = useRef(-1)
  useEffect(() => {
    const onDown = (e: PointerEvent) => { navDownY.current = e.clientY }
    window.addEventListener('pointerdown', onDown, true)
    return () => window.removeEventListener('pointerdown', onDown, true)
  }, [])
  const closeMobileMore = useCallback(() => {
    setMobileMoreOpen(false)
    requestAnimationFrame(() => mobileMoreTriggerRef.current?.focus())
  }, [])
  // ⌘K 命令面板（08-25 评审 P1：全局快捷键）
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => installVisualViewportHeight(), [])

  useEffect(() => {
    if (!isMobile) try { localStorage.setItem('pi_right_panel', rightPanel) } catch {}
  }, [rightPanel, isMobile])

  // Theme hydration runs before either shell mounts its wallpaper element.
  useEffect(() => {
    const apply = () => applyWallpaper(currentWallpaper())
    apply()
    window.addEventListener('pi-wallpaper-changed', apply)
    const t = setTimeout(apply, 300)
    return () => { window.removeEventListener('pi-wallpaper-changed', apply); clearTimeout(t) }
  }, [themeReady, isMobile, needsSetup])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(o => !o)
      }
    }
    // 欢迎页快捷入口 → 面板联动
    const onOpenPalette = () => setPaletteOpen(true)
    const onOpenPanel = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (detail === 'terminal' || detail === 'workspace' || detail === 'deliveries') {
        nav('chat'); setRightPanel(detail)
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pi-open-palette', onOpenPalette)
    window.addEventListener('pi-open-panel', onOpenPanel)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pi-open-palette', onOpenPalette)
      window.removeEventListener('pi-open-panel', onOpenPanel)
    }
  }, [nav])
  const palette = (
    <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} nav={nav}
      onRightPanel={p => setRightPanel(p)} onModelManager={() => setModelOpen(true)} />
  )
  const panelContents = (
    <Suspense fallback={<PageLoader />}>
      {rightPanel === 'inspect' ? <TaskInspector
        onOpenSession={sessionId => { selectSession(sessionId); nav('chat') }}
        onOpenReview={() => { setPanelExpanded(false); setRightPanel('chat'); nav('review') }}
      />
        : rightPanel === 'workspace' ? <WorkSpace />
        : rightPanel === 'deliveries' ? <Deliveries />
          : rightPanel === 'activity' ? <ActivityFeed />
            : rightPanel === 'tui' ? <div className="flex-1 min-h-0 flex flex-col"><TuiTerminal /></div>
              : <TerminalPanel />}
    </Suspense>
  )

  if (setupPhase === 'checking') return isMobile ? <MobileLaunch/> : <ShellFrame><div className="flex-1 flex items-center justify-center bg-pi-bg text-pi-dim text-sm" role="status">正在连接...</div></ShellFrame>
  if (!authed) return <ShellFrame><Login /></ShellFrame>
  // 向导排在主题加载之前：新装时先走完 令牌 → 模型 → 灵魂
  if (needsSetup) return <ShellFrame><SetupWizard onDone={() => {
    setSetupPhase('none')
    try { if (location.search.includes('setup=1')) history.replaceState(null, '', location.pathname + location.hash) } catch {}
  }} /></ShellFrame>
  if (!themeReady) return isMobile ? <MobileLaunch/> : <ShellFrame><div className="flex-1 flex items-center justify-center bg-pi-bg text-pi-dim text-sm" role="status">正在加载工作区...</div></ShellFrame>

  /* ── 页面容器（非 chat 路由共用）── */
  // min-w-0：flex 子项默认 min-width:auto，内部宽表格会把整页撑出横向滚动（M3 手机审计修复）
  const dynamics = <DynamicCenter key={dynamicIdentity} mobile={isMobile} studio={studio}
    openRef={openDynamics} onUnread={updateBadge} setMenu={setMobileMoreOpen} analyze={text=>{
    draft.text = [draft.text, text].filter(Boolean).join('\n\n')
    if (route === 'home') window.dispatchEvent(new Event('yuanshu-draft-changed'))
    else nav('home')
  }} />
  const header = studio && (!isMobile || route === 'home') && !voiceViewOpen && (
    <StudioHeader pins={shortcuts.visible} route={route} nav={nav} pending={pending} accounts={() => setAccountsOpen(true)}
      dynamics={!isMobile && dynamics} search={() => setPaletteOpen(true)}
      sessions={route === 'chat' && (sidebarCollapsed || sidebarAutoHidden) ? () => {
        if (sidebarAutoHidden) setRightPanel('chat')
        if (sidebarCollapsed) toggleSidebar()
      } : undefined}
      more={<DesktopMoreMenu studio shortcuts={shortcuts} accounts={() => setAccountsOpen(true)} route={route} nav={nav} items={[
        ...RAIL_PRIMARY.filter(key => !STUDIO_PRIMARY.some(main => main === key)).map(railItem),
        ...RAIL_MORE.map(railItem),
        ...['canvas', 'themes', 'models'].map(key => PAGE_BY_ROUTE[key]),
      ]}/>} />
  )
  const pageArea = (route !== 'chat') && (
    <div key={route} data-workspace={route} className="flex-1 flex flex-col min-h-0 min-w-0 overflow-x-hidden page-enter">
      <Suspense fallback={<PageLoader />}>
        <PageErrorBoundary page={PAGE_BY_ROUTE[route]?.label || route}>
          {route === 'home' ? <Home draft={draft} launchRef={launchRef} nav={nav} decision={decision}/> : <PageBody route={route} />}
        </PageErrorBoundary>
      </Suspense>
    </div>
  )

  /* 手机会话列表覆盖在对话页上，保留聊天和输入状态。 */
  if (isMobile) {
    return (
      <ShellFrame mobile>
      <div data-voice-view={voiceViewOpen || undefined} className={`mobile-app-root mobile-safe-top flex flex-col text-pi-text relative ${route === 'chat' ? 'mobile-chat-root' : route === 'home' ? 'mobile-home-root' : ''}`}>
        <div id="pi-wallpaper" className="fixed inset-0 z-0 pointer-events-none" />
        <PendingCallout />
        {header}
        {/* 删除装饰性径向渐变背景 */}
        {/* 主内容层 */}
        <div key="body" className="flex-1 flex min-h-0 relative z-10" inert={mobilePanelOpen}>
          {route === 'chat' ? (
            <div className="flex-1 flex flex-col min-w-0 min-h-0"
              onTouchStart={e => {
                swipe.current = null
                if (sessionsOpen || voiceViewOpen || e.touches.length !== 1 ||
                    (e.target as Element).closest('input,textarea,button,a,pre,video,[contenteditable]')) return
                const { clientX: x, clientY: y } = e.touches[0]
                if (x <= 36 || (studio && window.innerWidth - x <= 36)) swipe.current = { x, y }
              }}
              onTouchEnd={e => {
                const start = swipe.current
                swipe.current = null
                if (!start || voiceViewOpen || e.touches.length) return
                const dx = e.changedTouches[0].clientX - start.x
                if (Math.abs(dx) < 72 || Math.abs(e.changedTouches[0].clientY - start.y) > Math.abs(dx) / 2) return
                if (start.x <= 36 && dx > 0) setSessionsOpen(true)
                if (start.x > 36 && dx < 0) setRightPanel('workspace')
              }}>
              <PageErrorBoundary page="对话">
                <Dialog.Root open={sessionsOpen} onOpenChange={setSessionsOpen}>
                  <ChatArea compactHeader studio={studio} chatDrafts={chatDrafts} rightPanel={rightPanel} onRightPanel={studio ? setRightPanel : undefined}
                    launchRef={launchRef} onVoiceViewChange={setVoiceViewOpen}
                    sessionsTrigger={
                      <Dialog.Trigger className="ys-chat-tool" aria-label="打开会话列表">
                        <PanelLeftOpen size={19} />
                      </Dialog.Trigger>
                    } />
                  <Dialog.Portal>
                    <Dialog.Overlay className="mobile-sessions-mask" />
                    <Dialog.Content className="mobile-sessions-drawer mobile-safe-top" aria-describedby={undefined}>
                      <Dialog.Title className="sr-only">会话列表</Dialog.Title>
                      <Sidebar onNavigated={closeSessions} onCollapse={closeSessions} />
                    </Dialog.Content>
                  </Dialog.Portal>
                </Dialog.Root>
              </PageErrorBoundary>
            </div>
          ) : route === 'themes' ? (
            // 与桌面保持相同的 body → 主区 → canvas 层级和 key，切换宽度不卸载编辑器。
            <div className="flex-1 flex min-w-0">
              <div key="canvas" className="flex-1 flex flex-col min-w-0 min-h-0">{pageArea}</div>
            </div>
          ) : pageArea}
        </div>

        {/* 底部 TabBar：保留内容层次，同时让全面屏底部透出背景 */}
        <nav ref={navRef} onClickCapture={(e) => {
          // 动态弹窗和任务条通过 Portal 渲染在导航栏外，点击仍会经过 React 捕获。
          if (!e.currentTarget.contains(e.target as Node)) return
          // 起点在导航栏上方（输入区）的这次点击不能算到导航栏头上
          const top = navRef.current?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY
          if (navDownY.current >= 0 && navDownY.current < top - 1) {
            e.preventDefault()
            e.stopPropagation()
          }
        }} className="mobile-tab-bar flex flex-shrink-0 relative z-20 border-t border-pi-border" aria-label="主要导航" inert={mobilePanelOpen}>
          {([
            { key: 'home', icon: House, label: '首页', active: !mobileMoreOpen && route === 'home', onClick: () => { setMobileMoreOpen(false); nav('home') } },
            { key: 'chat', icon: MessagesSquare, label: '对话', active: !mobileMoreOpen && route === 'chat', onClick: () => {
              setMobileMoreOpen(false)
              if (route === 'chat' && !mobileMoreOpen) setSessionsOpen(true)
              else nav('chat')
            } },
            { key: 'board', icon: LayoutDashboard, label: '工作台', active: !mobileMoreOpen && railOwner(route) === 'board', onClick: () => { setMobileMoreOpen(false); nav('board') } },
            { key: 'more', icon: Ellipsis, label: '更多', active: mobileMoreOpen || !['home','chat','board'].includes(railOwner(route)), onClick: () => setMobileMoreOpen(open => !open) },
          ] as const).map(item => (
            <button
              key={item.key}
              ref={item.key === 'more' ? mobileMoreTriggerRef : undefined}
              aria-label={item.key === 'more' && dynamicUnread ? '更多，' + dynamicUnread + ' 条未读动态' : item.label}
              aria-current={item.active ? 'page' : undefined}
              aria-expanded={item.key === 'more' ? mobileMoreOpen : undefined}
              className={`mobile-tab-button flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors ${item.active ? 'text-pi-accent' : 'text-pi-dim2'}`}
              onClick={item.onClick}
            >
              <span className="mobile-tab-icon" aria-hidden="true">
                <item.icon size={21} strokeWidth={item.active ? 2.25 : 1.8} />
                {item.key === 'more' && dynamicUnread > 0 && <b className="dynamic-badge">{dynamicUnread > 99 ? '99+' : dynamicUnread}</b>}
              </span>
              <span className="mobile-tab-label">{item.label}</span>
            </button>
          ))}
        </nav>
        {dynamics}

        {mobilePanelOpen && (
          <UtilityPanel
            active={rightPanel}
            onChange={setRightPanel}
            onClose={() => { setPanelExpanded(false); setRightPanel('chat'); requestAnimationFrame(() => mobileMoreTriggerRef.current?.focus()) }}
            expanded={panelExpanded}
            onToggleExpanded={() => setPanelExpanded(value => !value)}
            onOpenReview={() => { setPanelExpanded(false); setRightPanel('chat'); nav('review') }}
          >
            {panelContents}
          </UtilityPanel>
        )}

        <MobileMoreMenu shortcuts={studio ? shortcuts : undefined}
          dynamicUnread={dynamicUnread} onOpenDynamics={() => openDynamics.current?.()}
          open={mobileMoreOpen}
          onClose={closeMobileMore}
          route={route}
          nav={nav}
          onOpenPanel={(panel) => { nav('chat'); setRightPanel(panel) }}
          onOpenTheme={() => nav('themes')}
          onLogout={logout}
        />

        {modelOpen && <LazyModelManager visible onClose={() => setModelOpen(false)} />}
        {accountsOpen && <ProfileManager open onClose={() => setAccountsOpen(false)} onLogout={logout} />}
      {palette}
      <AssistCard open={assistOpen} onClose={closeAssist} />
      </div>
      </ShellFrame>
    )
  }

  /* ── 桌面布局：图标 rail + 会话列表 + 主区 + 动态右栏 ── */
  return (
    <ShellFrame mast={header}>
    <div data-voice-view={voiceViewOpen || undefined} className={`flex-1 flex min-w-0 text-pi-text relative ${rightPanel !== 'chat' ? 'has-utility-panel' : ''}`}>
      <div id="pi-wallpaper" className="fixed inset-0 z-0 pointer-events-none" />
      <PendingCallout />
      {/* 图标导航 rail：实底 Logo，不用渐变 */}
      {!studio && <nav className="desktop-rail flex-shrink-0 flex flex-col items-center py-4 px-2 gap-1.5 col-sidebar border-r border-pi-border relative z-20" aria-label="主导航">
        <div className="desktop-brand">
          {/* 品牌标记：断口环 + 轴心 + 紫点（2026-10-22 换标；旧的三向放射线用户反馈不好看） */}
          <BrandMark size={26} color="var(--brand-mark, #5468ff)" />
          <span>元枢</span>
        </div>
        {(sidebarCollapsed || sidebarAutoHidden) && (
          <button className="w-9 h-9 rounded-pi-md flex items-center justify-center text-pi-dim2 hover:text-pi-text hover:bg-pi-bg3 transition-colors"
            aria-label="展开会话栏" title="展开会话栏" onClick={() => { if (sidebarAutoHidden) setRightPanel('chat'); if (sidebarCollapsed) toggleSidebar() }}>
            <PanelLeftOpen className="w-[18px] h-[18px]" strokeWidth={1.8} />
          </button>
        )}
        <button className="desktop-rail-item flex items-center gap-2" aria-label="首页" aria-current={route==='home'?'page':undefined} onClick={()=>nav('home')}>
          <House size={18}/><span className="desktop-rail-label">首页</span>
        </button>
        {dynamics}
        {RAIL_PRIMARY.map(railItem).map(n => (
          <T.Root key={n.route}>
            <T.Trigger asChild>
              <button aria-label={n.label} aria-current={railOwner(route) === n.route ? 'page' : undefined} title={n.label}
                className={`desktop-rail-item rounded-pi-md flex items-center gap-2 relative transition-[background-color,color,border-color,box-shadow,transform] duration-200 ${
                  railOwner(route) === n.route ? 'bg-pi-accent text-pi-on-accent shadow-md shadow-pi-accent/25' : 'text-pi-dim hover:text-pi-text hover:bg-pi-bg3'}`}
                onClick={() => nav(n.route)}>
                <n.icon className="w-[18px] h-[18px]" strokeWidth={1.8} />
                <span className="desktop-rail-label">{n.label}</span>
              </button>
            </T.Trigger>
            <T.Portal>
              <T.Content side="right" sideOffset={8}
                className="px-2 py-1 rounded-pi-sm bg-pi-bg3 border border-pi-border text-[11px] text-pi-text whitespace-nowrap shadow-lg z-50" style={{ animationDuration: '.12s' }}>
                {n.label}
              </T.Content>
            </T.Portal>
          </T.Root>
        ))}
        <DesktopMoreMenu items={RAIL_MORE.map(railItem)} route={route} nav={nav} />
        <div className="mt-auto mb-2 flex flex-col gap-1.5 w-full">
          <ThemeSwitcher onOpenTheme={() => nav('themes')} active={route === 'themes'} />
          <button className="desktop-rail-item rounded-pi-md flex items-center gap-2 text-pi-dim hover:bg-pi-bg3" aria-current={route === 'models' ? 'page' : undefined} title="模型与通道" onClick={() => nav('models')}>
            <Settings2 size={18} /><span className="desktop-rail-label">模型管理</span>
          </button>
          <button className="desktop-rail-item rounded-pi-md flex items-center gap-2 text-pi-dim hover:bg-pi-bg3" title="账号管理与设备登录" onClick={() => setAccountsOpen(true)}>
            <UserRound size={18} /><span className="desktop-rail-label">登录管理</span>
          </button>
        </div>
      </nav>}

      {/* 会话列表：仅对话路由显示 */}
      {route === 'chat' && !sidebarCollapsed && !sidebarAutoHidden && <Sidebar onCollapse={toggleSidebar} />}

      <div key="canvas" className={`flex-1 flex flex-col min-w-0 min-h-0 relative z-10 col-canvas ${route === 'chat' ? 'chat-canvas' : ''}`}>
        {route === 'chat' ? (
          <PageErrorBoundary page="对话">
            <ChatArea studio={studio} sidebarHidden={sidebarCollapsed || sidebarAutoHidden}
              chatDrafts={chatDrafts} launchRef={launchRef} rightPanel={rightPanel} onRightPanel={setRightPanel} onVoiceViewChange={setVoiceViewOpen} />
          </PageErrorBoundary>
        ) : pageArea}
      </div>

      {/* 默认是真右栏；仅终端与 TUI 可由用户显式展开。 */}
      {route === 'chat' && rightPanel !== 'chat' && (
        <UtilityPanel
          active={rightPanel}
          onChange={setRightPanel}
          onClose={() => { setPanelExpanded(false); setRightPanel('chat') }}
          expanded={panelExpanded}
          onToggleExpanded={() => setPanelExpanded(value => !value)}
          onOpenReview={() => { setPanelExpanded(false); setRightPanel('chat'); nav('review') }}
        >
          {panelContents}
        </UtilityPanel>
      )}

      {/* 右栏开关已入 ChatArea 顶栏（与状态胶囊并排，不再悬浮遮挡） */}

      {modelOpen && <LazyModelManager visible onClose={() => setModelOpen(false)} />}
      {accountsOpen && <ProfileManager open onClose={() => setAccountsOpen(false)} onLogout={logout} />}
      {palette}
      <AssistCard open={assistOpen} onClose={closeAssist} />
    </div>
    </ShellFrame>
  )
}
