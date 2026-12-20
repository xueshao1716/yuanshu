import { useState } from 'react'
import useSWR from 'swr'
import { Activity, AlertTriangle, CalendarClock, CheckCircle2, ChevronRight, Cpu, MessageCircle, Puzzle, RefreshCw, Server, Sparkles } from 'lucide-react'
import { api, EngineApi, RunApi, SkillsApi, StatsApi, TasksApi } from '../api'
import { useApp } from '../store'
import PageHeader from '../components/PageHeader'
import { assistantOverview, summarizeUsage, formatTokenCompact } from '../lib/assistant-overview.mjs'

// 按助手看配置总览（Hermes 1.0 启发的呈现）——模型、Token 用量、技能与工具、
// 例行任务、连接和需要关注的事项集中在一处；这里只读，修改仍去对应配置页。
function PanelCard({ title, icon: Icon, href, link, children }: { title: string; icon: any; href?: string; link?: string; children: any }) {
  return (
    <section className="panel !p-4" aria-label={title}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[14px] font-semibold text-pi-text"><Icon className="h-4 w-4 text-pi-accent" aria-hidden="true" />{title}</h2>
        {href && <a href={href} className="inline-flex items-center gap-0.5 text-[11px] text-pi-accent hover:text-pi-accent2">{link || '查看'}<ChevronRight className="h-3 w-3" aria-hidden="true" /></a>}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function Fact({ label, children }: { label: string; children: any }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-pi-dim2">{label}</dt>
      <dd className="mt-0.5 break-words text-[12.5px] text-pi-text">{children}</dd>
    </div>
  )
}

export default function Assistant() {
  const { currentModel } = useApp()
  const pairSwr = useSWR('assistant-pair', () => EngineApi.pair(), { refreshInterval: 120000 })
  const toolsSwr = useSWR('assistant-tools', () => EngineApi.tools(), { refreshInterval: 60000 })
  const skillsSwr = useSWR('assistant-skills', () => SkillsApi.list(), { refreshInterval: 120000 })
  const pluginsSwr = useSWR('assistant-plugins', () => api<any>('/api/plugins'), { refreshInterval: 60000 })
  const providersSwr = useSWR('assistant-providers', () => StatsApi.providers(), { refreshInterval: 120000 })
  const tasksSwr = useSWR('assistant-tasks', () => TasksApi.list(), { refreshInterval: 15000 })
  const runsSwr = useSWR('assistant-runs', () => RunApi.overview(), { refreshInterval: 10000 })
  const wechatSwr = useSWR('assistant-wechat', () => api<any>('/api/wechat/status'), { refreshInterval: 30000, shouldRetryOnError: false })
  const mcpSwr = useSWR('assistant-mcp', () => api<any>('/api/mcp/status'), { refreshInterval: 30000 })
  const [refreshing, setRefreshing] = useState(false)

  const refresh = async () => {
    if (refreshing) return
    setRefreshing(true)
    try {
      await Promise.allSettled([pairSwr.mutate(), toolsSwr.mutate(), skillsSwr.mutate(), pluginsSwr.mutate(), providersSwr.mutate(), tasksSwr.mutate(), runsSwr.mutate(), wechatSwr.mutate(), mcpSwr.mutate()])
    } finally { setRefreshing(false) }
  }

  const failedCount = [pairSwr.error, toolsSwr.error, skillsSwr.error, pluginsSwr.error, providersSwr.error, tasksSwr.error, runsSwr.error, wechatSwr.error, mcpSwr.error].filter(Boolean).length
  const pair = pairSwr.data
  const label = (id?: string) => pair?.catalog?.find((c: any) => c.id === id)?.label || id || '—'
  const modelText = currentModel ? (currentModel === 'auto/auto' ? '自动路由' : currentModel) : '—'
  const usage = summarizeUsage(providersSwr.data?.providers)
  const overview = assistantOverview({
    tasks: tasksSwr.data?.tasks || [], runs: runsSwr.data || {}, skills: skillsSwr.data, tools: toolsSwr.data,
    plugins: pluginsSwr.data, wechat: wechatSwr.data, mcp: mcpSwr.data,
  })
  const v = (value: any, loading: boolean) => (loading ? '…' : value)

  return (
    <div className="flex-1 overflow-y-auto relative z-10">
      <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-6">
        <PageHeader
          title="助手总览"
          meta={<span className={overview.attentionCount > 0 ? 'text-pi-danger' : 'text-pi-success'}>{overview.attentionCount > 0 ? `${overview.attentionCount} 项需要关注` : '当前没有需要关注的事项'}</span>}
          actions={<button type="button" className="btn-ghost min-h-11" disabled={refreshing} onClick={() => void refresh()}><RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />刷新</button>}
        />
        {failedCount > 0 && <p role="alert" className="mb-3 text-sm text-pi-warning">部分数据读取失败（{failedCount} 项），以下只显示已读到的内容；可点刷新重试。</p>}

        <section className="panel !p-4 mb-4" aria-label="主助手">
          <div className="flex flex-wrap items-start gap-3">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-pi-md border border-pi-accent/25 bg-pi-accent/12"><Sparkles className="h-5 w-5 text-pi-accent" aria-hidden="true" /></div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-pi-text">小语 <span className="text-xs font-normal text-pi-dim2">· 主助手</span></h2>
              <p className="mt-1 text-[12px] leading-6 text-pi-dim">模型、Token 用量、技能与工具、例行任务和连接都集中在这里看。元枢当前是一位主助手；需要把编码活派给外部助手，去 <a href="#/agents" className="text-pi-accent underline underline-offset-2">协作 agent</a>。</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[['对话', '#/chat'], ['模型', '#/models'], ['能力', '#/engine'], ['连接', '#/engine?tab=connections'], ['插件市场', '#/engine?tab=store'], ['任务中心', '#/tasks']].map(([text, href]) => (
                <a key={href} href={href} className="btn-ghost min-h-9 px-2 text-xs">{text}</a>
              ))}
            </div>
          </div>
        </section>

        <div className="grid gap-3 md:grid-cols-2">
          <PanelCard title="模型与引擎" icon={Cpu} href="#/models" link="模型设置">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Fact label="当前模型">{modelText}</Fact>
              <Fact label="引擎分工">{pairSwr.error ? '—' : pair ? `${label(pair.primary)} / ${label(pair.secondary)}` : '…'}</Fact>
              <Fact label="思考/工具">随当前模型与引擎分工生效</Fact>
              <Fact label="最近运行">{runsSwr.error ? '—' : `${overview.runs.active} 个运行中 · ${overview.runs.failedRecent} 个失败`}</Fact>
            </dl>
          </PanelCard>

          <PanelCard title="Token 用量" icon={Activity} href="#/models" link="用量明细">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Fact label="累计 Token">{providersSwr.error ? '—' : `${formatTokenCompact(usage.total)}（输入 ${formatTokenCompact(usage.input)} / 输出 ${formatTokenCompact(usage.output)}）`}</Fact>
              <Fact label="消息数">{providersSwr.error ? '—' : usage.messages.toLocaleString('zh-CN')}</Fact>
              <Fact label="缓存读取">{providersSwr.error ? '—' : formatTokenCompact(usage.cacheRead)}</Fact>
              <Fact label="累计费用">{providersSwr.error ? '—' : `≈ ${usage.cost.toFixed(4)}`}</Fact>
            </dl>
            <p className="mt-2 text-[11px] text-pi-dim2">按已记录的各模型通道聚合；不含未记录用量的调用。</p>
          </PanelCard>

          <PanelCard title="技能与工具" icon={Puzzle} href="#/engine" link="打开能力">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Fact label="技能">{v(overview.skills.count, skillsSwr.isLoading)} 个</Fact>
              <Fact label="工具">{v(overview.skills.tools, toolsSwr.isLoading)} 个</Fact>
              <Fact label="已装插件">{pluginsSwr.error ? '—' : `${overview.skills.pluginsInstalled} 个（启用 ${overview.skills.pluginsEnabled}）`}</Fact>
              <Fact label="MCP 外部连接">{mcpSwr.error ? '—' : `${overview.connections.mcp.connected}/${overview.connections.mcp.total} 已连 · ${overview.connections.mcp.tools} 个工具`}</Fact>
            </dl>
            <div className="mt-3 flex flex-wrap gap-3 text-[11.5px]">
              <a href="#/engine" className="text-pi-accent underline underline-offset-2">技能与工具</a>
              <a href="#/engine?tab=store" className="text-pi-accent underline underline-offset-2">插件市场</a>
              <a href="#/engine?tab=connections" className="text-pi-accent underline underline-offset-2">添加 MCP 连接</a>
            </div>
          </PanelCard>

          <PanelCard title="例行任务" icon={CalendarClock} href="#/tasks" link="任务中心">
            <dl className="grid grid-cols-3 gap-x-3 gap-y-2">
              <Fact label="全部">{tasksSwr.error ? '—' : overview.routine.total}</Fact>
              <Fact label="需要处理">{tasksSwr.error ? '—' : overview.routine.attention}</Fact>
              <Fact label="运行中">{tasksSwr.error ? '—' : overview.routine.running}</Fact>
            </dl>
            {overview.routine.attention > 0
              ? <p className="mt-2 text-[11.5px] text-pi-danger">有失败或通知未送达的任务，去任务中心置顶处查看原因并重试。</p>
              : <p className="mt-2 text-[11.5px] text-pi-dim2">失败、错过和通知未确认的任务会自动置顶到任务中心。</p>}
          </PanelCard>

          <PanelCard title="连接" icon={MessageCircle} href="#/engine?tab=connections" link="管理连接">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Fact label="消息平台 · 微信">{wechatSwr.error ? '读取失败' : (wechatSwr.isLoading ? '…' : overview.connections.wechat.text)}</Fact>
              <Fact label="微信收发">{wechatSwr.error ? '—' : overview.connections.wechat.running ? '运行中' : '未开启'}</Fact>
              <Fact label="应用连接 · MCP">{mcpSwr.error ? '读取失败' : `${overview.connections.mcp.connected}/${overview.connections.mcp.total} 已连接`}</Fact>
              <Fact label="MCP 工具">{mcpSwr.error ? '—' : `${overview.connections.mcp.tools} 个`}</Fact>
            </dl>
            <p className="mt-2 text-[11px] text-pi-dim2">微信开始收发、MCP 连接/重连即时生效，不用重启服务。</p>
          </PanelCard>

          <PanelCard title="需要关注" icon={AlertTriangle}>
            {overview.alerts.length === 0 ? (
              <p className="flex items-center gap-2 text-[12px] leading-6 text-pi-dim2"><CheckCircle2 className="h-4 w-4 text-pi-success" aria-hidden="true" />当前没有失败或未送达的事项。</p>
            ) : (
              <ul className="space-y-1.5">
                {overview.alerts.slice(0, 5).map((a: any) => (
                  <li key={`${a.kind}:${a.id}`} className="flex items-start gap-2 text-[12px] leading-5">
                    <span className={`mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full ${a.kind === 'routine' ? 'bg-pi-danger' : 'bg-pi-warning'}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1 break-words text-pi-dim"><span className="text-pi-text">{a.title}</span></span>
                    <a href={a.href} className="flex-shrink-0 text-pi-accent underline underline-offset-2">{a.kind === 'routine' ? '任务中心' : '运行健康'}</a>
                  </li>
                ))}
              </ul>
            )}
          </PanelCard>
        </div>

        <p className="mt-4 text-[11px] text-pi-dim2">这里只是只读总览；模型、能力、连接和任务配置分别保留在原页面，点卡片右上角或快捷入口前往修改。</p>
      </div>
    </div>
  )
}
