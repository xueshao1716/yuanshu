// 流程与时间线（2026-12-13）
//
// 为什么开这一页：流程（SOP）已经是数据了，但只有代码能改；运行/看板/人工挂起的数据散在七八个接口里。
// 这里只做两件事：**让流程能被人改**（编辑 + 校验 + 预览），**让"现在卡在哪"一屏可见**（时间线）。
//
// 纪律：本页不自动执行任何流程。保存只写 记忆/流程/<id>.json；试跑只走纯函数（不调模型）。
import { useEffect, useMemo, useState } from 'react'
import PageHeader from '../components/PageHeader'
import SectionHeader from '../components/SectionHeader'
import { api } from '../api'

type SopSummary = { sopId: string; name?: string; version?: string; nodes?: number; edges?: number; valid?: boolean; errors?: number; warnings?: number; updatedAt?: string; error?: string }
type TimelineItem = { kind: string; id: string; title: string; status: string; idleMin?: number | null; blockedReason?: string; resumeAvailable?: boolean; sessionId?: string | null }
type Timeline = { ok: boolean; summary?: string; counts?: { running: number; blocked: number; recent: number }; running: TimelineItem[]; blocked: TimelineItem[]; recent: TimelineItem[] }

const kindLabel: Record<string, string> = { run: '运行', board: '团队看板', handoff: '人工节点' }

function idleText(min?: number | null) {
  if (min == null) return ''
  if (min < 1) return '刚刚'
  if (min < 60) return `${min} 分钟前`
  if (min < 60 * 24) return `${Math.round(min / 60)} 小时前`
  return `${Math.round(min / 1440)} 天前`
}

