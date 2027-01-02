import { useCallback, useEffect, useRef, useState } from 'react'
import BrandMark from '../BrandMark'
import useSWR from 'swr'
import { useApp } from '../../store'
import { MessagesSquare, BrainCircuit, Wrench, FolderClosed, Plus, SquareTerminal, Command, ChevronDown, ChevronRight, PanelRight, ShieldAlert, Monitor, ImagePlus, Presentation, Clock4, Database, Download, FileText, Code2 } from 'lucide-react'
import { RefreshCw } from 'lucide-react'
import { usePullToRefresh } from '../../hooks/usePullToRefresh'
import { RunApi, RunsApi, SessionsApi, AsrApi, AgentStatusApi, streamSession, LingXiApi, ConfirmApi, downloadApiFile, type RunSummary } from '../../api'
import Message from './Message'
import { speech, autoSpeechEnabled } from '../../lib/speech'
import ChatMediaProvider from './ChatMediaProvider'
import SendBox from './SendBox'
import ChatWelcome from './ChatWelcome'
import MessageOutbox from './MessageOutbox'
import SupplementOutbox from './SupplementOutbox'
import { queueSupplement } from '../../lib/supplement-outbox'
import { getApiBase, getToken } from '../../api'
import { deliver, deliveryScope, newMessage, type Outgoing } from '../../lib/message-outbox'
import { messageStorage } from '../../lib/message-storage'
import RealtimeCall from '../voice/RealtimeCall'
import TurnList from './TurnList'
import ChatRunStatus from './ChatRunStatus'
// 她的状态带（2026-11-10）：关系阶段 / 当前情绪 / 待批换代提案 / 退化暂停，常驻顶栏下方一条
import HerAlertBadge from '../shell/HerStatusStrip'
import { useAutoScroll } from '../../hooks/useAutoScroll'
import { useViewState } from '../../hooks/useViewState'
import { toast } from '../shell/Toast'
import { emoTooltip } from '../../lib/emotion'
import { useCompanionContext } from '../xiaoyu/CompanionProvider'
import { MoodOrb } from '../MoodOrb'
import { MoodPanel } from '../panels/MoodPanel'
import type { ExecutionBudget, FileAttachment } from './SendBox'
import type { ChatMessage, RunningTool } from '../../types'
import { saveMessage, getMessages, deleteMessage, mergeMessages, type LocalMessage } from '../../lib/local-db'
import { notifyTaskDone } from '../../lib/notify'
import { StreamAssembler, type AssemblerSnapshot } from '../../lib/stream-assembler'
import { advanceRunCursor, isTerminalRunStatus, interruptionNotice, type RunCursor, type RunEvent } from '../../lib/run-events'
import { closeoutAction, shouldProbe, streamProbeInterval, RESUME_SYNC_MIN_HIDDEN_MS, STREAM_RESYNC_MIN_MS, type ProbeReason } from '../../lib/stream-closeout'
import { scrapeVideos, dedupeMediaUrls, mediaPathKey } from '../../lib/media-embed'
import { reconcileImageMessages } from '../../lib/image-identity'
import { workRole, workTool } from '../../lib/work-explanation'
import { createSessionViewOwner } from '../../realtime/session-owner.mjs'
import MorningPanel from '../panels/MorningPanel'
import GoalLoopPanel from '../panels/GoalLoopPanel'
import { CHOICE_EVENT } from '../../lib/choice-reply.mjs'
import { waitStatus } from '../../lib/wait-status.mjs'

// 流式状态：覆盖服务端全部 SSE 事件（delta/think/think_end/tool/tool_output/
// tool_end/turn_end/file/image/media/note/emotion/done/error）
interface StreamState {
  text: string
  preToolText: string
  think: string
  thinkDone: boolean
  conclusion: string
  tools: RunningTool[]
  notes: string[]
  files: { path: string; name?: string }[]
  images: string[]
  audios: string[]
  videos: string[]
  executionBudget?: ExecutionBudget
  error?: string
  model?: { provider: string; id: string }
  requestedModel?: { provider: string; id: string }
  // 本轮主驾引擎（服务端 engine_selected 事件）：yuanshu / pi / dsh + 原因
  engine?: string
  engineReason?: string
  // 本轮回答被"重写/换模型"过（服务端 model_switched 事件）：复读修正、空回复兜底、守卫换模型都会推
  switchedModel?: { provider: string; id: string; sameModel: boolean; reason: string }
}

const emptyStream = (): StreamState => ({ text: '', preToolText: '', think: '', thinkDone: false, conclusion: '', tools: [], notes: [], files: [], images: [], audios: [], videos: [] })

const RIGHT_PANEL_LABELS: Record<string, string> = {
  workspace: '工作区', deliveries: '交付物', terminal: '终端', activity: '活动', tui: 'TUI',
}

// 10 分钟无新事件后只提示；前端看不到事件不能推断服务端 Run 已失活。
const IDLE_WARN_MS = 600_000

interface ActiveRunRecord extends RunCursor {
  attempt?: number
  goal?: string
  ownerScope?: string
  sessionId: string
  assistantMessageId: string
  stream: StreamState
}

const currentScope = () => deliveryScope(getApiBase(), getToken())
const activeRunKey = (sessionId: string) => `pi_active_run:${sessionId}`

function loadActiveRun(sessionId: string): ActiveRunRecord | null {
  try {
    const value = JSON.parse(localStorage.getItem(activeRunKey(sessionId)) || 'null')
    return value?.runId && value.sessionId === sessionId ? value : null
  } catch { return null }
}

function saveActiveRun(record: ActiveRunRecord) {
  // 2026-10-24：本地快照是"刷新后还能看到已生成文字"的最后一道保险。
  // 之前一次 JSON.stringify 超过配额就整次写失败（catch 静默），用户刷新后什么都看不到。
  // 现在分三级降级：完整 → 去掉工具输出 → 只留正文尾部；仍失败就放弃（重放仍能恢复）。
  const base = { ...record, stream: { ...record.stream, images: [], audios: [], videos: [] } }
  const attempt = (payload: unknown) => {
    try {
      const json = JSON.stringify(payload)
      if (json.length > 4_000_000) return false
      localStorage.setItem(activeRunKey(record.sessionId), json)
      return true
    } catch { return false }
  }
  if (attempt(base)) return
  const slimTools = { ...base, stream: { ...base.stream, tools: (base.stream.tools || []).slice(-8) } }
  if (attempt(slimTools)) return
  const tail = (s: string, n: number) => (typeof s === 'string' && s.length > n ? s.slice(-n) : s || '')
  const slim = {
    ...base,
    stream: {
      ...base.stream,
      text: tail(base.stream.text, 200_000),
      think: tail(base.stream.think, 50_000),
      tools: (base.stream.tools || []).slice(-4),
      notes: (base.stream.notes || []).slice(-10),
    },
  }
  attempt(slim)
}

function clearActiveRun(sessionId: string) {
  try { localStorage.removeItem(activeRunKey(sessionId)) } catch {}
}

function toDataUri(raw: string, mime?: string): string {
  return raw.startsWith('data:') ? raw : `data:${mime || 'image/png'};base64,${raw}`
}

function friendlyStreamError(raw?: string) {
  if (!raw) return ''
  if (/fetch failed|Failed to fetch/i.test(raw)) {
    return '上游网络失败（代理或出图/模型接口不通）。出图失败不该挡住思考和工具；看上面过程区判断停在哪。'
  }
  return raw
}

