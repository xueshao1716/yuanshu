import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { AlertTriangle, ArrowRight, Link2, Plus, Target, Trash2 } from 'lucide-react'
import { ProjectsApi, GoalLoopApi, SessionsApi, withFileToken, type ProjectDetail, type ProjectVersion } from '../api'
import PageHeader from '../components/PageHeader'
import { useApp } from '../store'
import { CHOICE_EVENT } from '../lib/choice-reply.mjs'
import { toast } from '../components/shell/Toast'

// 项目工作空间：用项目 ID 关联会话、目标、资产、版本、决定、下一步与反馈。
// 同名项目互不混用；缺失素材明确列出；在新会话继续时把 brief 作为第一句话带回上下文。

function projectIdFromHash() {
  try { return new URLSearchParams(location.hash.split('?')[1] || '').get('project') || '' } catch { return '' }
}
const fmt = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
const goChatSession = (id: string, selectSession: (id: string | null) => void) => {
  selectSession(id)
  location.hash = '#/chat'
}

export default function Projects() {
  const { currentSessionId, selectSession } = useApp()
  const [selectedId, setSelectedId] = useState(projectIdFromHash)
  const [busy, setBusy] = useState('')
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [goalId, setGoalId] = useState('')
  const [versionLabel, setVersionLabel] = useState('')
  const [versionPath, setVersionPath] = useState('')
  const [versionNote, setVersionNote] = useState('')
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackVersionId, setFeedbackVersionId] = useState('')
  const [feedbackTimepoint, setFeedbackTimepoint] = useState('')
  const [assetPath, setAssetPath] = useState('')
  const [assetName, setAssetName] = useState('')
  const [nextText, setNextText] = useState('')
  const [decisionText, setDecisionText] = useState('')

  useEffect(() => {
    const onHash = () => setSelectedId(projectIdFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const { data: listData, mutate: refreshList } = useSWR('projects', ProjectsApi.list, { revalidateOnFocus: true })
  const { data: goalData } = useSWR('goal-loop-history', GoalLoopApi.history, { revalidateOnFocus: true })
  const { data: detailData, error: detailError, mutate: refreshDetail } = useSWR(
    selectedId ? ['project', selectedId] : null,
    () => ProjectsApi.get(selectedId),
    { revalidateOnFocus: true, shouldRetryOnError: false },
  )
  const projects = listData?.projects || []
  const project = detailData?.project || null
  const goals = goalData?.goals || []

  useEffect(() => {
    setFeedbackVersionId('')
    setFeedbackText(''); setFeedbackTimepoint('')
    setVersionLabel(''); setVersionPath(''); setVersionNote('')
    setAssetPath(''); setAssetName(''); setNextText(''); setDecisionText(''); setGoalId('')
  }, [selectedId])

  const selectProject = (id: string) => { location.hash = `#/projects?project=${encodeURIComponent(id)}` }
  const refreshAll = async () => { await Promise.all([refreshDetail(), refreshList()]) }
  async function run(key: string, work: () => Promise<unknown>) {
    if (busy) return
    setBusy(key)
    try { await work(); await refreshAll() }
    catch (e: any) { toast(e?.message || '操作失败', 'error') }
    finally { setBusy('') }
  }
  async function createProject() {
    const name = newName.trim()
    if (!name) { toast('项目名不能为空', 'error'); return }
    if (busy) return
    setBusy('create')
    try {
      const r = await ProjectsApi.create({ name, description: newDesc.trim() })
      setNewName(''); setNewDesc('')
      await refreshList()
      selectProject(r.project.id)
    } catch (e: any) { toast(e?.message || '新建项目失败', 'error') }
    finally { setBusy('') }
  }
  async function resumeNewSession() {
    if (!project || busy) return
    setBusy('resume')
    try {
      const created = await SessionsApi.create(`${project.name} · 继续`.slice(0, 80))
      selectSession(created.id)
      location.hash = '#/chat'
      // ChatArea 挂载/切到新会话后，把项目 brief 作为第一句发出去；也给用户留了可复制的 brief。
      window.setTimeout(() => {
        try { window.dispatchEvent(new CustomEvent(CHOICE_EVENT, { detail: { text: project.brief.resumePrompt } })) } catch {}
      }, 700)
      toast('已在新会话带回项目上下文', 'ok')
    } catch (e: any) { toast(e?.message || '新建会话失败，请手动复制 brief', 'error') }
    finally { setBusy('') }
  }
  const addItem = (type: string, body: Record<string, unknown>, key = type) => run(key, async () => { await ProjectsApi.addItem(project!.id, type, body) })
  const updateItem = (type: string, itemId: string, body: Record<string, unknown>) => run(`u:${itemId}`, async () => { await ProjectsApi.updateItem(project!.id, type, itemId, body) })
  const removeItem = (type: string, itemId: string, confirmText: string) => {
    if (!window.confirm(confirmText)) return
    void run(`d:${itemId}`, async () => { await ProjectsApi.removeItem(project!.id, type, itemId) })
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-5 space-y-4">
        <PageHeader title="项目" meta="按项目 ID 关联会话、目标、资产、版本、决定与反馈；同名项目互不混用。" />
        <div className="grid lg:grid-cols-[280px_minmax(0,1fr)] gap-4">
          <aside className="space-y-3 min-w-0">
            <div className="panel p-3 space-y-2">
              <h2 className="text-sm font-medium text-pi-text">新建项目</h2>
              <input className="input-pi w-full min-h-11" aria-label="项目名" placeholder="项目名（可同名，ID 唯一）" value={newName} onChange={e => setNewName(e.target.value)} maxLength={120} />
              <textarea className="input-pi w-full min-h-20" aria-label="项目说明" placeholder="项目说明（可选）" value={newDesc} onChange={e => setNewDesc(e.target.value)} maxLength={2000} />
              <button type="button" className="btn-primary min-h-11 px-3 inline-flex items-center gap-1" disabled={!!busy || !newName.trim()} onClick={() => void createProject()}><Plus size={15} aria-hidden="true" />新建项目</button>
            </div>
            <nav className="panel p-2 space-y-1" aria-label="项目列表">
              {listData && projects.length === 0 && <p className="text-sm text-pi-dim px-2 py-3">还没有项目；先新建一个。</p>}
              {projects.map(p => (
                <button key={p.id} type="button" onClick={() => selectProject(p.id)} aria-current={p.id === selectedId ? 'page' : undefined}
                  className={`w-full text-left rounded-pi-md px-3 py-2 min-h-11 transition-colors ${p.id === selectedId ? 'bg-pi-accent-soft text-pi-text' : 'text-pi-dim hover:bg-pi-bg-hover hover:text-pi-text'}`}>
                  <strong className="block text-sm truncate">{p.name}</strong>
                  <small className="block text-[11px] text-pi-dim2 mt-0.5">{p.counts.versions} 版本 · {p.counts.feedback} 反馈 · {p.counts.pendingDecisions} 待决定</small>
                </button>
              ))}
            </nav>
          </aside>

          <main className="min-w-0 space-y-4">
            {!selectedId && <div className="panel p-5 text-sm text-pi-dim">从左侧选一个项目，或新建一个项目。项目用唯一 ID 区分，同名也不会混用。</div>}
            {selectedId && detailError && <div role="alert" className="panel p-4 text-sm text-pi-danger">项目读取失败：{String((detailError as any)?.message || detailError)}</div>}
            {project && <ProjectDetailView
              project={project} goals={goals} busy={busy} currentSessionId={currentSessionId || ''}
              goalId={goalId} setGoalId={setGoalId}
              versionLabel={versionLabel} setVersionLabel={setVersionLabel} versionPath={versionPath} setVersionPath={setVersionPath} versionNote={versionNote} setVersionNote={setVersionNote}
              feedbackText={feedbackText} setFeedbackText={setFeedbackText} feedbackVersionId={feedbackVersionId} setFeedbackVersionId={setFeedbackVersionId} feedbackTimepoint={feedbackTimepoint} setFeedbackTimepoint={setFeedbackTimepoint}
              assetPath={assetPath} setAssetPath={setAssetPath} assetName={assetName} setAssetName={setAssetName}
              nextText={nextText} setNextText={setNextText} decisionText={decisionText} setDecisionText={setDecisionText}
              onResume={resumeNewSession} onOpenSession={id => goChatSession(id, selectSession)}
              onAttachSession={() => addItem('session', { id: currentSessionId }, 'attach-session')}
              onAttachGoal={() => { if (goalId) void addItem('goal', { id: goalId }, 'attach-goal') }}
              onAddVersion={() => { if (versionPath.trim() || versionLabel.trim()) { void run('add-version', async () => { await ProjectsApi.addItem(project.id, 'version', { label: versionLabel.trim(), assetPath: versionPath.trim(), note: versionNote.trim() }); setVersionLabel(''); setVersionPath(''); setVersionNote('') }) } }}
              onAddFeedback={() => { if (feedbackText.trim()) { void run('add-feedback', async () => { await ProjectsApi.addItem(project.id, 'feedback', { text: feedbackText.trim(), versionId: feedbackVersionId, timepoint: feedbackTimepoint.trim() }); setFeedbackText(''); setFeedbackTimepoint('') }) } }}
              onAddAsset={() => { if (assetPath.trim()) { void addItem('asset', { path: assetPath.trim(), name: assetName.trim() }, 'add-asset'); setAssetPath(''); setAssetName('') } }}
              onAddNext={() => { if (nextText.trim()) { void addItem('nextStep', { text: nextText.trim() }, 'add-next'); setNextText('') } }}
              onAddDecision={() => { if (decisionText.trim()) { void addItem('decision', { text: decisionText.trim(), status: 'pending' }, 'add-decision'); setDecisionText('') } }}
              onSetCurrent={(vid) => run('set-current', async () => { await ProjectsApi.update(project.id, { currentVersionId: vid }) })}
              onToggleNext={(id, done) => updateItem('nextStep', id, { done })}
              onDecisionStatus={(id, status) => updateItem('decision', id, { status })}
              onRemove={(type, id, label) => removeItem(type, id, `删除${label}？`)}
              onDeleteProject={() => {
                if (window.confirm(`删除项目「${project.name}」？\n只删除项目记录，不会删除会话、目标和文件本身。`)) {
                  void run('delete-project', async () => { await ProjectsApi.update(project.id, { status: 'done' }) })
                }
              }}
            />}
          </main>
        </div>
      </div>
    </div>
  )
}

function ProjectDetailView({ project, goals, busy, currentSessionId, goalId, setGoalId,
  versionLabel, setVersionLabel, versionPath, setVersionPath, versionNote, setVersionNote,
  feedbackText, setFeedbackText, feedbackVersionId, setFeedbackVersionId, feedbackTimepoint, setFeedbackTimepoint,
  assetPath, setAssetPath, assetName, setAssetName, nextText, setNextText, decisionText, setDecisionText,
  onResume, onOpenSession, onAttachSession, onAttachGoal, onAddVersion, onAddFeedback, onAddAsset, onAddNext, onAddDecision,
  onSetCurrent, onToggleNext, onDecisionStatus, onRemove, onDeleteProject,
}: {
  project: ProjectDetail; goals: any[]; busy: string; currentSessionId: string
  goalId: string; setGoalId: (v: string) => void
  versionLabel: string; setVersionLabel: (v: string) => void; versionPath: string; setVersionPath: (v: string) => void; versionNote: string; setVersionNote: (v: string) => void
  feedbackText: string; setFeedbackText: (v: string) => void; feedbackVersionId: string; setFeedbackVersionId: (v: string) => void; feedbackTimepoint: string; setFeedbackTimepoint: (v: string) => void
  assetPath: string; setAssetPath: (v: string) => void; assetName: string; setAssetName: (v: string) => void
  nextText: string; setNextText: (v: string) => void; decisionText: string; setDecisionText: (v: string) => void
  onResume: () => void; onOpenSession: (id: string) => void; onAttachSession: () => void; onAttachGoal: () => void
  onAddVersion: () => void; onAddFeedback: () => void; onAddAsset: () => void; onAddNext: () => void; onAddDecision: () => void
  onSetCurrent: (versionId: string) => void; onToggleNext: (id: string, done: boolean) => void
  onDecisionStatus: (id: string, status: string) => void; onRemove: (type: string, id: string, label: string) => void; onDeleteProject: () => void
}) {
  const unlinkedGoals = goals.filter(g => !project.goals.some(x => x.id === g.id))
  const latestFeedbackId = project.latestFeedback?.id
  return <>
    <section className="panel p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-pi-text break-words">{project.name}</h2>
          {project.description && <p className="text-sm text-pi-dim mt-1 break-words">{project.description}</p>}
          <p className="text-xs text-pi-dim2 mt-1">项目 ID：<code className="font-mono">{project.id}</code> · 更新于 {fmt(project.updatedAt)} · 状态 {project.status === 'active' ? '进行中' : project.status === 'paused' ? '暂停' : '已完成'}{project.brief.daysSinceUpdate != null ? ` · 距上次更新 ${project.brief.daysSinceUpdate} 天` : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary min-h-11 px-3 inline-flex items-center gap-1.5" disabled={!!busy} onClick={onResume}><ArrowRight size={15} aria-hidden="true" />{busy === 'resume' ? '正在新建会话…' : '在新会话继续'}</button>
          {project.latestSession && <button type="button" className="btn-ghost min-h-11 px-3 inline-flex items-center gap-1.5" onClick={() => onOpenSession(project.latestSession!.id)}><Link2 size={15} aria-hidden="true" />打开上次会话</button>}
          <button type="button" className="btn-ghost min-h-11 px-3 text-xs" disabled={!!busy} onClick={onDeleteProject}>归档项目</button>
        </div>
      </div>
      {project.missingAssets.length > 0 && <div role="alert" className="rounded-pi-md border border-pi-warning/40 bg-pi-warning-soft/30 p-3 text-sm text-pi-text">
        <div className="flex items-center gap-1.5 font-medium"><AlertTriangle size={15} aria-hidden="true" />缺失素材（继续前需要补齐，或明确告诉我先用别的）</div>
        <ul className="mt-1 space-y-0.5 text-xs">
          {project.missingAssets.map(m => <li key={`${m.kind}:${m.id}`} className="break-all">· {m.kind === 'version' ? `版本「${m.label}」` : '素材'}：<code className="font-mono">{m.path}</code></li>)}
        </ul>
      </div>}
      {project.latestFeedback && <div className="rounded-pi-md border border-pi-border-soft bg-pi-bg2/40 p-3 text-sm">
        <div className="text-xs text-pi-dim2">上次反馈{project.latestFeedback.at ? ` · ${fmt(project.latestFeedback.at)}` : ''}{project.latestFeedback.versionLabel ? ` · ${project.latestFeedback.versionLabel}` : ''}{project.latestFeedback.timepoint ? ` · 位置 ${project.latestFeedback.timepoint}` : ''}</div>
        <p className="mt-1 text-pi-text break-words">{project.latestFeedback.text}</p>
      </div>}
      <details className="text-sm">
        <summary className="cursor-pointer text-pi-dim hover:text-pi-text min-h-9 inline-flex items-center">查看续跑 brief（在新会话里会作为第一句话发出）</summary>
        <pre className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-pi-dim bg-pi-bg2/40 rounded-pi-md p-3">{project.brief.resumePrompt}</pre>
      </details>
    </section>

    <section className="panel p-4 space-y-2">
      <h3 className="text-sm font-medium text-pi-text">关联会话</h3>
      {!project.sessions.length && <p className="text-xs text-pi-dim2">还没有关联会话。先在对话里选好会话，再回来关联。</p>}
      <ul className="space-y-1">
        {project.sessions.map(s => <li key={s.id} className="flex flex-wrap items-center gap-2 text-sm">
          <span className={`break-all ${s.missing ? 'text-pi-danger' : 'text-pi-text'}`}>{s.missing ? `会话不存在（${s.id}）` : (s.name || s.id)}{s.exists && s.updatedAt ? ` · ${fmt(s.updatedAt)}` : ''}</span>
          {s.exists && <button type="button" className="btn-ghost min-h-9 px-2 text-xs" onClick={() => onOpenSession(s.id)}>打开</button>}
          <button type="button" className="btn-ghost min-h-9 px-2 text-xs text-pi-dim" onClick={() => onRemove('session', s.id, '这个关联')}>移除</button>
        </li>)}
      </ul>
      <button type="button" className="btn-ghost min-h-11 px-3 text-xs inline-flex items-center gap-1" disabled={!!busy || !currentSessionId} onClick={onAttachSession}><Plus size={14} aria-hidden="true" />关联当前会话{currentSessionId ? '' : '（先在对话里选一个）'}</button>
    </section>

    <section className="panel p-4 space-y-2">
      <h3 className="text-sm font-medium text-pi-text inline-flex items-center gap-1.5"><Target size={15} aria-hidden="true" />关联目标</h3>
      {!project.goals.length && <p className="text-xs text-pi-dim2">还没有关联长期目标。</p>}
      <ul className="space-y-1">
        {project.goals.map(g => <li key={g.id} className="text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className={g.missing ? 'text-pi-danger' : 'text-pi-text'}>{g.missing ? `目标不存在（${g.id}）` : `${g.title || g.id} · ${g.status || '?'}`}</span>
            {!!g.pendingCount && <span className="text-[11px] text-pi-dim2">{g.pendingCount} 条待处理洞察</span>}
            <button type="button" className="btn-ghost min-h-9 px-2 text-xs text-pi-dim" onClick={() => onRemove('goal', g.id, '这个关联')}>移除</button>
          </div>
          {!!g.pendingInsights?.length && <ul className="mt-1 ml-4 space-y-0.5 text-xs text-pi-dim">
            {g.pendingInsights.slice(0, 3).map(i => <li key={i.id} className="break-words">· {i.problem}<span className="text-pi-dim2">（{fmt(i.at)}）</span></li>)}
          </ul>}
        </li>)}
      </ul>
      {unlinkedGoals.length > 0 && <div className="flex flex-wrap items-center gap-2">
        <select className="input-pi min-h-11 text-sm" aria-label="选择要关联的目标" value={goalId} onChange={e => setGoalId(e.target.value)}>
          <option value="">选择目标…</option>
          {unlinkedGoals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
        </select>
        <button type="button" className="btn-ghost min-h-11 px-3 text-xs" disabled={!!busy || !goalId} onClick={onAttachGoal}>关联目标</button>
      </div>}
      {project.missingRefs.goals.length > 0 && <p className="text-xs text-pi-danger">找不到的目标引用：{project.missingRefs.goals.join('、')}</p>}
    </section>

    <section className="panel p-4 space-y-2">
      <h3 className="text-sm font-medium text-pi-text">版本（保留可追溯，当前版本：{project.currentVersion?.label || '未指定'}）</h3>
      {!project.versions.length && <p className="text-xs text-pi-dim2">还没有版本。把已交付的文件路径记为一版，后续可以打开、对比与回退。</p>}
      <ul className="space-y-2">
        {project.versions.map((v: ProjectVersion) => <li key={v.id} className="rounded-pi-md border border-pi-border-soft p-2.5 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-pi-text">{v.label}</strong>
            {v.isCurrent && <span className="text-[10px] px-1.5 py-0.5 rounded-pi-pill border border-pi-border text-pi-success">当前保留</span>}
            {v.assetPath && <code className={`text-xs font-mono break-all ${v.exists ? 'text-pi-dim' : 'text-pi-danger'}`}>{v.assetPath}{v.exists ? '' : '（缺失）'}</code>}
            {v.assetPath && v.exists && <a className="btn-ghost min-h-9 px-2 text-xs inline-flex items-center" href={withFileToken(v.url || `/api/ws/file?path=${encodeURIComponent(v.assetPath)}`)} target="_blank" rel="noopener noreferrer">打开版本</a>}
            {!v.isCurrent && <button type="button" className="btn-ghost min-h-9 px-2 text-xs" disabled={!!busy} onClick={() => onSetCurrent(v.id)}>设为当前</button>}
            <button type="button" className="btn-ghost min-h-9 px-2 text-xs text-pi-dim inline-flex items-center gap-1" onClick={() => onRemove('version', v.id, `版本 ${v.label}`)}><Trash2 size={13} aria-hidden="true" /></button>
          </div>
          {v.note && <p className="text-xs text-pi-dim mt-1 break-words">{v.note}</p>}
          {!!v.feedback?.length && <p className="text-xs text-pi-dim2 mt-1">{v.feedback.length} 条反馈</p>}
        </li>)}
      </ul>
      <div className="grid sm:grid-cols-[120px_minmax(0,1fr)] gap-2">
        <input className="input-pi min-h-11 text-sm" aria-label="版本名" placeholder="版本名（如 第三版）" value={versionLabel} onChange={e => setVersionLabel(e.target.value)} maxLength={60} />
        <input className="input-pi min-h-11 text-sm" aria-label="版本文件路径" placeholder="文件路径（如 交付/宣传片-v3.mp4）" value={versionPath} onChange={e => setVersionPath(e.target.value)} maxLength={500} />
      </div>
      <div className="flex flex-wrap gap-2">
        <input className="input-pi min-h-11 text-sm flex-1 min-w-[200px]" aria-label="版本备注" placeholder="版本备注（可选）" value={versionNote} onChange={e => setVersionNote(e.target.value)} maxLength={600} />
        <button type="button" className="btn-ghost min-h-11 px-3 text-sm inline-flex items-center gap-1" disabled={!!busy} onClick={onAddVersion}><Plus size={14} aria-hidden="true" />记一版</button>
      </div>
    </section>

    <section className="panel p-4 space-y-2">
      <h3 className="text-sm font-medium text-pi-text">反馈（新的在前，上次反馈高亮）</h3>
      {!project.feedback.length && <p className="text-xs text-pi-dim2">还没有反馈记录。</p>}
      <ul className="space-y-1.5">
        {project.feedback.map(f => <li key={f.id} className={`rounded-pi-md border p-2.5 text-sm ${f.id === latestFeedbackId ? 'border-pi-warning/50 bg-pi-warning-soft/20' : 'border-pi-border-soft'}`}>
          <div className="flex flex-wrap items-center gap-2 text-xs text-pi-dim2">
            {f.id === latestFeedbackId && <span className="text-pi-text">上次反馈</span>}
            <span>{fmt(f.at)}</span>{f.versionLabel && <span>{f.versionLabel}</span>}{f.timepoint && <span>位置 {f.timepoint}</span>}
            <button type="button" className="ml-auto btn-ghost min-h-8 px-2 text-xs" onClick={() => onRemove('feedback', f.id, '这条反馈')}>删除</button>
          </div>
          <p className="text-pi-text mt-1 break-words">{f.text}</p>
        </li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
        <input className="input-pi min-h-11 text-sm flex-1 min-w-[200px]" aria-label="反馈内容" placeholder="反馈内容（如 开场节奏慢）" value={feedbackText} onChange={e => setFeedbackText(e.target.value)} maxLength={2000} />
        <select className="input-pi min-h-11 text-sm" aria-label="反馈针对的版本" value={feedbackVersionId} onChange={e => setFeedbackVersionId(e.target.value)}>
          <option value="">未指定版本</option>
          {project.versions.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
        </select>
        <input className="input-pi min-h-11 text-sm w-32" aria-label="反馈时间点" placeholder="位置/时间点" value={feedbackTimepoint} onChange={e => setFeedbackTimepoint(e.target.value)} maxLength={60} />
        <button type="button" className="btn-ghost min-h-11 px-3 text-sm" disabled={!!busy || !feedbackText.trim()} onClick={onAddFeedback}>记反馈</button>
      </div>
    </section>

    <section className="panel p-4 space-y-2">
      <h3 className="text-sm font-medium text-pi-text">素材</h3>
      {!project.assets.length && <p className="text-xs text-pi-dim2">还没有关联素材。</p>}
      <ul className="space-y-1">
        {project.assets.map(a => <li key={a.id} className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-pi-text break-all">{a.name || a.path}</span>
          <code className={`text-xs font-mono break-all ${a.exists ? 'text-pi-dim2' : 'text-pi-danger'}`}>{a.path}{a.exists ? '' : '（缺失）'}</code>
          {a.exists && a.url && <a className="btn-ghost min-h-9 px-2 text-xs" href={withFileToken(a.url)} target="_blank" rel="noopener noreferrer">打开</a>}
          <button type="button" className="btn-ghost min-h-9 px-2 text-xs text-pi-dim" onClick={() => onRemove('asset', a.id, '这个素材')}>移除</button>
        </li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
        <input className="input-pi min-h-11 text-sm flex-1 min-w-[220px]" aria-label="素材路径" placeholder="素材路径（如 生成物/某图.png）" value={assetPath} onChange={e => setAssetPath(e.target.value)} maxLength={500} />
        <input className="input-pi min-h-11 text-sm w-44" aria-label="素材名称" placeholder="名称（可选）" value={assetName} onChange={e => setAssetName(e.target.value)} maxLength={120} />
        <button type="button" className="btn-ghost min-h-11 px-3 text-sm inline-flex items-center gap-1" disabled={!!busy || !assetPath.trim()} onClick={onAddAsset}><Plus size={14} aria-hidden="true" />关联素材</button>
      </div>
    </section>

    <section className="panel p-4 space-y-2">
      <h3 className="text-sm font-medium text-pi-text">决定</h3>
      {!project.decisions.length && <p className="text-xs text-pi-dim2">还没有记录决定。</p>}
      <ul className="space-y-1">
        {project.decisions.map(d => <li key={d.id} className="flex flex-wrap items-center gap-2 text-sm">
          <select className="input-pi min-h-9 text-xs" aria-label="决定状态" value={d.status} onChange={e => onDecisionStatus(d.id, e.target.value)}>
            <option value="pending">待决定</option><option value="chosen">已定</option><option value="skipped">已跳过</option>
          </select>
          <span className="text-pi-text break-words flex-1">{d.text}</span>
          <button type="button" className="btn-ghost min-h-9 px-2 text-xs text-pi-dim" onClick={() => onRemove('decision', d.id, '这个决定')}>删除</button>
        </li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
        <input className="input-pi min-h-11 text-sm flex-1 min-w-[220px]" aria-label="决定内容" placeholder="决定内容（如 保留第三版）" value={decisionText} onChange={e => setDecisionText(e.target.value)} maxLength={2000} />
        <button type="button" className="btn-ghost min-h-11 px-3 text-sm" disabled={!!busy || !decisionText.trim()} onClick={onAddDecision}>记决定</button>
      </div>
    </section>

    <section className="panel p-4 space-y-2">
      <h3 className="text-sm font-medium text-pi-text">下一步</h3>
      {!project.nextSteps.length && <p className="text-xs text-pi-dim2">还没有待办下一步。</p>}
      <ul className="space-y-1">
        {project.nextSteps.map(n => <li key={n.id} className="flex flex-wrap items-center gap-2 text-sm">
          <label className="inline-flex items-center gap-2 min-h-9 cursor-pointer">
            <input type="checkbox" checked={n.done} disabled={!!busy} onChange={e => onToggleNext(n.id, e.target.checked)} />
            <span className={n.done ? 'text-pi-dim line-through break-words' : 'text-pi-text break-words'}>{n.text}</span>
          </label>
          <button type="button" className="btn-ghost min-h-9 px-2 text-xs text-pi-dim ml-auto" onClick={() => onRemove('nextStep', n.id, '这条下一步')}>删除</button>
        </li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
        <input className="input-pi min-h-11 text-sm flex-1 min-w-[220px]" aria-label="下一步内容" placeholder="下一步（如 改开场节奏，重出第四版）" value={nextText} onChange={e => setNextText(e.target.value)} maxLength={2000} />
        <button type="button" className="btn-ghost min-h-11 px-3 text-sm" disabled={!!busy || !nextText.trim()} onClick={onAddNext}>添加下一步</button>
      </div>
    </section>
  </>
}