export default function SopFlows() {
  const [tab, setTab] = useState<'flows' | 'timeline'>('flows')
  const [list, setList] = useState<SopSummary[]>([])
  const [activeId, setActiveId] = useState('')
  const [draft, setDraft] = useState('')
  const [check, setCheck] = useState<{ valid?: boolean; errors?: string[]; warnings?: string[]; summary?: any; preview?: any } | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [timeline, setTimeline] = useState<Timeline | null>(null)

  const loadList = async () => {
    try { const r = await api<{ items: SopSummary[] }>('/api/sop/list'); setList(r.items || []) } catch (e: any) { setMsg(String(e?.message || e)) }
  }
  useEffect(() => { void loadList() }, [])

  const loadSop = async (id: string) => {
    setActiveId(id); setCheck(null); setMsg('')
    try {
      const r = await api<any>(`/api/sop/get?id=${encodeURIComponent(id)}`)
      setDraft(JSON.stringify(r.sop, null, 2))
      setCheck({ valid: r.valid, errors: r.errors, warnings: r.warnings, preview: r.preview })
    } catch (e: any) { setMsg(`读取失败：${String(e?.message || e)}`) }
  }

  const doValidate = async () => {
    setBusy(true); setMsg('')
    try {
      const sop = JSON.parse(draft)
      const r = await api<any>('/api/sop/validate', { method: 'POST', body: JSON.stringify({ sop }) })
      setCheck({ valid: r.valid, errors: r.errors, warnings: r.warnings, summary: r.summary })
      setMsg(r.valid ? '校验通过' : `校验未通过：${(r.errors || []).length} 处问题`)
    } catch (e: any) { setMsg(`解析/校验失败：${String(e?.message || e)}`) } finally { setBusy(false) }
  }

  const doSave = async () => {
    setBusy(true); setMsg('')
    try {
      const sop = JSON.parse(draft)
      const r = await api<any>('/api/sop/save', { method: 'POST', body: JSON.stringify({ sop }) })
      setMsg(r.ok ? `已保存 ${r.sopId}` : `保存被拒：${r.error}`)
      if (r.ok) await loadList()
    } catch (e: any) { setMsg(`保存失败：${String(e?.message || e)}`) } finally { setBusy(false) }
  }

  const doNew = () => {
    setActiveId(''); setCheck(null); setMsg('')
    setDraft(JSON.stringify({
      sopId: 'my-flow', name: '新流程', version: '1.0.0', startId: 'start', endIds: ['done'],
      nodes: [
        { id: 'start', kind: 'collect', name: '开始', instruction: '先问清用户要什么', actions: ['continue'] },
        { id: 'done', kind: 'reply', name: '交付', instruction: '把结果交给用户', actions: ['reply'] },
      ],
      edges: [{ from: 'start', to: 'done', when: '', priority: 0 }],
      rules: [],
    }, null, 2))
  }

  const loadTimeline = async () => {
    try { setTimeline(await api<Timeline>('/api/timeline?limit=30')) } catch (e: any) { setMsg(String(e?.message || e)) }
  }
  useEffect(() => { if (tab === 'timeline' && !timeline) void loadTimeline() }, [tab])

  const lane = (title: string, hint: string, items: TimelineItem[], tone: string) => (
    <section>
      <SectionHeader title={`${title}（${items.length}）`} description={hint} />
      <div className="panel !p-3 space-y-2">
        {!items.length && <div className="text-sm text-pi-muted px-2 py-3">没有</div>}
        {items.map((it) => (
          <div key={`${it.kind}:${it.id}`} className="flex items-start gap-3 px-2 py-2 rounded-lg hover:bg-white/5">
            <span className={`mt-1 w-2 h-2 rounded-full ${tone}`} />
            <div className="min-w-0 flex-1">
              <div className="text-sm text-pi-text truncate">{it.title || it.id}</div>
              <div className="text-[11px] text-pi-muted">
                {kindLabel[it.kind] || it.kind}
                {it.status ? ` · ${it.status}` : ''}
                {it.blockedReason ? ` · ${it.blockedReason}` : ''}
                {it.idleMin != null ? ` · ${idleText(it.idleMin)}` : ''}
                {it.resumeAvailable ? ' · 可续跑' : ''}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )

  return (
    <div className="flex-1 min-h-0 overflow-y-auto page-enter">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <PageHeader
          title="流程与时间线"
          description="流程是数据，可以改、可以校验、可以先看默认路径；时间线只回答一个问题——现在卡在哪。本页不会自动执行任何流程。"
          actions={<>
            <button className={`btn-ghost min-h-11 px-3 ${tab === 'flows' ? '!text-pi-accent' : ''}`} onClick={() => setTab('flows')}>流程</button>
            <button className={`btn-ghost min-h-11 px-3 ${tab === 'timeline' ? '!text-pi-accent' : ''}`} onClick={() => setTab('timeline')}>时间线</button>
          </>}
        />

        {msg && <div className="panel !p-3 text-sm text-pi-muted">{msg}</div>}

        {tab === 'flows' && (
          <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4">
            <aside className="panel !p-3 space-y-2 self-start">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs text-pi-muted">流程 {list.length}</span>
                <button className="btn-ghost !px-2 !min-h-8 text-xs" onClick={doNew}>新建</button>
              </div>
              {list.map((s) => (
                <button key={s.sopId}
                  className={`w-full text-left px-2 py-2 rounded-lg hover:bg-white/5 ${activeId === s.sopId ? 'bg-white/5' : ''}`}
                  onClick={() => void loadSop(s.sopId)}>
                  <div className="text-sm text-pi-text truncate">{s.name || s.sopId}</div>
                  <div className="text-[11px] text-pi-muted">
                    {s.error ? `坏文件：${s.error}` : `${s.nodes ?? 0} 节点 · ${s.valid ? '有效' : `${s.errors ?? 0} 处问题`}`}
                  </div>
                </button>
              ))}
              {!list.length && <div className="text-xs text-pi-muted px-2 py-2">还没有流程文件（记忆/流程/ 为空）</div>}
            </aside>

            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button className="btn-primary min-h-10 px-3" disabled={busy || !draft} onClick={doValidate}>校验</button>
                <button className="btn-ghost min-h-10 px-3" disabled={busy || !draft} onClick={doSave}>保存</button>
                <span className="text-xs text-pi-muted self-center">保存会先校验；不通过不落盘</span>
              </div>

              {check?.preview?.path && (
                <div className="panel !p-3 text-sm">
                  <span className="text-pi-muted">默认路径（沿"默认出口"能自动走到哪）：</span>
                  <span className="text-pi-text ml-2 break-all">{check.preview.path}</span>
                </div>
              )}
              {!!check?.errors?.length && (
                <div className="panel !p-3 text-sm text-red-300 space-y-1">
                  {check.errors.slice(0, 8).map((e, i) => <div key={i}>· {e}</div>)}
                </div>
              )}
              {!!check?.warnings?.length && (
                <div className="panel !p-3 text-sm text-amber-300 space-y-1">
                  {check.warnings.slice(0, 8).map((e, i) => <div key={i}>⚠ {e}</div>)}
                </div>
              )}

              <textarea
                className="w-full min-h-[420px] panel !p-3 font-mono text-xs bg-transparent"
                spellCheck={false}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="选左边的流程，或点「新建」"
              />
            </div>
          </div>
        )}

        {tab === 'timeline' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button className="btn-ghost min-h-9 px-3 text-sm" onClick={() => void loadTimeline()}>刷新</button>
              <span className="text-sm text-pi-muted">{timeline?.summary || '加载中…'}</span>
            </div>
            {lane('在跑', '正在执行、还没结束的任务。', timeline?.running || [], 'bg-pi-accent')}
            {lane('卡住', '被中断、失败但可续跑、等人处理、或写作用域冲突。', timeline?.blocked || [], 'bg-amber-400')}
            {lane('最近结束', '最近完成的运行，倒序。', timeline?.recent || [], 'bg-pi-muted')}
          </div>
        )}
      </div>
    </div>
  )
}