export default function ChatArea({ studio, sidebarHidden, launchRef, compactHeader, sessionsTrigger, rightPanel, onRightPanel, onVoiceViewChange, chatDrafts }: {
  studio: boolean
  sidebarHidden?: boolean
  chatDrafts?: Map<string, string>
  launchRef?: React.RefObject<import('../../pages/Home').Launch | null>
  compactHeader?: boolean
  sessionsTrigger?: React.ReactNode
  /** 右栏状态由 AppLayout 持有；传入则顶栏显示"右栏"开关（与状态胶囊并排，不再悬浮遮挡） */
  rightPanel?: string
  onRightPanel?: (p: any) => void
  onVoiceViewChange?: (open: boolean) => void
}) {
  const { currentSessionId, currentModel, sessions, refreshSessions, selectSession } = useApp()
  const sessionView = useRef(createSessionViewOwner())
  const sessionViewKey = sessionView.current.keyFor(currentSessionId)
  const profile = currentScope()
  const viewOwner = `${profile}:${currentSessionId || ''}:${sessionViewKey}`
  const viewOwnerRef = useRef(viewOwner)
  viewOwnerRef.current = viewOwner
  const isCurrentView = () => viewOwnerRef.current === viewOwner
  const [voiceOpen, setVoiceOpen] = useState(false)
  useEffect(() => { setVoiceOpen(false) }, [sessionViewKey])
  // 2026-11-23：助理唤起改为 AppLayout 的轻量卡片（AssistCard）；这里只接「新会话」快捷方式，
  // 以及原生问小语浮层「打开元枢」带过来的会话 id
  useEffect(() => {
    const onNewChat = () => { void newSession() }
    const onOpen = (e: Event) => {
      const id = (e as CustomEvent).detail?.id
      if (typeof id === 'string' && id) { sessionIdRef.current = id; selectSession(id); void refreshSessions() }
    }
    window.addEventListener('yuanshu-new-chat-open', onNewChat)
    window.addEventListener('yuanshu-open-session', onOpen)
    return () => {
      window.removeEventListener('yuanshu-new-chat-open', onNewChat)
      window.removeEventListener('yuanshu-open-session', onOpen)
    }
  }, [])
  useEffect(() => { onVoiceViewChange?.(voiceOpen) }, [voiceOpen, onVoiceViewChange])
  useEffect(() => () => { onVoiceViewChange?.(false) }, [onVoiceViewChange])
  const closeVoiceView = () => {
    setVoiceOpen(false)
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-voice-entry]')?.focus())
  }
  // 人格定义（2026-09-19）：顶栏显示"名字 · 年龄"，让定义在界面上看得见（改定义这里跟着变）
  // 2026-10-08 refreshInterval 30s：灵魂培养改名后顶栏自动跟上，不用刷页面
  const { data: personaData } = useSWR('persona', () => fetch('/api/persona', { headers: { Authorization: 'Bearer ' + (localStorage.getItem('yuanshu_access_token') || '') } }).then(r => r.json()), { refreshInterval: 30000, revalidateOnFocus: true })
  // 顶栏只显示名字（用户 2026-09-19：手机端左上角写「小语」就行，别带「· 20岁」；
  // 年龄仍然在挂件气泡里能看到——那是"定义驱动"该露的地方，不是标题栏）
  const personaLabel = (() => { const d = personaData?.definition; return d?.name || '小语' })()
  const sessionIdRef = useRef(currentSessionId)
  sessionIdRef.current = currentSessionId
  const [stream, setStream] = useViewState<StreamState | null>(viewOwner, null)
  // 发送键是否可用只取决于"有没有请求在飞"（2026-11-11）：以前直接绑在 stream 上，
  // 手机端 completed 迟到时 stream 一直非空，发送键就一直不恢复。现在由 finalize 无条件清掉，
  // 即使 stream 状态更新滞后，按钮也能先回来；真正的二次发送仍由 send() 里的 streamRef 守卫兜住。
  const [requestInFlight, setRequestInFlight] = useState(false)
  // 2026-11-06：流式期间隐藏手机底部导航——发送瞬间 UI 重渲染，pointerup 会落到下面的「更多」上
  const streamActive = !!stream
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('chat-streaming', streamActive)
    return () => root.classList.remove('chat-streaming')
  }, [streamActive])
  const [confirm, setConfirm] = useState<any>(null) // 危险操作待确认：{ id, toolName, reason, args, sessionId }
  const desktopCard = ['computer-grant','computer-app','computer-site','computer-use'].includes(confirm?.toolName)
  const warnCard = !desktopCard || String(confirm?.reason || '').includes('【快速判断】')
  useEffect(() => { setConfirm(null) }, [currentSessionId])
  useEffect(() => {
    if (!confirm?.expiresAt) return
    const timer = setTimeout(() => setConfirm((current: any) => current?.id === confirm.id ? null : current), Math.max(0, confirm.expiresAt - Date.now()))
    return () => clearTimeout(timer)
  }, [confirm])
  const [exportOpen, setExportOpen] = useState(false)
  const [exportingFormat, setExportingFormat] = useState<'html' | 'jsonl' | null>(null)
  useEffect(() => {
    if (!exportOpen) return
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent && event.key === 'Escape') setExportOpen(false)
      if (event instanceof MouseEvent && !(event.target as HTMLElement)?.closest('.chat-export-wrap')) setExportOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close) }
  }, [exportOpen])
  const [idleSeconds, setIdleSeconds] = useState(0)
  const streamCloseRef = useRef<(() => void) | null>(null)
  const activeRunRef = useRef<ActiveRunRecord | null>(null)
  const originRef = useRef<Outgoing | null>(null)
  const insertSupplement = useRef<((text:string)=>void) | null>(null)
  const pendingModelRef = useRef<{ provider: string; id: string } | undefined>(undefined)
  // ref 是唯一事实源：SSE 事件可能在一个渲染批次内全部到达，useEffect 同步会滞后导致 done 时读到旧值
  const streamRef = useRef<StreamState | null>(null)
  // 流式组装器：阶段分流 + 16ms 合帧 + toolCallId 幂等（旧版 vanilla 机制恢复，见 lib/stream-assembler.ts）
  const asmRef = useRef<StreamAssembler | null>(null)
  const lastEventAtRef = useRef(0)
  // 手机端收尾兜底（2026-11-11）：探针节流 / 重连节流 / 最新一次同步函数（声明见 finalize 之后）
  const lastProbeAtRef = useRef(0)
  const lastResyncAtRef = useRef(0)
  const probingRef = useRef(false)
  const streamSyncRef = useRef<(reason: ProbeReason) => void>(() => {})
  const assistantMsgIdRef = useRef<string | null>(null) // 本轮 assistant 消息的固定 id，流式期间快照与最终写入用同一 id（避免重复）
  // 同一轮只收尾一次（finalize 有 6 个调用点，重复触发会造成"消息出现两次"）
  const finalizedStreamRef = useRef<any>(null)
  const wasBackgroundRef = useRef(false) // 本轮流式期间是否曾去过后台（哪怕又切回来了），放宽通知触发条件用

  // ── 消息缓存：正常阅读不反复重载；跨端切回、断线重连时允许 SWR 取最新正文。
  const msgKey = currentSessionId ? ['messages', currentSessionId] : null
  const { data: msgData, isLoading, mutate: mutateMsgs } = useSWR(msgKey,
    ([, sid]: readonly [string, string]) => SessionsApi.messages(sid, { tail: 80 }),
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 3000,
      // 2026-10-25：**别的终端发消息时，本端收不到任何增量**——回复只存在于"发消息那个连接"
      // 自己的 HTTP 响应流里。根因已修（server.mjs 把 writer 收口进会话总线，早退给
      // handleUnifiedChat 的那条路径现在也会广播），这里保留一条与服务端总线无关的兜底：
      // 每 15 秒拉一次消息。总线断了、或一端崩了，本端最多 15 秒补齐，不必等刷新。
      refreshInterval: 15000,
      refreshWhenHidden: false,
    })
  const [orbPanelOpen, setOrbPanelOpen] = useState(false)
  const companion = useCompanionContext()
  const companionEmotion = companion.emotion
  const { publishEmotion, meta } = companionEmotion
  const orbEmotion = companionEmotion.tide.tone === 'neutral' ? null : companionEmotion
  const orbTitle = emoTooltip(orbEmotion?.state, meta)
  // ── 本地消息存储：从 IndexedDB 加载，与服务端数据合并 ──
  const [localMessages, setLocalMessages] = useViewState<ChatMessage[]>(viewOwner, [])
  useEffect(() => () => speech.stop(), [currentSessionId])
  const [localLoaded, setLocalLoaded] = useViewState(viewOwner, false)

  // 切会话时：加载本地消息
  useEffect(() => {
    if (!currentSessionId) { setLocalMessages([]); setLocalLoaded(false); return }
    let alive = true
    setLocalLoaded(false)
    getMessages(currentSessionId).then(localMsgs => {
      if (!alive) return
      // 转换成 ChatMessage 格式
      const msgs = localMsgs.map(lm => ({
        id: lm.id,
        role: lm.role,
        text: lm.text,
        preToolText: lm.preToolText,
        conclusion: lm.conclusion,
        think: lm.think,
        tools: lm.tools,
        notes: lm.notes,
        files: lm.files,
        images: lm.images,
        audios: lm.audios,
        videos: lm.videos,
        model: lm.model,
        requestedModel: lm.requestedModel,
        switchedModel: lm.switchedModel,
        engine: lm.engine,
        ts: lm.ts,
        streaming: lm.streaming,
        isDraft: lm.draft,
      } as ChatMessage))
      setLocalMessages(msgs)
      setLocalLoaded(true)
    }).catch(() => {
      if (!alive || !isCurrentView()) return
      setLocalMessages([])
      setLocalLoaded(true)
    })
    return () => { alive = false }
  }, [currentSessionId])

  // 实时快照也参与归并：焦点/重连刷新可能已拿到本轮的分段历史。
  // 用最新快照认领这些分段，统一由下方 streamingNode 展示，避免双渲染。
  const liveSnapshot: LocalMessage | null = stream ? {
    ...stream, id: assistantMsgIdRef.current || '__streaming__',
    sessionId: currentSessionId || '', role: 'assistant',
    ts: new Date().toISOString(), synced: false, draft: true, streaming: true,
  } : null
  const messages: ChatMessage[] = (localLoaded || liveSnapshot) && msgData
    ? mergeMessages(
        localMessages.filter(m => !liveSnapshot || (!m.isDraft && m.id !== liveSnapshot.id)).map<LocalMessage>(m => ({
          id: m.id,
          sessionId: currentSessionId || '',
          role: m.role,
          text: m.text || '',
          preToolText: m.preToolText,
          conclusion: m.conclusion,
          think: m.think,
          tools: m.tools,
          notes: m.notes,
          files: m.files,
          images: m.images,
          audios: m.audios,
          videos: m.videos,
          model: m.model,
          requestedModel: m.requestedModel,
          ts: m.ts,
          error: m.error,
          stopReason: m.stopReason,
          truncated: m.truncated,
          engine: m.engine,

          switchedModel: m.switchedModel,
          engineReason: m.engineReason,
          synced: !m.isDraft,
          draft: !!m.isDraft,
          streaming: m.streaming,
        })).concat(liveSnapshot ? [liveSnapshot] : []),
        msgData.messages || []
      ).map(lm => ({
        id: lm.id,
        role: lm.role,
        text: lm.text,
        preToolText: lm.preToolText,
        conclusion: lm.conclusion,
        think: lm.think,
        tools: lm.tools,
        notes: lm.notes,
        files: lm.files,
        images: lm.images,
        audios: lm.audios,
        videos: lm.videos,
        model: lm.model,
        requestedModel: lm.requestedModel,
        ts: lm.ts,
        // 失败记录必须活到界面上（2026-09-16）：后端 extractMessages 现在会带 error/stopReason
        error: lm.error,
        stopReason: lm.stopReason,
        truncated: lm.truncated,
        // ② 引擎角标：服务端的 engine_selected 只活在流式状态里，本地库这一份负责刷新后还能看见
        engine: (lm as any).engine,

        switchedModel: (lm as any).switchedModel,
        engineReason: (lm as any).engineReason,
        streaming: lm.streaming,
        isDraft: lm.draft,
      } as ChatMessage))
    : localLoaded
      ? localMessages
      : (msgData?.messages || [])

  // 保存消息到本地 IndexedDB
  const saveToLocal = async (msg: ChatMessage) => {
    const sessionId = sessionIdRef.current
    if (!sessionId) return
    try {
      await saveMessage({
        id: msg.id,
        sessionId,
        role: msg.role,
        text: msg.text || '',
        preToolText: msg.preToolText,
        conclusion: msg.conclusion,
        think: msg.think,
        tools: msg.tools,
        notes: msg.notes,
        files: msg.files,
        images: msg.images,
        audios: msg.audios,
        videos: msg.videos,
        model: msg.model,
        requestedModel: msg.requestedModel,
        ts: msg.ts,
        engine: msg.engine,

        switchedModel: msg.switchedModel,
        engineReason: msg.engineReason,
        synced: !msg.streaming && !msg.isDraft,
        draft: !!msg.isDraft || !!msg.streaming,
        streaming: msg.streaming,
      })
      // 更新本地消息列表
      if (!isCurrentView() || sessionIdRef.current !== sessionId) return
      setLocalMessages(prev => {
        if (!isCurrentView() || sessionIdRef.current !== sessionId) return prev
        const exists = prev.find(m => m.id === msg.id)
        if (exists) return prev.map(m => m.id === msg.id ? msg : m)
        return [...prev, msg]
      })
      return true
    } catch (e) {
      console.error('[local-db] 保存消息失败:', e)
    }
  }

  // 手机息屏/切到另一端后恢复：先落盘本端流缓冲，再同时刷新目录与当前正文。
  // 流式 Run 仍由持久化事件游标恢复；正在流式时不拉整段正文，避免覆盖实时草稿。
  useEffect(() => {
    let hiddenAt = 0
    const onVis = () => {
      if (document.hidden) {
        hiddenAt = Date.now(); speech.stop()
        if (assistantMsgIdRef.current) speech.skipReply(assistantMsgIdRef.current)
        if (streamRef.current) wasBackgroundRef.current = true
        return
      }
      // 息屏恢复：先把组装器缓冲强制落盘，再刷新会话目录（旧版 flushNow 行为）
      asmRef.current?.flushNow()
      // 2026-11-11 手机端：从后台回来立刻同步一次执行状态，不等看门狗、更不等轮询。
      // 手机切后台会把 SSE 连接挂起，回到前台时 `completed` 可能还在缓冲区里躺着；
      // 这条同步会问一次服务端轻量态，服务端说完了就当场收尾（按钮立刻恢复）。
      if (hiddenAt && Date.now() - hiddenAt > RESUME_SYNC_MIN_HIDDEN_MS && streamRef.current) {
        void streamSyncRef.current('resume')
      }
      if (hiddenAt && Date.now() - hiddenAt > RESUME_SYNC_MIN_HIDDEN_MS && !streamRef.current) {
        void mutateMsgs()
        void refreshSessions()
      }
      hiddenAt = 0
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [mutateMsgs, refreshSessions])

  const pull = usePullToRefresh(async () => {
    await mutateMsgs()
    await refreshSessions()
  })
    // 用户消息防丢现已改由 IndexedDB 本地存储承担（send() 里 appendMessage 发送时即写入本地），无需再依赖旧版 localStorage pi_pending_msg + 手动插入 SWR 缓存的方式。

  const loading = !!msgKey && isLoading && !msgData

  // 本地乐观更新（发送/收尾/系统提示），不触发重验证
  const updateMessages = (fn: (prev: ChatMessage[]) => ChatMessage[]) => {
    if (!currentSessionId) return
    mutateMsgs(prev => ({ ...(prev || { messages: [] as ChatMessage[] }), messages: fn(prev?.messages || []) }), { revalidate: false })
  }

  // 追加一条消息：同时写入 SWR 乘机缓存 + IndexedDB 本地持久化。
  // 写本地 IndexedDB 与服务端 JSONL 完全独立，不会产生重复写入问题，因此用户消息也可以安全地立即存本地。
  const appendMessage = (msg: ChatMessage) => {
    // 去重（2026-09-20）：同 id 覆盖；同内容视为同一份，跳过。
    // 这一层是兜底——即使 finalize 被重复触发，也不会在屏幕上出现两份。
    updateMessages(prev => {
      const i = prev.findIndex(m => m.id === msg.id)
      if (i >= 0) { const next = [...prev]; next[i] = msg; return next }
      // 2026-10-19：同内容跳过的字数门槛从 120 降到 0，但限定 assistant 且限 60 秒窗口——
      // 原条件（>120 字）让短回复（"好的""已收到"）的双写直接穿透，屏幕上就是两条。
      // 不限定角色会把用户连发的两条相同话（或 retryFailed 重发）误吞掉，所以只治 assistant 双写。
      if (msg.role === 'assistant' && msg.text) {
        const msgTs = msg.ts ? new Date(msg.ts).getTime() : Date.now()
        if (prev.some(m => m.role === 'assistant' && (m.text || '').trim() === msg.text.trim()
          && Math.abs((m.ts ? new Date(m.ts).getTime() : Date.now()) - msgTs) < 60_000)) return prev
      }
      return [...prev, msg]
    })
    return saveToLocal(msg)
  }

  const reload = () => { if (currentSessionId) mutateMsgs() }

  // 未完成的本地草稿（刷新/重启后从 IndexedDB 恢复）：只在当前没有活跃流式时展示
  const renderMessages = stream ? messages.filter(m => !m.isDraft) : messages
  const draftMsg = !stream ? renderMessages.find(m => m.isDraft) : undefined
  const normalMessages = draftMsg ? renderMessages.filter(m => m.id !== draftMsg.id) : renderMessages

  // 智能滚动（nomifun useAutoScroll 模式）：用户上翻停滚、贴底恢复、仅"真新消息"才强拉底
  const lastMsg = messages[messages.length - 1]
  const streamingLen = stream ? 1 : 0 // 流式中的临时消息也计入指纹，增长由 ResizeObserver 跟随
  const { bindScroll, scrollToBottom: scroll, atBottom } = useAutoScroll({
    sessionKey: sessionViewKey,
    lastMessageKey: messages.length
      ? `${messages.length}:${lastMsg?.id ?? ''}:${streamingLen}`
      : (stream ? 'stream' : null),
    paused: messages.length === 0 && !stream && !draftMsg,
  })
  const bindChatScroll = useCallback((el: HTMLDivElement | null) => {
    bindScroll(el)
    pull.bindContainer(el)
  }, [bindScroll, pull.bindContainer])

  // 切会话只关闭本端订阅，不停止服务端 Run；该会话再次进入时会按游标恢复。
  useEffect(() => {
    streamCloseRef.current?.()
    streamCloseRef.current = null
    activeRunRef.current = null
    originRef.current = null
    assistantMsgIdRef.current = null
    streamRef.current = null
    finalizedStreamRef.current = null // 2026-10-19：runId 维度守卫跟着会话清零，别让旧 key 误挡新一轮
    teardownAssembler()
    setStream(null)
    setRequestInFlight(false)
    lastProbeAtRef.current = 0
  }, [currentSessionId, profile])
  // 多端同步：只在新消息或一轮完成的提交边界合并历史。
  // 不能把每个 delta/工具事件都转成整段 messages 请求，否则长会话会持续闪屏并跳阅读位置。
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!currentSessionId) return
    let alive = true
    const syncCommittedHistory = () => {
      if (streamRef.current || !alive) return
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current)
      syncTimerRef.current = setTimeout(() => { if (alive && !streamRef.current) mutateMsgs() }, 500)
    }
    let primed = false
    const off = streamSession(currentSessionId, 0, (event) => {
      // Governance requests and chat-side desktop grant requests can originate
      // outside an active chat run. Accept unexpired replay too, so opening the
      // session can recover its card.
      if (alive && event?.type === 'confirm') {
        const data = event.data
        if ((data?.toolName === 'gene-governance' || data?.toolName === 'computer-grant' || data?.toolName === 'computer-app' || data?.toolName === 'computer-site' || data?.toolName === 'computer-use') && data.id && data.sessionId === currentSessionId && data.expiresAt > Date.now()) setConfirm(data)
        return
      }
      if (!event?.type && Number.isInteger(event?.lastSeq)) { primed = true; return }
      if (!primed) return
      if (event?.type === 'message' || event?.type === 'turn_end' || event?.type === 'session_updated') syncCommittedHistory()
      // turn_end 是"本轮已提交"的独立信号（走会话总线，和 Run SSE 不是一条连接）：
      // 手机端 Run SSE 被挂起时它可能先到，顺手核对一次执行状态。
      if (event?.type === 'turn_end') void streamSyncRef.current('turn_end')
    })
    return () => { alive = false; off(); if (syncTimerRef.current) clearTimeout(syncTimerRef.current) }
  }, [currentSessionId]) // eslint-disable-line

  // 更新流式状态：改 ref → 同步渲染副本
  const updStream = (fn: (p: StreamState) => StreamState | null) => {
    const cur = streamRef.current
    if (!cur) return
    const updated = fn(cur)
    const next = updated ? reconcileImageMessages([updated])[0] : null
    streamRef.current = next
    if (next && activeRunRef.current) {
      activeRunRef.current = { ...activeRunRef.current, stream: next }
    }
    const replyId = assistantMsgIdRef.current
    if (replyId && next) {
      if (next.error || document.hidden) speech.skipReply(replyId)
      else if (next.text !== cur.text) speech.updateReply(replyId, next.text)
    }
    setStream(next ? { ...next } : null)
  }

  // ── 流式组装器管理 ──
  // delta/think/tool 不再逐事件 setState，而是进 assembler 缓冲，16ms 合帧后一次性套用快照
  const teardownAssembler = () => {
    asmRef.current?.dispose()
    asmRef.current = null
  }
  const makeAssembler = () => {
    teardownAssembler()
    asmRef.current = new StreamAssembler((snap: AssemblerSnapshot) => {
      if (!isCurrentView()) return
      updStream(p => ({ ...p, text: snap.text, preToolText: snap.preToolText, conclusion: snap.conclusion, think: snap.think, thinkDone: snap.thinkDone, tools: snap.tools }))
    })
    return asmRef.current
  }

  // 空闲计时器只更新显示，不停止任务；页面隐藏、断连、深思和长工具执行都可能暂时没有事件。
  const streaming = !!stream
  useEffect(() => {
    if (!streaming) { setIdleSeconds(0); return }
    lastEventAtRef.current = Date.now()
    const t = setInterval(() => {
      const idle = Math.floor((Date.now() - lastEventAtRef.current) / 1000)
      setIdleSeconds(idle)
    }, 1000)
    return () => clearInterval(t)
  }, [streaming])

  // 执行中兜底轮询 + 看门狗（2026-11-11，手机端）：只在流式期间开，空闲不轮询（省电）。
  // 每 3s 检查一次：若已 8s 没有任何增量事件，就去问服务端"这轮到底完没完"
  // ——手机 WebView 里 completed 可能始终不到，用户看到的"消息都显示完了，
  // '执行中'还要再挂二十秒、发送键不给按"就是这条缺失的收尾通道。
  useEffect(() => {
    if (!streaming) return
    const ms = streamProbeInterval(streaming)
    if (!ms) return
    const t = setInterval(() => { void streamSyncRef.current('tick') }, ms)
    return () => clearInterval(t)
  }, [streaming])

  // 流式增量持久化：每 3s 快照到 IndexedDB（同 id 覆盖写入，不会重复），刷新后可从本地恢复未完成的回复
  // 注意：只依赖 streaming（true/false）控制定时器启停，不能依赖 stream 对象本身——
  // 否则每个 delta 到达都会重建定时器，3s 永远跡不完，快照永远不会真正触发。
  // 定时回调里直接读 streamRef.current（它是同步的最新值，updStream 里每次都会同步写入），不依赖闭包里的 stream。
  useEffect(() => {
    if (!streaming || !currentSessionId) return
    const t = setInterval(() => {
      const s = streamRef.current
      if (!s || !assistantMsgIdRef.current) return
      if (activeRunRef.current) saveActiveRun({ ...activeRunRef.current, stream: s })
      if (!s.text && !s.tools.length && !s.think) return // 空内容不存
      saveToLocal({
        id: assistantMsgIdRef.current,
        role: 'assistant',
        text: s.text,
        preToolText: s.preToolText,
        conclusion: s.conclusion,
        think: s.think,
        tools: s.tools,
        notes: s.notes,
        files: s.files,
        images: s.images,
        audios: s.audios,
        videos: s.videos,
        ts: new Date().toISOString(),
        streaming: true,
        isDraft: true,
      })
    }, 3000)
    return () => clearInterval(t)
  }, [streaming, currentSessionId])

  const finalize = (model?: { provider: string; id: string }) => {
    // 2026-11-11：收尾是第一优先级——先把"有请求在飞"放掉，发送键无条件恢复。
    // 放在所有 early return 之前：任何一条收尾路径（completed / 看门狗 / 断线 / 后台恢复）
    // 走到这里，按钮都不能再被本地状态机扣着。
    setRequestInFlight(false)
    lastProbeAtRef.current = 0
    // 只有持久化 Run 进入终态才收尾；普通 SSE 断线/错误事件不会结束后台任务。
    // 收尾前强制落盘组装器缓冲，确保最后一截增量不丢
    asmRef.current?.flushNow()
    teardownAssembler()
    const active = activeRunRef.current
    const s = streamRef.current
    const finalId = assistantMsgIdRef.current
    // 2026-09-20：同一轮只收尾一次。finalize 有 6 个调用点（SSE done/error/abort/运行终态…），
    // 重复触发时第一次已把 assistantMsgIdRef 清空，第二次会生成新 id → 追加出**第二条同内容消息**（屏幕上就是"消息出现两次"）。
    // 2026-10-19：守卫从"streamRef.current 引用比较"升级为"runId+assistantId 维度幂等"——
    // updStream 每个事件都换 streamRef.current 引用，done 之后再来 error/恢复路径时 s 已是新对象，引用比较被穿透；
    // 而切走再切回时 restore 以 'run-xxx' 新 id 重连同一个 run，穿透后 appendMessage 写出第二条同内容
    // （id 不同，连 saveMessage 的 put 覆盖都救不了）。同一 run 无论从哪条路径进来都只收尾一次；
    // assistantId 兜底 create 失败等没有 runId 的场景。
    const finalizeKey = active?.runId || finalId || ''
    if (finalizeKey && finalizedStreamRef.current === finalizeKey) return
    if (finalizeKey) finalizedStreamRef.current = finalizeKey
    streamCloseRef.current?.()
    streamCloseRef.current = null
    assistantMsgIdRef.current = null
    pendingModelRef.current = undefined
    if (active) clearActiveRun(active.sessionId)
    activeRunRef.current = null
    if (!s) return
    const scraped = scrapeVideos(s.text)
    const videos = dedupeMediaUrls([...s.videos, ...scraped])
    if (s.text || s.think || s.tools.length || s.notes.length || s.files.length || s.images.length || s.audios.length || videos.length || s.error) {
      const savedId = finalId || ('a' + Date.now())
      appendMessage({
        id: savedId, role: 'assistant',
        text: s.text + (s.error ? `\n\n⚠️ ${friendlyStreamError(s.error)}` : ''),
        preToolText: s.preToolText,
        conclusion: s.conclusion,
        think: s.think, tools: s.tools, notes: s.notes,
        files: s.files, images: s.images, audios: s.audios, videos,
        ts: new Date().toISOString(),
        streaming: false, isDraft: false,
        // 失败原因单独存一份（2026-09-16）：以前只把它拼进 text，于是"失败"看起来只是回复里的一句话；
        // 现在本地库也留 error，刷新后仍渲染成可重试的失败条
        ...(s.error ? { error: friendlyStreamError(s.error), stopReason: 'error' } : {}),
        // ② 主驾引擎随消息存下来（"这条回复是谁在干活"要能回看）
        ...(s.engine ? { engine: s.engine, engineReason: s.engineReason || '' } : {}),
        // 被重写/换模型也要随消息存下来（刷新后仍然看得见"这段不是原模型写的"）
        ...(s.switchedModel ? { switchedModel: s.switchedModel } : {}),
        ...((model || s.model) ? { model: model || s.model } : {}),
        ...(s.requestedModel ? { requestedModel: s.requestedModel } : {}),
      })
      const readAutomatically = !s.error && !!s.text.trim() && autoSpeechEnabled() && document.visibilityState === 'visible'
      if (readAutomatically) {
        speech.finishReply(savedId, s.text)
      }
      // 完成提示音：双声"叮叮"（800Hz 0.1s + 1000Hz 0.15s）
      if (!readAutomatically) try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        gain.gain.value = 0.25
        osc.frequency.value = 800
        osc.start(ctx.currentTime)
        osc.stop(ctx.currentTime + 0.1)
        const osc2 = ctx.createOscillator()
        const gain2 = ctx.createGain()
        osc2.connect(gain2)
        gain2.connect(ctx.destination)
        gain2.gain.value = 0.25
        osc2.frequency.value = 1000
        osc2.start(ctx.currentTime + 0.15)
        osc2.stop(ctx.currentTime + 0.3)
        osc2.onended = () => { void ctx.close() }
      } catch {}
      // 任务完成系统通知（安卓原生桥/Windows Tauri 插件统一入口，见 lib/notify.ts）：
      // 页面不可见（App 在后台/锁屏）或本轮流式期间曾去过后台（哪怕又切回来）都弹，
      // 旧条件只看完成那一瞬间是否在后台，错过了“发送后切到其它 App，回来时刚好生成完成”这种典型场景。
      const shouldNotify = document.visibilityState === 'hidden' || wasBackgroundRef.current
      if (shouldNotify) {
        const preview = (s.text || '').replace(/\s+/g, ' ').trim().slice(0, 60) || (s.error ? `出错：${s.error}` : '有新回复')
        notifyTaskDone(`${personaLabel} · 任务完成`, preview, sessionIdRef.current ? `run:${sessionIdRef.current}` : undefined)
      }
      wasBackgroundRef.current = false // 收尾已处理完，重置供下一轮使用
    }
    streamRef.current = null
    setStream(null)
    mutateMsgs()
    refreshSessions()
  }

  /**
   * 手机端收尾兜底（2026-11-11）：不依赖 SSE 的 completed 事件，去服务端核对一次本轮到底完没完。
   *
   * 三条触发通道：
   *   ① 流结束 / 断线（onEnd / onError）——SSE 这条连接没了；
   *   ② 看门狗 tick：执行中每 3s 检查，8s 没有任何增量才真的去问；
   *   ③ 页面回到前台 resume——立刻问（手机把 SSE 挂起后这是最快的一条路）。
   *
   * 只用轻量态 GET /api/runs/:id/state（常数代价，不读事件流），并且**先确认再加收尾**：
   * 服务端说还在跑就继续等。长工具（出图/出片）几十秒没有事件是常态，本地硬判死会
   * 把还在跑的轮次收掉、续写时再追一条重复消息。桌面端 completed 照常先到，这里只是补路。
   */
  const syncRunState = async (reason: ProbeReason) => {
    const active = activeRunRef.current
    if (!active) return
    if (!isCurrentView() || active.sessionId !== sessionIdRef.current) return
    if (reason === 'tick' && document.hidden) return            // 后台不耗电，回到前台会走 resume
    if (reason === 'tick' && probingRef.current) return          // 上一次核对还没回来
    const now = Date.now()
    if (reason === 'tick' && !shouldProbe({ reason, now, lastEventAt: lastEventAtRef.current, lastProbeAt: lastProbeAtRef.current })) return
    probingRef.current = true
    lastProbeAtRef.current = now
    try {
      const state = await RunsApi.state(active.runId)
      if (!isCurrentView() || activeRunRef.current?.runId !== active.runId) return
      const verdict = closeoutAction(state, { cursor: activeRunRef.current?.lastSeq ?? active.lastSeq })
      if (verdict.action === 'finalize') {
        if (verdict.status !== 'completed') {
          const message = verdict.status === 'stopped' ? '已停止' : '任务执行失败'
          updStream(p => ({ ...p, error: p.error || message }))
        }
        finalize(pendingModelRef.current)
        return
      }
      if (verdict.action === 'resync') {
        // 服务端有我们还没收到的事件（或状态暂时查不到）→ 按游标重连，服务端会补发。
        // 手机把连接挂起后，新连接比等旧连接"自己醒过来"快得多；节流避免网络半死时每 4s 抖一次。
        if (Date.now() - lastResyncAtRef.current < STREAM_RESYNC_MIN_MS) return
        lastResyncAtRef.current = Date.now()
        connectRun(activeRunRef.current as ActiveRunRecord)
      }
      // wait：服务端说还在跑 → 什么都不做，绝不提前收尾
    } catch (error: any) {
      if (!isCurrentView() || activeRunRef.current?.runId !== active.runId) return
      // 404 = 这轮记录已经不存在（服务重启/被清理）：本地再等也等不到 completed，如实收尾。
      if (error?.status === 404) {
        updStream(p => ({ ...p, error: p.error || '任务记录已不存在（服务可能重启过），已结束本地等待。' }))
        finalize(pendingModelRef.current)
        return
      }
      // 其他错误（离线/超时/网关）：重连 SSE，它自带 1.5s 重试；不改本地状态。
      const still = activeRunRef.current
      if (still && still.runId === active.runId && Date.now() - lastResyncAtRef.current >= STREAM_RESYNC_MIN_MS) {
        lastResyncAtRef.current = Date.now()
        connectRun(still)
      }
    } finally {
      probingRef.current = false
    }
  }
  streamSyncRef.current = syncRunState

  const applyRunEvent = (event: RunEvent) => {
    const active = activeRunRef.current
    if (!isCurrentView() || !active || active.sessionId !== sessionIdRef.current) return
    const advanced = advanceRunCursor(active, event)
    if (!advanced.accepted) return
    const nextActive: ActiveRunRecord = { ...active, ...advanced.cursor }
    activeRunRef.current = nextActive
    lastEventAtRef.current = Date.now()
    const d = event.data || {}

    switch (event.type) {
      case 'execution_budget':
        updStream(p => ({ ...p, executionBudget: d }))
        break
      case 'model_selected':
        if (d.requestedModel) updStream(p => ({ ...p, requestedModel: d.requestedModel }))
        break
      case 'model_used':
        if (d.model) {
          pendingModelRef.current = d.model
          updStream(p => ({ ...p, model: d.model, requestedModel: d.requestedModel || p.requestedModel }))
        }
        break
      case 'response_replace':
        asmRef.current?.replaceResponse(String(d.text || ''), String(d.think || ''))
        break
      case 'subagent_started':
      case 'subagent_finished':
        updStream(p => ({ ...p, notes: [...p.notes, `研究员·${workRole(String(d.agent || 'analyst'))} · ${event.type === 'subagent_started' ? '开始调研' : d.status === 'failed' ? '执行失败' : '已返回，待主角色核对'}`].slice(-40) }))
        break
      case 'subagent_tool':
        // 只读研究员每次查证都留一行：在读哪个文件、搜什么（2026-10-05，让"派出去的人在干什么"看得见）
        updStream(p => ({ ...p, notes: [...p.notes, `研究员·${workRole(String(d.agent || 'analyst'))} · ${workTool(String(d.tool || ''))}${d.target ? ' ' + String(d.target).slice(0, 80) : ''}${d.isError ? '（未成功）' : ''}`].slice(-40) }))
        break
      case 'nav': {
        // 2026-11-01：她说"打开任务清单"，前端直接切页
        const route = String(d.route || '')
        if (route) {
          location.hash = String(d.href || `#/${route}`)
          updStream(p => ({ ...p, notes: [...p.notes, String(d.text || `正在打开${route}`)] }))
        }
        break
      }
      case 'engine_selected': {
        // ② 每轮标出"主驾引擎 + 原因"（2026-09-16）：服务端一直有这个事件，
        // 但前端以前把它丢了——于是"切个模型怎么连引擎和脾气都变了"全靠猜。
        const engine = String(d.engine || '')
        if (engine) updStream(p => ({ ...p, engine, engineReason: String(d.reason || '') }))
        break
      }
      case 'model_switched': {
        // 回答被重写/换模型了，必须让用户看见（他原话："静默换成 agnes 3.0"）
        const id = String(d.id || '')
        if (id) {
          pendingModelRef.current = { provider: String(d.provider || ''), id }
          updStream(p => ({
            ...p,
            model: { provider: String(d.provider || ''), id },
            requestedModel: d.requestedModel || p.requestedModel,
            switchedModel: { provider: String(d.provider || ''), id, sameModel: d.sameModel === true, reason: String(d.reason || '') },
          }))
        }
        break
      }
      case 'delta':
      case 'message': {
        const text = d.text || d.delta?.text || ''
        // 组装器负责阶段分流（工具前/结论区）与 16ms 合帧；text 快照仍为完整逻辑文本
        if (text) asmRef.current?.addDelta(text)
        break
      }
      case 'think': {
        const text = d.think || d.text || ''
        if (text) asmRef.current?.addThink(text)
        break
      }
      case 'think_end':
        asmRef.current?.endThink()
        break
      case 'tool': {
        const id = d.id || `t${event.seq}`
        asmRef.current?.toolStart({ ...d, id })
        break
      }
      case 'tool_output':
        asmRef.current?.toolOutput(d.id, d.text || '')
        break
      case 'tool_end':
        asmRef.current?.toolEnd(d.id, !!d.isError, d.output)
        break
      case 'file':
        if (d.path) updStream(p => ({ ...p, files: [...p.files, { path: d.path, name: d.name }] }))
        break
      case 'image':
        if (d.data) updStream(p => ({ ...p, images: [...p.images, toDataUri(d.data, d.mimeType)] }))
        break
      case 'media':
        if (d.type === 'image' && d.url) updStream(p => ({ ...p, images: dedupeMediaUrls([...p.images, d.url]) }))
        else if (d.type === 'audio' && d.url) updStream(p => ({ ...p, audios: dedupeMediaUrls([...p.audios, d.url]) }))
        else if (d.type === 'video' && d.url) {
          updStream(p => {
            const k = mediaPathKey(d.url)
            if (k && p.videos.some(u => mediaPathKey(u) === k)) return p
            return { ...p, videos: [...p.videos, d.url] }
          })
        }
        break
      case 'resumed':
        if (Number.isSafeInteger(d.attempt) && d.attempt > (nextActive.attempt ?? 0)) {
          nextActive.attempt = d.attempt
          updStream(p=>({...p}))
        }
        break
      case 'recovery_scheduled':
        updStream(p => ({ ...p, notes: [...p.notes, d.message || '正在后台接续任务…'] }))
        break
      case 'note':
        updStream(p => ({ ...p, notes: [...p.notes, d.text || d.note || ''].filter(Boolean) }))
        break
      case 'steer_unused':
        updStream(p => ({ ...p, notes: [...p.notes, '插话到的时候这一轮已在收尾，没来得及用上；需要的话直接再发一条。'] }))
        break
      case 'emotion':
        if (d.state && typeof d.state.valence !== 'undefined') publishEmotion(d.state)
        break
      case 'confirm':
        setConfirm({ id: d.id, toolName: d.toolName, reason: d.reason, args: d.args || {}, sessionId: d.sessionId || '', expiresAt: d.expiresAt })
        break
      case 'done':
      case 'finish':
        if (d.model) pendingModelRef.current = d.model
        if (d.model || d.requestedModel) updStream(p => ({ ...p, model: d.model || p.model, requestedModel: d.requestedModel || p.requestedModel }))
        break
      case 'error':
        updStream(p => ({ ...p, error: friendlyStreamError(d.message || d.error || '未知错误') }))
        asmRef.current?.flushNow()
        break
      case 'failed':
        updStream(p => ({ ...p, error: p.error || friendlyStreamError(d.message || '任务执行失败') }))
        asmRef.current?.flushNow()
        finalize(pendingModelRef.current)
        break
      case 'stopped':
        updStream(p => ({ ...p, error: p.error || '已手动停止', tools: p.tools.map(t => t.status === 'running' ? { ...t, running: false, status: 'canceled' } : t) }))
        asmRef.current?.flushNow()
        finalize(pendingModelRef.current)
        break
      case 'interrupted': {
        const notice = interruptionNotice(d)
        if (d.model) pendingModelRef.current = d.model
        updStream(p => ({ ...p, error: p.error || notice.error, notes: notice.note && !p.notes.includes(notice.note) ? [...p.notes, notice.note] : p.notes, tools: p.tools.map(t => t.status === 'running' ? { ...t, running: false, status: 'canceled' } : t) }))
        asmRef.current?.flushNow()
        finalize(pendingModelRef.current)
        break
      }
      case 'session_updated':
        // 后端已提交 JSONL；先更新侧栏的预览/时间/消息数。
        // 正文仍由 completed 收尾后刷新，避免实时 assistant 与服务端历史短暂双渲染。
        refreshSessions()
        break
      case 'completed':
        finalize(pendingModelRef.current)
        break
    }
    scroll()
  }

  const connectRun = (record: ActiveRunRecord) => {
    // 2026-10-24：重连时先给一句可见状态，别让用户对着空白猜
    if (record.status === 'running' && !(record.stream?.text || '').trim()) {
      updStream((p) => ({ ...p, notes: p.notes.includes('正在恢复上一轮输出…') ? p.notes : [...p.notes, '正在恢复上一轮输出…'] }))
    }
    // Keep the background task recoverable in its own session, even after leaving.
    saveActiveRun(record)
    if (!isCurrentView() || record.sessionId !== sessionIdRef.current) return
    streamCloseRef.current?.()
    activeRunRef.current = record
    assistantMsgIdRef.current = record.assistantMessageId
    streamRef.current = record.stream
    setStream({ ...record.stream })
    setRequestInFlight(true)          // 有轮次在飞（刷新恢复后发送键也应该是"停止"）
    lastEventAtRef.current = Date.now()
    lastProbeAtRef.current = 0
    // 断线恢复：把快照灌回组装器，游标之后的新事件在快照基础上继续累加（不重复、不丢段）
    makeAssembler()?.hydrate(record.stream)
    streamCloseRef.current = RunsApi.stream(
      record.runId,
      record.lastSeq,
      applyRunEvent,
      () => {
        if (!isCurrentView() || activeRunRef.current?.runId !== record.runId) return
        lastEventAtRef.current = Date.now()
        updStream(p => ({ ...p, notes: p.notes.includes('连接中断，正在恢复…') ? p.notes : [...p.notes, '连接中断，正在恢复…'] }))
        // 2026-11-11：连接断了不等于任务没跑完 —— 手机端 completed 常常就是丢在这一下。
        // 立刻核对一次服务端状态：完了就收尾，没完就让 SSE 自己 1.5s 后重连。
        void streamSyncRef.current('error')
      },
      // 流被服务端正常关掉（reader done）：同样不能只等下一帧事件。
      () => { void streamSyncRef.current('end') },
    )
  }

  useEffect(() => {
    if (!currentSessionId) return
    let alive = true
    const restore = async () => {
      let record = loadActiveRun(currentSessionId)
      if (record?.ownerScope && record.ownerScope !== profile) record = null
      if (!record) {
        const overview = await RunApi.overview(currentSessionId)
        const active = overview.active.find(run => run.sessionId === currentSessionId)
        if (!alive || activeRunRef.current || !active) return
        record = { runId: active.id, sessionId: currentSessionId, status: 'running', lastSeq: 0, assistantMessageId: `run-${active.id}`, stream: emptyStream() }
      }
      // 2026-10-25：先问轻量 state，再决定要不要读全量。
      // 真实现状是：刷新时"这轮我离开前就已经跑完了"占绝大多数，而下面 RunsApi.get 会把
      // 整条事件流读出来做摘要+解释——只为回答"完没完"。state 是常数代价，先问它。
      // 只有三种情况才走重路径：还在跑（要从 0 重放补正文）、漏了事件（要重放补齐）、
      // interrupted（要它的恢复/中断说明，那是解释器给的，轻量态里没有）。
      let state = null
      try { state = await RunsApi.state(record.runId) } catch {}
      if (!alive || !isCurrentView() || activeRunRef.current || streamRef.current) return
      if (state?.done && state.status !== 'interrupted' && state.lastSeq <= record.lastSeq) {
        activeRunRef.current = record
        assistantMsgIdRef.current = record.assistantMessageId
        streamRef.current = record.stream
        setStream({ ...record.stream })
        if (state.status !== 'completed') {
          const error = state.status === 'stopped' ? '已停止' : '任务执行失败'
          updStream(p => ({ ...p, error: p.error || error }))
        }
        finalize()
        return
      }
      const run = await RunsApi.get(record.runId)
      if (!alive || !isCurrentView() || activeRunRef.current || streamRef.current) return
      // 2026-10-24：快照可能不完整（localStorage 配额、字段裁剪），恢复时从 0 重放事件日志重建正文。
      // 之前只用 record.lastSeq，快照一旦缺失就只剩空白，用户以为任务丢了。
      // 2026-11-19：从 0 重放就得从空白开始——以前留着快照里的半段正文再重放一遍，前半段会出现两次。
      if (!isTerminalRunStatus(run.status)) record = { ...record, lastSeq: 0, stream: emptyStream() };
      // 恢复/切会话只补正文，不把持久化事件重放变成自动朗读历史。
      speech.skipReply(record.assistantMessageId)
      if (isTerminalRunStatus(run.status) && run.lastSeq <= record.lastSeq) {
        activeRunRef.current = record
        assistantMsgIdRef.current = record.assistantMessageId
        streamRef.current = record.stream
        setStream({ ...record.stream })
        if (run.status !== 'completed') {
          const notice = run.status === 'interrupted' ? interruptionNotice(run) : { error: run.status === 'stopped' ? '已停止' : '任务执行失败' }
          updStream(p => ({ ...p, error: p.error || notice.error, notes: notice.note && !p.notes.includes(notice.note) ? [...p.notes, notice.note] : p.notes }))
        }
        finalize()
        return
      }
      connectRun({ ...record, status: run.status, attempt:run.checkpoint?.attempt, ownerScope:profile, goal:run.input?.messagePreview })
    }
    restore().catch(() => {
      // A transient lookup failure is not proof the task is gone. Keep its
      // recovery cursor, and never erase a newer task created while awaiting.
    })
    return () => { alive = false; streamCloseRef.current?.(); streamCloseRef.current = null }
  }, [currentSessionId, profile]) // eslint-disable-line react-hooks/exhaustive-deps

  const runCommand = async (cmd: string) => {
    if (cmd === '/new') {
      try { const d = await SessionsApi.create(); sessionIdRef.current = d.id; selectSession(d.id); void refreshSessions() } catch { toast('新建会话失败，请重试', 'error') }
      return
    }
    if (cmd === '/legacy') { window.location.href = '/?legacy=1'; return }
    const tips: Record<string, string> = {
      '/help': '可用命令：/new 新建会话 · /lx 记灵犀（如 /lx 加个时间轴视图） · /legacy 旧版界面 · /compact 压缩上下文（暂未接入） · /stats 统计（暂未接入）',
      '/compact': '/compact 暂未接入 React 版，可到旧版界面使用（/?legacy=1）',
      '/stats': '/stats 暂未接入 React 版，可到旧版界面使用（/?legacy=1）',
    }
    updateMessages(prev => [...prev, { id: 'sys' + Date.now(), role: 'system', text: tips[cmd] || `未知命令 ${cmd}`, ts: new Date().toISOString() }])
  }

  const creatingSessionRef = useRef(false)
  const pendingSendRef = useRef<{ sessionId: string; owner: string; raw: string; files: FileAttachment[]; onSaved?: () => void } | null>(null)
  const [outboxRevision, refreshOutbox] = useState(0)
  const [unsaved, setUnsaved] = useViewState<Outgoing | null>(viewOwner, null)
  const send = async (raw: string, attachFiles: FileAttachment[] = [], onSaved?: () => void, original?: Outgoing, modelKey = currentModel) => {
    const content = raw.trim(); if (!content || streamRef.current) return
    speech.stop()
    let sid = currentSessionId
    if (!sid) {
      if (creatingSessionRef.current) return
      creatingSessionRef.current = true
      try {
        const d = await SessionsApi.create()
        if (!isCurrentView() || sessionIdRef.current) return
        pendingSendRef.current = { sessionId: d.id, owner: viewOwnerRef.current, raw, files: attachFiles, onSaved }
        sessionIdRef.current = d.id
        selectSession(d.id)
        void refreshSessions()
      } catch { if (isCurrentView()) toast('新建会话失败，请重试', 'error') }
      finally { creatingSessionRef.current = false }
      return // The committed new view sends with its own state, never this stale closure.
    }
    if (sessionIdRef.current !== sid) return
    if (original && (original.body.sessionId !== sid || original.scope !== currentScope())) return
    const sendOwner = viewOwnerRef.current
    const ownsSend = () => viewOwnerRef.current === sendOwner && sessionIdRef.current === sid
    // 灵犀速记：/lx 灵感内容 → 记入「我的灵感」，不进对话流、不发给模型
    if (content === '/lx' || content.startsWith('/lx ')) {
      const text = content.slice(3).trim()
      if (!text) { toast('用法：/lx 后面跟上灵感内容', 'error'); return }
      LingXiApi.add({ text, source: 'user' })
        .then(() => { onSaved?.(); toast('✨ 已记入灵犀·我的灵感') })
        .catch(() => toast('灵犀记录失败', 'error'))
      return
    }
    // 用户消息防丢：引擎 agent.prompt 会自动把用户消息写入会话 JSONL（消息完成时 appendMessage），
    // 这里绝不能再手动预写一份到 JSONL——否则同一条 user 被写两份、parentId 相同，正是「重复+套旧答案」的根因。
    // 但前端自己的 IndexedDB 与服务端 JSONL 完全独立，写本地不会与引擎冲突，因此用 appendMessage 同时存本地。
    let params: { temperature?: number; top_p?: number } | undefined
    try { params = JSON.parse(localStorage.getItem('pi_params') || 'null') || undefined } catch {}
    const item = original || newMessage(currentScope(), {
      continuity: true, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      sessionId: sid, message: content, model: modelKey === 'auto/auto' ? undefined : modelKey,
      files: attachFiles.length ? attachFiles : undefined, params,
    })
    const assistantMessageId = 'a' + item.id
    originRef.current = item
    const initialStream = emptyStream()
    assistantMsgIdRef.current = assistantMessageId
    wasBackgroundRef.current = false
    streamRef.current = initialStream
    setStream({ ...initialStream })
    setRequestInFlight(true)
    lastEventAtRef.current = Date.now()
    lastProbeAtRef.current = 0
    makeAssembler()
    const release = () => {
      if (!ownsSend() || assistantMsgIdRef.current !== assistantMessageId || activeRunRef.current) return
      setRequestInFlight(false)
      teardownAssembler()
      assistantMsgIdRef.current = null
      streamRef.current = null
      setStream(null)
    }
    let stored = !!original
    try {
      if (!stored) {
        await messageStorage.add(item)
        stored = true
        onSaved?.()
        if (ownsSend() && item.scope === currentScope()) {
          appendMessage({ id: 'u' + item.id, role: 'user', text: content, files: item.body.files, ts: new Date(item.at).toISOString() })
          scroll(true)
        }
      }
      const { receipt: created } = await deliver(item, messageStorage, currentScope,
        body => RunsApi.create(body), RunsApi.receipt)
      if (!created) { release(); return }
      if ('control' in created) {
        if (!ownsSend()) return
        release()
        if (!await appendMessage({ id: assistantMessageId, role: 'assistant', text: created.control, ts: new Date().toISOString() })) return
        if (ownsSend()) scroll()
      } else {
        const record: ActiveRunRecord = {
          runId: created.runId, sessionId: sid, lastSeq: 0, status: created.status,
          assistantMessageId, stream: initialStream, attempt:0, ownerScope:item.scope, goal:item.body.message.slice(0,500),
        }
        if (!ownsSend()) {
          if (sessionIdRef.current === sid) return
          if (!loadActiveRun(sid)) saveActiveRun(record)
        } else {
          connectRun(record)
          scroll()
        }
        if (loadActiveRun(sid)?.runId !== record.runId) return
      }
      await messageStorage.transition({ ...item, state: 'pending' }, null)
    } catch {
      release()
      if (!ownsSend()) return
      if (!stored && !onSaved) setUnsaved(item)
      toast(stored ? '请核对消息结果，勿重复发送' : '未能保存，消息没有发送，请检查本机存储', 'error')
    } finally {
      refreshOutbox(n => n + 1)
    }
  }
  const checkMessage = async (item: Outgoing) => {
    const here = () => isCurrentView() && sessionIdRef.current === item.body.sessionId && currentScope() === item.scope
    if (!here() || item.state !== 'pending') return false
    const { receipt } = await deliver(item, messageStorage, currentScope, RunsApi.create, RunsApi.receipt)
    if (!receipt || !here()) return false
    const assistantMessageId = 'a' + item.id
    if ('control' in receipt) {
      if (!await appendMessage({ id: assistantMessageId, role: 'assistant', text: receipt.control, ts: new Date(item.at).toISOString() })) return false
    } else if (finalizedStreamRef.current !== receipt.runId) {
      const cursor = loadActiveRun(item.body.sessionId)
      if (cursor && cursor.runId !== receipt.runId) return false
      if (!activeRunRef.current && !streamRef.current) {
        const record = cursor || { ...receipt, assistantMessageId, stream: emptyStream(), attempt:0, ownerScope:item.scope, goal:item.body.message.slice(0,500) }
        speech.skipReply(record.assistantMessageId)
        connectRun(record)
      }
      if (loadActiveRun(item.body.sessionId)?.runId !== receipt.runId) return false
    }
    await messageStorage.transition(item, null)
    return true
  }
  // 选项卡片（GenUI choice）点了 = 你的下一句话；流式中 send 自己会挡掉
  useEffect(() => {
    const launch = launchRef?.current
    if (!launchRef || !launch || launch.sessionId !== currentSessionId) return
    launchRef.current = null
    void send(launch.text, launch.files, undefined, undefined, launch.model)
  }, [currentSessionId, launchRef])
  const sendRef = useRef(send)
  sendRef.current = send
  useEffect(() => {
    const onReply = (e: Event) => {
      const text = String((e as CustomEvent).detail?.text || '')
      if (!text) return
      if (streamRef.current) { toast('小语还在回答，等这句说完再选'); return }
      void sendRef.current(text)
    }
    window.addEventListener(CHOICE_EVENT, onReply)
    return () => window.removeEventListener(CHOICE_EVENT, onReply)
  }, [])
  const flushPendingSend = () => {
    const pending = pendingSendRef.current
    if (!pending) return
    if (pending.sessionId !== currentSessionId) {
      if (pending.owner !== viewOwner) pendingSendRef.current = null
      return
    }
    pendingSendRef.current = null
    void send(pending.raw, pending.files, pending.onSaved)
  }
  // Runs after session teardown/restore effects, using the new session's closures.
  useEffect(flushPendingSend, [currentSessionId]) // eslint-disable-line react-hooks/exhaustive-deps

  // 失败重试（2026-09-16）：这一轮的 assistant 报错了，就把它前面最近那条用户消息重发一次。
  // 之前失败是"静默"的：记录被后端滤掉、界面什么都不显示，用户只能自己猜着重打一遍。
  const retryFailed = (m: ChatMessage) => {
    const i = messages.findIndex(x => x.id === m.id)
    for (let j = (i < 0 ? messages.length : i) - 1; j >= 0; j--) {
      const prev = messages[j]
      if (prev.role === 'user' && (prev.text || '').trim()) {
        const files = prev.files || []
        if (!files.every(f => 'content' in f && typeof f.content === 'string')) {
          toast('附件原件已不可用，请重新附加后发送', 'error')
          return
        }
        void send(prev.text, files as FileAttachment[])
        return
      }
    }
  }

  // “重开”是从当前助手消息创建独立分支会话，不再把原问题机械重发一遍。
  const branchFromMessage = async (m: ChatMessage) => {
    const sid = sessionIdRef.current
    if (!sid || !m?.id || m.id.startsWith('__')) { toast('当前消息还不能创建分支', 'error'); return }
    try {
      const source = sessions.find(s => s.id === sid)
      const name = `分支 · ${(source?.name || '当前会话').slice(0, 60)}`
      const branched = await SessionsApi.branchSession(sid, m.id, name)
      sessionIdRef.current = branched.id
      selectSession(branched.id)
      await refreshSessions()
      toast(`已从这条回复创建分支会话：${branched.name}`, 'ok')
    } catch (error: any) {
      toast(`创建分支失败：${error?.message || error}`, 'error')
    }
  }

  const stop = async () => {
    const active = activeRunRef.current
    if (!active || active.status === 'stopping') return
    activeRunRef.current = { ...active, status: 'stopping' }
    saveActiveRun(activeRunRef.current)
    updStream(p => ({ ...p, notes: [...p.notes, '正在停止任务…'] }))
    try { await RunsApi.stop(active.runId) }
    catch (error: any) {
      if (!isCurrentView() || activeRunRef.current?.runId !== active.runId) return
      updStream(p => ({ ...p, error: `停止失败：${error?.message || error}` }))
      activeRunRef.current = active
      saveActiveRun(active)
    }
  }

  // 中途插话：任务跑着时输入框不锁，发出去的话在下一步模型调用前送达，不用停掉重派。
  const steer = async (raw: string, files: FileAttachment[] = [], target?: string) => {
    const text = raw.trim()
    if ((!text && !files.length) || !isCurrentView()) return false
    const active = activeRunRef.current
    const origin = originRef.current
    const sessionId = sessionIdRef.current
    if (!sessionId || (!active && !origin)) { toast('无法确认原任务，补充仍在输入框。', 'error'); return false }
    if (currentScope() !== profile || (target && target !== assistantMsgIdRef.current + ':' + (active?.attempt ?? 0)) ||
        (active ? active.sessionId !== sessionId || active.ownerScope !== profile || active.attempt == null ||
          !['running','queued'].includes(active.status) :
          origin?.scope !== profile || origin.body.sessionId !== sessionId || assistantMsgIdRef.current !== 'a' + origin.id)) {
      toast('原任务或登录已变化，请核对后再发。','error')
      return false
    }
    try {
      await queueSupplement({ scope:profile, sessionId, runId:active?.runId, attempt:active?.attempt ?? 0,
        origin:active ? undefined : origin?.body, goal:active ? active.goal : origin?.body.message.slice(0,500),
        message:text, files:files.map(f=>({...f})) })
      refreshOutbox(n=>n+1)
      return true
    } catch (error: any) {
      if (isCurrentView()) toast(error instanceof RangeError ? error.message : '本机未保存补充，请检查存储空间。','error')
      return false
    }
  }

  const resumeRun = async (run: RunSummary) => {
    if (streamRef.current || !run?.id || run.sessionId !== sessionIdRef.current) return
    try {
      const resumed = await RunsApi.resume(run.id)
      const stream = emptyStream()
      const assistantMessageId = 'a' + (Date.now() + 1)
      connectRun({
        runId: run.id,
        sessionId: run.sessionId,
        lastSeq: resumed.lastSeq || 0,
        attempt:resumed.checkpoint?.attempt, ownerScope:profile, goal:resumed.input?.messagePreview,
        status: resumed.status,
        assistantMessageId,
        stream,
      })
    } catch (error: any) {
      if (isCurrentView()) toast(`继续任务失败：${error?.message || error}`, 'error')
    }
  }

  // 危险操作确认：后端弹 confirm 事件 → 用户点允许/拒绝 → 回传后端（resolve 审批 allow/reject）
  const answerConfirm = async (ok: boolean) => {
    const c = confirm
    setConfirm(null)
    if (!c || !c.id || !c.sessionId) return
    try { await ConfirmApi.answer(c.sessionId, c.id, ok) } catch (e: any) { toast(e?.message || '确认回传失败，请重试', 'error') }
  }

  // SendBox 把转写文本填进输入框的回调通道；语音输入：录音 → /api/asr 转写 → 填入输入框
  const voiceTextRef = useRef<((t: string) => void) | null>(null)
  const [voiceBusy, setVoiceBusy] = useState(false)
  const voiceRequestRef = useRef(0)
  useEffect(() => {
    setVoiceBusy(false)
    return () => { voiceRequestRef.current++; voiceTextRef.current = null }
  }, [currentSessionId])
  const handleVoice = async (dataB64: string, format: string) => {
    const request = ++voiceRequestRef.current
    setVoiceBusy(true)
    try {
      const d = await AsrApi.transcribe(dataB64, format)
      if (request !== voiceRequestRef.current) return
      if (d.text) voiceTextRef.current?.(d.text)
      else throw new Error('未识别到内容')
    } catch (e: any) {
      if (request !== voiceRequestRef.current) return
      updateMessages(prev => [...prev, { id: 'sysasr' + Date.now(), role: 'system', text: `语音识别失败：${e?.message || e}`, ts: new Date().toISOString() }])
    } finally { if (request === voiceRequestRef.current) setVoiceBusy(false) }
  }

  // ⚠️ 先 selectSession，再后台刷新列表：原先 `await refreshSessions()` 挡在 selectSession 前面，
  //    列表刷新一慢（会话多时 /api/sessions 要扫盘），currentSessionId 就有几秒是空的——
  //    这几秒里点附件上传就会不带 sessionId（服务端只能猜 → 卡片落到别的会话 → "传上去看不见"）。
  const newSession = async () => {
    try {
      const d = await SessionsApi.create()
      sessionIdRef.current = d.id
      selectSession(d.id)
      void refreshSessions()
    } catch { toast('新建会话失败，请重试', 'error') }
  }
  // 会话就绪兜底：state 还没落地时，上传/发送前问这里要一个真实 id（新建+选中后立刻返回）
  const ensureSessionId = useCallback(async (): Promise<string | null> => {
    if (sessionIdRef.current) return sessionIdRef.current
    if (currentSessionId) { sessionIdRef.current = currentSessionId; return currentSessionId }
    try {
      const d = await SessionsApi.create()
      sessionView.current.adopt(d.id)
      sessionIdRef.current = d.id
      selectSession(d.id)
      void refreshSessions()
      return d.id
    } catch { return null }
  }, [currentSessionId, refreshSessions, selectSession])
  const openPanel = (p: string) => window.dispatchEvent(new CustomEvent('pi-open-panel', { detail: p }))
  const openWorkshop = (tab: 'image' | 'ppt') => {
    try { localStorage.setItem('pi_workshop_tab', tab) } catch {}
    location.hash = '#/workshop'
  }
  const welcomeActions = [
    { Icon: ImagePlus, label: 'AI 绘画', act: () => openWorkshop('image') },
    { Icon: Presentation, label: '生成 PPT', act: () => openWorkshop('ppt') },
    { Icon: Clock4, label: '定时任务', act: () => { location.hash = '#/tasks' } },
    { Icon: Database, label: '会话管理', act: () => { location.hash = '#/sessiondb' } },
    { Icon: SquareTerminal, label: '终端', act: () => openPanel('terminal') },
  ]
  const openPalette = () => window.dispatchEvent(new Event('pi-open-palette'))
  const searchCommand = (
    <button type="button" className={studio ? undefined : 'btn-tool'} onClick={openPalette} title="搜索命令">
      <Command className="w-4 h-4" strokeWidth={1.8} />搜索命令
    </button>
  )
  const welcome = studio ? (
    <div className="scene-welcome">
      <div className="scene-chat-actions chat-reading-column">
        {sidebarHidden && (
          <button type="button" onClick={newSession}>
            <Plus size={16} />新建会话
          </button>
        )}
        {compactHeader && searchCommand}
      </div>
      <ChatWelcome insert={text=>insertSupplement.current?.(text)} />
    </div>
  ) : (
    <div className="chat-welcome chat-workstart">
      <div className="chat-reading-column">
        <div className="workstart-hero">
          <div className="workstart-identity">
            <span className="workstart-mark"><BrandMark size={48} /></span>
            <h1>元枢</h1>
          </div>
          <div className="workstart-cta">
            <button type="button" className="btn-primary" onClick={newSession}>
              <Plus className="w-4 h-4" strokeWidth={2.2} />开始新对话
            </button>
            {searchCommand}
          </div>
        </div>
        <section className="workstart-actions" aria-labelledby="quick-actions-title">
          <h2 id="quick-actions-title">快捷入口</h2>
          <div className="workstart-command-grid">
            {welcomeActions.map(({ Icon, label, act }) => (
              <button type="button" key={label} onClick={act} className="workstart-command">
                <Icon className="w-[18px] h-[18px]" strokeWidth={1.8} />
                <span>{label}</span>
                <ChevronRight className="workstart-chevron w-4 h-4" strokeWidth={1.8} />
              </button>
            ))}
          </div>
        </section>
        <MorningPanel />
        <GoalLoopPanel />
      </div>
    </div>
  )

  const idleWarned = idleSeconds * 1000 >= IDLE_WARN_MS && streaming
  const wait = waitStatus({
    streaming, idleSeconds,
    think: stream?.think || '', thinkDone: !!stream?.thinkDone,
    tools: stream?.tools || [], hasText: !!stream?.text,
  })

  // 情绪指示器：与工作台共用 emotion-live，SSE 写回同一份缓存
  const [agentStatus, setAgentStatus] = useState<'idle'|'busy'|'error'>('idle')
  // 后台执行探测：轮询服务端 busy 会话表——本页没在流式但后台/他端在跑也要亮灯（用户靠它判断小语是否在工作）
  const [remoteBusy, setRemoteBusy] = useState<'self' | 'other' | null>(null)
  useEffect(() => {
    let alive = true
    let failCount = 0
    const tick = async () => {
      try {
        const d = await AgentStatusApi.get()
        if (!alive) return
        failCount = 0
        const busy = d.busy || []
        if (!busy.length) setRemoteBusy(null)
        else if (currentSessionId && busy.some(b => b.id === currentSessionId)) setRemoteBusy('self')
        else setRemoteBusy('other')
      } catch {
        if (++failCount > 3 && alive) setRemoteBusy(null) // 连续失败按空闲显示，不误报
      }
    }
    tick()
    const t = setInterval(tick, 4000)
    return () => { alive = false; clearInterval(t) }
  }, [currentSessionId])

  // 派发状态：本地流式 / 后台任一会话在跑 → busy（红点脉动）；stream.error → error；其余 idle
  useEffect(() => {
    if (stream?.error) setAgentStatus('error')
    else if (stream || remoteBusy) setAgentStatus('busy')
    else setAgentStatus('idle')
  }, [stream, remoteBusy])
  // 安卓原生桥接：将全局忙/闲状态同步给桌面小组件（没有 YuanshuBridge 时（桌面/网页版）静默跳过）
  useEffect(() => {
    try { (window as any).YuanshuBridge?.setStatus?.(agentStatus) } catch {}
  }, [agentStatus])
  const busyFromBackground = !stream && remoteBusy === 'other'
  const currentSessionName = sessions.find(session => session.id === currentSessionId)?.name || '元枢会话'
  const exportSession = async (format: 'html' | 'jsonl') => {
    if (!currentSessionId || exportingFormat) return
    setExportOpen(false)
    setExportingFormat(format)
    try {
      const safeName = currentSessionName.replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 64) || '元枢会话'
      await downloadApiFile(SessionsApi.export(currentSessionId, format), safeName + '.' + format)
      toast('会话已导出为 ' + format.toUpperCase(), 'ok')
    } catch (error: any) {
      toast('导出失败：' + (error?.message || '请稍后重试'), 'error')
    } finally {
      setExportingFormat(null)
    }
  }
  // 四色语义：绿=就绪 红=本页执行 橙=后台执行 品红闪=异常（看颜色一眼明白）
  const dotCls = agentStatus === 'busy' ? (busyFromBackground ? 'status-dot-bg' : 'status-dot-busy') : `status-dot-${agentStatus}`
  const liveCls = agentStatus === 'busy' ? (busyFromBackground ? 'status-pill-live-bg' : 'status-pill-live-busy') : agentStatus === 'error' ? 'status-pill-live-error' : ''

  return (
    <ChatMediaProvider key={sessionViewKey} sessionId={currentSessionId || ''} messages={[...normalMessages, ...(stream ? [stream] : draftMsg ? [draftMsg] : [])]}>
    <RealtimeCall key={sessionViewKey} open={voiceOpen} onClose={closeVoiceView} name={personaLabel}
      sessionId={currentSessionId} ensureSession={ensureSessionId} disabled={!!stream || voiceBusy} needsApproval={!!confirm} />
    <div className="relative flex-1 flex flex-col min-w-0 min-h-0" data-chat-content inert={voiceOpen} hidden={voiceOpen} style={voiceOpen ? { display: 'none' } : undefined}>
      {/* 下拉刷新指示器（移动端触屏；锚定头部下方，平时 opacity:0 不占位） */}
      <div aria-hidden
        className="pointer-events-none absolute z-[var(--pi-z-toast)] left-1/2 -translate-x-1/2 top-[52px] w-9 h-9 rounded-full border border-pi-border bg-pi-bg1 shadow-xl grid place-items-center"
        style={pull.indicatorStyle}>
        <RefreshCw className={`w-4 h-4 text-pi-dim ${pull.spin ? 'animate-spin' : ''}`} strokeWidth={2} />
      </div>
      {/* 顶栏：手机端 48px（原来 56px 加上状态栏显得顶部过高），≥640px 回到 56px */}
      <div className="chat-topbar flex items-center px-4 sm:px-5 h-10 sm:h-14 border-b border-pi-border flex-shrink-0 gap-2">
        {sessionsTrigger}
        <div className="font-medium text-[15px] text-pi-text min-w-0 truncate">{compactHeader ? personaLabel : '对话'}</div>
        <div className="ml-auto" />
        {/* 执行状态（对标老版 .status-pill；aria-live 让屏幕阅读器感知流式开始/结束）*/}
        <div role="status" aria-live="polite" className={`status-pill text-[11px] text-pi-dim flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${liveCls}`}>
          <span className={`status-dot ${dotCls} w-[7px] h-[7px] rounded-full flex-shrink-0`} />
          <span>{agentStatus === 'busy' ? (busyFromBackground ? '后台执行中' : '执行中') : agentStatus === 'error' ? '异常' : '就绪'}</span>
        </div>
        {/* 右栏开关：紧贴状态胶囊（桌面端；原 fixed 悬浮层会遮挡头部） */}
        {compactHeader && onRightPanel && <button className="ys-chat-tool" aria-label="新建对话" onClick={newSession}><Plus size={19}/></button>}
        {!compactHeader && onRightPanel && (
          <button
            aria-label="打开TUI终端" title="TUI 终端"
            onClick={() => { if (rightPanel !== 'chat') onRightPanel('chat'); onRightPanel('tui') }}
            className={`text-[11px] px-2.5 py-1 rounded-pi-sm border flex items-center gap-1 flex-shrink-0 transition-colors duration-150 ${
              rightPanel === 'tui'
                ? 'bg-pi-accent text-pi-on-accent border-pi-accent'
                : 'border-pi-border-soft bg-pi-bg2/60 text-pi-dim hover:text-pi-text'}`}
          >TUI</button>
        )}
        {onRightPanel && (
          <button
            aria-label={compactHeader ? '打开工作区' : '切换右栏'}
            aria-pressed={rightPanel !== 'chat'}
            title={rightPanel !== 'chat' ? '收起右栏' : '打开右栏'}
            onClick={() => onRightPanel(rightPanel === 'chat' ? 'workspace' : 'chat')}
            className={`text-[11px] px-2.5 py-1 rounded-pi-sm border flex items-center gap-1 flex-shrink-0 transition-colors duration-150 ${
              rightPanel && rightPanel !== 'chat'
                ? 'bg-pi-accent text-pi-on-accent border-pi-accent'
                : 'border-pi-border-soft bg-pi-bg2/60 text-pi-dim hover:text-pi-text glow-hover'}`}
            >
            <PanelRight size={compactHeader ? 18 : 15} strokeWidth={2} />
            {!compactHeader && (rightPanel !== 'chat' ? RIGHT_PANEL_LABELS[rightPanel || 'workspace'] || '工作区' : '工作区')}
          </button>
        )}
        <div className="chat-export-wrap">
          <button
            type="button"
            className="chat-export-trigger"
            aria-haspopup="menu"
            aria-expanded={exportOpen}
            aria-label="导出会话"
            title={currentSessionId ? '导出当前会话' : '请先选择会话'}
            disabled={!currentSessionId || !!exportingFormat}
            onClick={() => setExportOpen(open => !open)}
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span className="hidden sm:inline">{exportingFormat ? '导出中…' : '导出'}</span>
            <ChevronDown className={'hidden sm:block w-3 h-3 transition-transform ' + (exportOpen ? 'rotate-180' : '')} />
          </button>
          {exportOpen && currentSessionId && (
            <div className="chat-export-menu" role="menu" aria-label="导出格式">
              <button type="button" role="menuitem" onClick={() => exportSession('html')} disabled={!!exportingFormat}>
                <FileText className="w-3.5 h-3.5" />网页归档 <span>.html</span>
              </button>
              <button type="button" role="menuitem" onClick={() => exportSession('jsonl')} disabled={!!exportingFormat}>
                <Code2 className="w-3.5 h-3.5" />原始记录 <span>.jsonl</span>
              </button>
            </div>
          )}
        </div>
        <div className="emo-pill relative flex items-center justify-center">
          <button type="button" className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center hover:bg-pi-bg2/40 relative"
            title={`${orbTitle} · 情绪与声音设置`} aria-label="查看情绪潮汐与真人形象" aria-expanded={orbPanelOpen}
            aria-description={meta.header || meta.panel} onClick={() => setOrbPanelOpen(true)}>
            <MoodOrb key={orbEmotion ? 'live' : 'neutral'} state={orbEmotion?.state} size={26} label={orbTitle} />
            {meta.header && <span aria-hidden="true" className="tide-label">{meta.header}</span>}
          </button>
          <HerAlertBadge />
        </div>
        <MoodPanel open={orbPanelOpen} onClose={() => setOrbPanelOpen(false)} emotion={companionEmotion} action={companion.action} known={!!companion.facts?.known} skin={companion.skin} />
      </div>

      {/* 2026-11-11：状态带收进灵珠——只有待批提案/退化暂停才在球上点一颗小点，其余不占一行 */}

      {/* 无新事件只提示，不改变服务端任务状态 */}
      {idleWarned && (
        <div className="px-6 py-1.5 bg-amber-500/10 border-b border-amber-500/20 text-amber-400 text-xs flex-shrink-0">
          ⏳ 已 {idleSeconds}s 无新事件——任务不会因息屏或断连自动停止；可稍候回来查看，执行状态以服务端为准。如需结束，请点「停止」
        </div>
      )}
      {wait.show && wait.level !== 'warn' && (
        <div role="status" aria-live="polite" className={`px-6 py-1 text-[11px] flex-shrink-0 flex items-center gap-1.5 ${wait.level === 'deep' ? 'text-pi-warning' : 'text-pi-dim2'}`}>
          <span className={`inline-block h-1.5 w-1.5 rounded-full flex-shrink-0 ${wait.level === 'deep' ? 'bg-pi-warning' : 'bg-pi-accent'} ${wait.level === 'deep' ? 'animate-pulse' : ''}`} aria-hidden="true" />
          {wait.label} · 任务仍在运行
        </div>
      )}

      {/* 消息区 */}
      <div ref={bindChatScroll} className="chat-scroll-region flex-1 min-h-0 overflow-y-auto">
        {loading ? (
          <div className="chat-reading-column w-full py-8 space-y-5" aria-label="加载中">
            {[520, 380, 460].map((w, i) => (
              <div key={i} className="flex gap-3" style={{ animationDelay: `${i * 0.08}s` }}>
                <div className="w-7 h-7 rounded-lg skeleton-block flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 rounded-pi-sm skeleton-block" style={{ width: `${w * 0.7}px`, maxWidth: '80%' }} />
                  <div className="h-3 rounded-pi-sm skeleton-block" style={{ width: `${w}px`, maxWidth: '92%' }} />
                  <div className="h-3 rounded-pi-sm skeleton-block" style={{ width: `${w * 0.55}px`, maxWidth: '65%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : messages.length === 0 && !stream && !draftMsg ? welcome
          : (
            <div className="chat-reading-column w-full py-4 sm:py-6">
              {msgData?.truncated && (
                <button
                  className="mb-3 w-full min-h-11 text-xs text-pi-dim hover:text-pi-text border border-pi-border-soft rounded-pi-md"
                  onClick={() => {
                    if (!currentSessionId) return
                    mutateMsgs(SessionsApi.messages(currentSessionId, { tail: 0, leafId: msgData.leafId }), { revalidate: false })
                  }}>
                  加载更早的对话{typeof msgData.total === 'number' ? `（共 ${msgData.total} 条）` : ''}
                </button>
              )}
              <TurnList
                messages={normalMessages}
                onRetry={retryFailed}
                onBranch={branchFromMessage}
                onNotice={(message, tone) => toast(message, tone || 'ok')}
                streamingNode={stream ? (() => {
                  // 阶段分区渲染：工具前文字在上、结论在工具卡后（conclusion 存在即启用分区）；
                  // 错误信息拼在最后一块，避免重复展示
                  const errTail = stream.error ? `\n\n⚠️ ${friendlyStreamError(stream.error)}` : ''
                  const hasConclusion = !!stream.conclusion
                  const preToolText = hasConclusion ? stream.preToolText : stream.text
                  return <Message msg={{
                    id: assistantMsgIdRef.current || '__streaming__', role: 'assistant',
                    text: stream.text + errTail,
                    preToolText: hasConclusion ? preToolText : undefined,
                    conclusion: hasConclusion ? stream.conclusion + errTail : undefined,
                    think: stream.think, tools: stream.tools, notes: stream.notes,
                    // ② 流式期间就带上主驾引擎，回复途中也能看见"这一轮谁在干活"
                    engine: stream.engine, engineReason: stream.engineReason,

                    switchedModel: stream.switchedModel,
                    model: stream.model,
                    requestedModel: stream.requestedModel,
                    files: stream.files, images: stream.images, audios: stream.audios, videos: stream.videos,
                    streaming: true,
                  }} />
                })() : draftMsg ? (
                  <div className="relative">
                    <div className="absolute -left-2 top-0 bottom-0 w-1 bg-amber-500/30 rounded-full" />
                    <div className="mb-2 flex items-center gap-2">
                      <div className="text-xs text-amber-400 font-medium">📝 未完成的回复（本地草稿，刷新不丢）</div>
                      <button
                        onClick={() => { deleteMessage(draftMsg!.id).then(() => setLocalMessages(prev => prev.filter(m => m.id !== draftMsg!.id))) }}
                        className="text-xs text-pi-dim hover:text-pi-text px-2 py-0.5 rounded border border-pi-border-soft hover:border-pi-border"
                      >丢弃</button>
                    </div>
                    <Message msg={draftMsg} />
                  </div>
                ) : undefined}
              />
            </div>
          )}
        <div className="chat-reading-column mx-auto w-full px-3 sm:px-4">
          <ChatRunStatus sessionId={currentSessionId} onStop={stop} onResume={resumeRun} />
        </div>
      </div>

      {/* 输入栏 */}
      {/* 危险操作确认 / 电脑授权浮层（dsh user-approval seam）：后端弹 confirm 事件时出现 */}
      {confirm && (
        <div className="absolute inset-0 z-[var(--pi-z-toast)] flex items-center justify-center p-4 pointer-events-none">
          <div className={`pointer-events-auto max-w-sm w-full rounded-pi-xl bg-pi-bg1 border ${warnCard ? "border-pi-red/30" : "border-pi-border-soft"} shadow-2xl p-5`}>
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-8 h-8 rounded-pi-md ${warnCard ? "bg-pi-red/15 text-pi-red" : "text-pi-accent"} flex items-center justify-center flex-shrink-0`}>
                {!warnCard ? <Monitor className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
              </div>
              <div>
                <div className="text-[13px] font-semibold text-pi-text">{confirm.toolName === 'computer-grant' ? '允许操作电脑' : confirm.toolName === 'computer-app' ? '允许操作应用' : confirm.toolName === 'computer-site' ? '允许访问网站' : confirm.toolName === 'computer-use' ? '确认本次操作' : '危险操作确认'}</div>
                <div className="text-[11px] text-pi-dim2 font-mono">{confirm.toolName === 'computer-grant' ? '会话级桌面授权' : confirm.toolName === 'computer-app' ? '应用级长期授权' : confirm.toolName === 'computer-site' ? '限本窗口 · 仅本机可批准' : confirm.toolName === 'computer-use' ? '单步确认 · 不会重新授权' : (confirm.toolName || '工具')}</div>
              </div>
            </div>
            <div className="text-[12px] text-pi-dim leading-relaxed mb-3 whitespace-pre-wrap break-words">{confirm.reason || '该操作需要你确认后才会执行。'}</div>
            {confirm.args?.command && (
              <pre className="bg-black/25 border border-pi-border-soft rounded-pi-md p-2.5 text-[11px] text-pi-dim font-mono whitespace-pre-wrap break-all max-h-28 overflow-auto mb-3">{confirm.args.command}</pre>
            )}
            <div className="flex gap-2">
              <button className="btn-tool text-xs flex-1" onClick={() => answerConfirm(false)}>{desktopCard ? '不允许' : '拒绝'}</button>
              <button className={`btn-primary text-xs flex-1 ${warnCard ? "bg-pi-red/90 hover:bg-pi-red border-pi-red" : ""}`} onClick={() => answerConfirm(true)}>{confirm.toolName === 'computer-grant' ? '允许 30 分钟' : confirm.toolName === 'computer-app' ? '允许并记住应用' : confirm.toolName === 'computer-site' ? '允许访问' : '允许执行一次'}</button>
            </div>
          </div>
        </div>
      )}

      {/* 回到底部：用户上翻后出现（nomifun 同款交互） */}
      {!atBottom && (
        <button
          aria-label="回到底部"
          onClick={() => scroll(true)}
          className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-pi-border bg-pi-bg1 text-[12px] text-pi-dim hover:text-pi-text glow-hover shadow-xl transition-colors duration-200 touch-hit"
        >
          <ChevronDown className="w-3.5 h-3.5" strokeWidth={2} />
          回到底部
        </button>
      )}
      <div className="mobile-composer border-t border-pi-border bg-pi-bg1 px-3 sm:px-4 py-2.5 flex-shrink-0">
        <div className="chat-reading-column mx-auto" key={profile}>
          {currentSessionId && <SupplementOutbox key={viewOwner} scope={profile} sessionId={currentSessionId}
            revision={outboxRevision} current={currentScope} insert={text=>insertSupplement.current?.(text)} />}
          {currentSessionId && <MessageOutbox key={viewOwner + profile} scope={profile} sessionId={currentSessionId}
            revision={outboxRevision} busy={requestInFlight} unsaved={unsaved?.scope === profile ? unsaved : null}
            check={checkMessage} retry={item => {
              if (item === unsaved) void send(item.body.message, item.body.files, () => setUnsaved(null))
              else void send(item.body.message, item.body.files, undefined, item)
            }} />}
          <SendBox key={sessionViewKey} drafts={chatDrafts} streaming={requestInFlight} executionBudget={stream?.executionBudget} onStop={stop} onSend={send} onSteer={steer} onCommand={runCommand}
            insertSupplement={insertSupplement} scope={profile} target={assistantMsgIdRef.current + ':' + (activeRunRef.current?.attempt ?? 0)}
            onOpenCall={() => setVoiceOpen(true)}
            voiceBusy={voiceBusy} onVoice={handleVoice} onVoiceTextReady={fn => { voiceTextRef.current = fn }}
            sessionId={currentSessionId} ensureSession={ensureSessionId}
            onUploaded={(r) => {
              // 服务端说"这次是猜的"（只可能来自没带 sessionId 的调用方）→ 如实告诉用户卡片挂哪儿了，
              // 别让人对着"传上去了但看不见"发呆。
              if (r?.guessedSession) toast(`文件已挂到会话 ${String(r.attachedTo || '').slice(0, 8)}…（当前会话还没就绪），刷新会话列表可见`, 'error')
              else if (r?.attachedTo && r.attachedTo !== sessionIdRef.current) toast('文件挂到了别的会话，请刷新后重试', 'error')
              void mutateMsgs()
              void refreshSessions()
            }} />
        </div>
      </div>
</div>
    </ChatMediaProvider>
  )
}
