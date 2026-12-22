import { useState } from 'react'
import useSWR from 'swr'
import { ShieldCheck, Wrench, CheckCircle2, AlertTriangle, History } from 'lucide-react'
import { CreativeQualityApi, type QualityReport, type QualityIssue, type QualityAutoFixReport } from '../../api'
import { toast } from '../shell/Toast'

// 创作质检：视频（黑帧/重复/字幕/声音）、演示稿溢出、图片、代码；
// 缺陷定位到时间点、页码或文件；演示稿溢出可自动修正，最多 2 轮、超预算立即停、保留原版与对比。
type Kind = 'video' | 'deck' | 'image' | 'code'
const KIND_LABELS: Record<Kind, string> = { video: '视频', deck: '演示稿', image: '图片', code: '代码' }
const EXAMPLES: Record<Kind, string> = {
  video: '交付/宣传片-v3.mp4', deck: 'workshop-out/ppthtml-xxx', image: '生成物/图片/xx.png', code: 'scripts/xx.mjs',
}
const fmt = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
const STOP_REASON: Record<string, string> = {
  passed: '修正后通过', max_rounds: '两轮已用完，仍有问题', budget: '超出预算，已立即停止',
  no_change: '没有可自动修正的改动', fixer_error: '自动修正器出错', check_error: '修正后复检出错',
  stopped: '已停止', no_auto_fixer: '该类型没有内置自动修正器',
}
const reasonText = (r?: string) => STOP_REASON[r || ''] || r || '已停止'

function locator(issue: QualityIssue) {
  const parts: string[] = []
  if (issue.timeStart != null) parts.push(`时间点 ${issue.timepoint || ''}${issue.timeEnd != null ? `–${Number(issue.timeEnd).toFixed(1)}s` : ''}`)
  else if (issue.timepoint) parts.push(`时间点 ${issue.timepoint}`)
  if (issue.page) parts.push(`第 ${issue.page} 页`)
  if (issue.file) parts.push(`文件 ${issue.file}`)
  if (issue.line) parts.push(`第 ${issue.line} 行`)
  return [...new Set(parts)].join(' · ')
}

function IssueList({ issues }: { issues: QualityIssue[] }) {
  if (!issues.length) return <p className="text-sm text-pi-dim2">没有发现问题。</p>
  return <ul className="space-y-1.5">
    {issues.map((it, i) => <li key={`${it.code}:${it.page || it.line || it.timeStart || ''}:${i}`} className="rounded-pi-md border border-pi-border-soft p-2.5 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`text-[11px] px-1.5 py-0.5 rounded-pi-pill border ${it.severity === 'error' ? 'border-pi-danger/40 text-pi-danger' : 'border-pi-warning/50 text-pi-text'}`}>{it.severity === 'error' ? '错误' : '提醒'}</span>
        <code className="text-[11px] text-pi-dim2">{it.code}</code>
        {it.title && <span className="text-xs text-pi-dim2">{it.title}</span>}
        {locator(it) && <span className="text-[11px] text-pi-dim2 ml-auto text-right break-all">{locator(it)}</span>}
      </div>
      <p className="text-pi-text mt-1 break-words">{it.message}</p>
    </li>)}
  </ul>
}

function summaryLine(r: QualityReport) {
  const s: any = r.summary || {}
  if (r.kind === 'video') return `时长 ${s.durationSec != null ? Number(s.durationSec).toFixed(1) + 's' : '?'} · ${s.width || '?'}×${s.height || '?'} · 黑帧 ${s.blackCount ?? 0} · 重复 ${s.repeatCount ?? 0} · 冻结 ${s.freezeCount ?? 0} · 静音 ${s.silenceCount ?? 0} · 字幕 ${s.subtitleCount || s.sidecarSubtitle || '无'}`
  if (r.kind === 'deck') return `共 ${r.pages ?? s.pages ?? '?'} 页 · 溢出 ${s.overflowCount ?? 0} 处 · 检测方式 ${s.detection === 'browser' ? 'Chromium 实测 1280×720' : '静态估算（浏览器不可用）'}`
  if (r.kind === 'image') return `${s.width || '?'}×${s.height || '?'}${s.sizeBytes ? ` · ${Math.round(Number(s.sizeBytes) / 1024)} KB` : ''}`
  return `文件类型 ${s.extension || '?'}`
}

export default function QualityPanel() {
  const [kind, setKind] = useState<Kind>('video')
  const [target, setTarget] = useState('')
  const [busy, setBusy] = useState('')
  const [report, setReport] = useState<QualityReport | null>(null)
  const [autoReport, setAutoReport] = useState<QualityAutoFixReport | null>(null)
  const { data: historyData, mutate: mutateHistory } = useSWR('creative-quality-reports', CreativeQualityApi.reports, { revalidateOnFocus: false })
  const history = (historyData?.reports || []).filter(r => Array.isArray((r as QualityReport).issues)).slice(0, 10)

  async function runCheck() {
    const t = target.trim()
    if (!t) { toast('先填要检查的文件或演示稿目录（如 交付/宣传片-v3.mp4）', 'error'); return }
    if (busy) return
    setBusy('check'); setAutoReport(null)
    try {
      const r = await CreativeQualityApi.check(kind, t)
      setReport(r.report)
      await mutateHistory()
      toast(r.report.ok ? '检查通过' : `发现 ${r.report.issues.length} 个问题`, r.report.ok ? 'ok' : 'error')
    } catch (e: any) { toast(e?.message || '检查失败', 'error') }
    finally { setBusy('') }
  }
  async function runFix() {
    if (!report || busy) return
    setBusy('fix')
    try {
      const r = await CreativeQualityApi.autofix('deck', report.target, { maxRounds: 2, budgetMs: 120_000 })
      setAutoReport(r.report)
      await mutateHistory()
      toast(r.report.ok ? '自动修正后通过' : reasonText(r.report.stoppedReason), r.report.ok ? 'ok' : 'error')
    } catch (e: any) { toast(e?.message || '自动修正失败', 'error') }
    finally { setBusy('') }
  }

  const canFix = report?.kind === 'deck' && report.issues.some(i => i.code === 'deck_overflow')
  return (
    <div className="space-y-4">
      <section className="panel p-4 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-pi-text inline-flex items-center gap-2"><ShieldCheck size={18} aria-hidden="true" />创作质检</h2>
          <p className="text-xs text-pi-dim leading-relaxed mt-1">先查视频黑帧、画面冻结/重复、字幕与声音；也可查演示稿溢出、图片空镜/分辨率、代码语法。缺陷会定位到<strong className="text-pi-text">时间点、页码或文件</strong>；演示稿溢出可自动修正，<strong className="text-pi-text">最多 2 轮，超预算立即停，原版与对比都会保留</strong>。</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="检查类型">
          {(Object.keys(KIND_LABELS) as Kind[]).map(k => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
            className={`min-h-10 px-3 rounded-pi-md border text-sm ${kind === k ? 'bg-pi-accent text-pi-on-accent border-pi-accent' : 'btn-ghost border-pi-border-soft text-pi-dim'}`}>{KIND_LABELS[k]}</button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <input className="input-pi min-h-11 text-sm flex-1 min-w-[240px]" aria-label="要检查的目标" placeholder={`目标路径（如 ${EXAMPLES[kind]}）`} value={target} onChange={e => setTarget(e.target.value)} maxLength={500} />
          <button type="button" className="btn-primary min-h-11 px-4 text-sm inline-flex items-center gap-1.5" disabled={!!busy} onClick={() => void runCheck()}>{busy === 'check' ? '检查中…' : '开始检查'}</button>
        </div>
        <p className="text-[11px] text-pi-dim2">演示稿写 <code>workshop-out/ppthtml-xxx</code>（也可只写 ppthtml-xxx）。视频质检会完整解码，长片请留时间。</p>
      </section>

      {report && <section className="panel p-4 space-y-3" aria-label="检查结果">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5">
              {report.ok ? <CheckCircle2 size={16} aria-hidden="true" /> : <AlertTriangle size={16} aria-hidden="true" />}
              {report.ok ? '检查通过' : `发现 ${report.issues.length} 个问题`}
            </h3>
            <p className="text-xs text-pi-dim2 mt-1 break-all">{KIND_LABELS[report.kind]} · {report.target}{report.at ? ` · ${fmt(report.at)}` : ''}</p>
          </div>
          <span className="text-xs text-pi-dim2">{summaryLine(report)}</span>
        </div>
        <IssueList issues={report.issues} />
        {report.kind === 'deck' && <div className="space-y-1.5">
          <button type="button" className="btn-primary min-h-11 px-3 text-sm inline-flex items-center gap-1.5" disabled={!!busy || !canFix} onClick={() => void runFix()}><Wrench size={15} aria-hidden="true" />{busy === 'fix' ? '正在修正…' : '自动修正溢出（最多 2 轮）'}</button>
          {!canFix && <p className="text-[11px] text-pi-dim2">只有出现「演示稿溢出」时可自动修正；其它版式提示不会自动改。{report.issues.length > 0 ? '' : ''}</p>}
          <p className="text-[11px] text-pi-dim2">自动修正只对溢出页做保守缩放（每轮 ×0.88），不会改文案；任何修正前先把原版完整备份。</p>
        </div>}
      </section>}

      {autoReport && <section className="panel p-4 space-y-3" aria-label="自动修正结果">
        <div>
          <h3 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5"><Wrench size={16} aria-hidden="true" />自动修正：{reasonText(autoReport.stoppedReason)}</h3>
          <p className="text-xs text-pi-dim2 mt-1">用了 {autoReport.rounds.length}/{autoReport.maxRounds} 轮 · 预算 {Math.round(autoReport.budgetMs / 1000)} 秒 · 实际用时 {autoReport.elapsedMs ?? 0} ms</p>
          <p className="text-[11px] text-pi-dim2 mt-1 break-all">原版保留：<code>{autoReport.originalPath}</code> · 当前版本：<code>{autoReport.finalPath}</code></p>
        </div>
        {autoReport.rounds.length > 0 && <ol className="space-y-1 text-xs text-pi-dim">
          {autoReport.rounds.map(r => <li key={r.round} className="break-words">第 {r.round} 轮：{r.beforeIssues} → {r.afterIssues ?? '?'} 个问题{r.fixSummary ? ` · ${r.fixSummary}` : ''}{r.error ? ` · 出错：${r.error}` : ''}</li>)}
        </ol>}
        <div className="grid md:grid-cols-2 gap-3">
          <div><h4 className="text-xs font-medium text-pi-text mb-1.5">修正前（{autoReport.comparison?.beforeCount ?? autoReport.before?.issues.length ?? 0}）</h4><IssueList issues={autoReport.comparison?.beforeIssues || autoReport.before?.issues || []} /></div>
          <div><h4 className="text-xs font-medium text-pi-text mb-1.5">修正后（{autoReport.comparison?.afterCount ?? autoReport.after?.issues.length ?? 0}）</h4><IssueList issues={autoReport.comparison?.afterIssues || autoReport.after?.issues || []} /></div>
        </div>
      </section>}

      <section className="panel p-4 space-y-2">
        <h3 className="text-sm font-medium text-pi-text inline-flex items-center gap-1.5"><History size={15} aria-hidden="true" />最近检查报告</h3>
        {history.length === 0 && <p className="text-xs text-pi-dim2">还没有报告。检查结果会留在工作区 <code>记忆/运行时/创作质检/</code>。</p>}
        <ul className="space-y-1">
          {history.map(r => <li key={r.id || `${r.kind}:${r.target}:${r.at}`}>
            <button type="button" className="w-full text-left rounded-pi-md px-2 py-2 min-h-10 text-sm hover:bg-pi-bg2/50" onClick={() => { setKind(r.kind); setTarget(r.target); setReport(r); setAutoReport(null) }}>
              <span className={r.ok ? 'text-pi-success' : 'text-pi-danger'}>{r.ok ? '通过' : `${r.issues.length} 个问题`}</span>
              <span className="text-pi-text ml-2">{KIND_LABELS[r.kind] || r.kind}</span>
              <span className="text-pi-dim2 text-xs ml-2 break-all">{r.target}</span>
              <span className="text-pi-dim2 text-[11px] ml-2">{fmt(r.at)}</span>
            </button>
          </li>)}
        </ul>
      </section>
    </div>
  )
}
