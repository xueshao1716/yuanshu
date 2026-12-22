import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Package, Activity, Image, Play, X } from 'lucide-react'
import { withFileToken, type RunSummary, type TimeTask, type SubagentRun } from '../../api'
import type { AssetDelivery } from '../../types'

type Preview = { name: string; url: string; video: boolean }

function DeliveryPreview({ item, onClose }: { item: Preview; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return <dialog ref={dialog} className="board-media" aria-labelledby="board-media-title" onClose={onClose}>
    <header>
      <h2 id="board-media-title">{item.name}</h2>
      <button type="button" aria-label="关闭预览" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
    </header>
    {item.video
      ? <video hidden={failed} controls playsInline preload="metadata" src={item.url} onError={() => setFailed(true)} />
      : <img hidden={failed} src={item.url} alt={item.name} onError={() => setFailed(true)} />}
    {failed && <p role="alert">无法预览，文件可能已移动或格式不受支持。</p>}
    <footer><a href="#/assets" onClick={() => dialog.current?.close()}>去作品页查找</a>
      {!failed && <a href={item.url} target="_blank" rel="noopener noreferrer">打开原文件</a>}
    </footer>
  </dialog>
}

const phaseNames: Record<string, string> = { queued: '排队中', thinking: '思考中', executing: '执行中', remembering: '整理记忆', delivering: '交付中' }
export default function BoardFocus({ schedule, runs, tasks, agents, deliveries, runLoaded, deliveryLoaded, runError, deliveryError, onSession, onTeam }: {
  schedule?: (TimeTask & { ran: boolean })[]
  runs: RunSummary[]; tasks: TimeTask[]; agents: SubagentRun[]; deliveries: AssetDelivery[]
  runLoaded: boolean; deliveryLoaded: boolean; runError?: unknown; deliveryError?: unknown
  onSession: (id: string) => void; onTeam: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [preview, setPreview] = useState<Preview | null>(null)
  const count = runs.length + tasks.length + agents.length
  const showRunning = !!schedule || count > 0 || !runLoaded || !!runError
  const showDeliveries = !!schedule || deliveries.length > 0 || !deliveryLoaded || !!deliveryError
  const [filter, setFilter] = useState('全部')
  const rows = schedule?.filter(t => filter === '全部' || t.ran === (filter === '已运行'))
  const cover = schedule && deliveries.slice(0,4).find(d => /\.(png|jpe?g|webp|gif|avif)$/i.test(d.openPath || d.wsPath || ''))
  if (!showRunning && !showDeliveries) return null

  return <div className="board-focus-grid">
    {showRunning && <section className="board-focus" aria-labelledby="board-running-title">
      <header><h2 id="board-running-title"><Activity size={17} aria-hidden="true" />{schedule ? '任务日程' : '正在执行'}</h2><a href="#/tasks">任务安排<ArrowUpRight size={15} aria-hidden="true" /></a></header>
      {runError ? <p role="alert" className="board-notice">部分运行状态无法更新{count ? '，以下为上次读取的状态。' : '，暂时无法确认是否有任务运行。'}</p>
        : !runLoaded ? <p role="status" className="board-notice">正在读取运行状态…</p> : null}
      <div id="board-running-list" className={expanded ? '' : 'board-collapsed'}>
      {runs.map(r => <button type="button" key={`chat-${r.id}`} className="board-row" disabled={!r.sessionId} onClick={() => onSession(r.sessionId)}><span className="board-running-dot" /><span><strong>{r.messagePreview || '会话任务'}</strong><small>{phaseNames[r.phase] || '处理中'} · 会话</small></span><ArrowUpRight size={16} aria-hidden="true" /></button>)}
      {tasks.map(t => <a href="#/tasks" key={`task-${t.id}`} className="board-row"><span className="board-running-dot" /><span><strong>{t.label || t.prompt}</strong><small>执行中 · 定时任务</small></span><ArrowUpRight size={16} aria-hidden="true" /></a>)}
      {agents.map(a => <button type="button" key={`agent-${a.id}`} className="board-row" onClick={onTeam}><span className="board-running-dot" /><span><strong>{a.task || a.agent}</strong><small>{a.state === 'waiting' ? '等待中' : '执行中'} · {a.agent}</small></span><ArrowUpRight size={16} aria-hidden="true" /></button>)}
      </div>
      {count > 1 && <button className={count > 4 ? 'board-more' : 'board-more board-more-mobile'} type="button"
        aria-controls="board-running-list" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? '收起任务' : `展开全部 ${count} 项`}
      </button>}
      {rows && <>
        <div className="ys-filter" role="group" aria-label="定时任务筛选">
          {['全部','待执行','已运行'].map(key => <button key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{key}</button>)}
        </div>
        {rows.map(t => <a key={t.id} className="board-row" href={'#/tasks?q='+encodeURIComponent(t.label || t.prompt.slice(0,30))}>
          <time>{t.at}</time><span><strong>{t.label || t.prompt}</strong></span>
          <small>{t.ran ? '已运行' : '待执行'}</small><ArrowUpRight size={15}/>
        </a>)}
        {!rows.length && runLoaded && !runError && <p className="ys-quiet">{filter==='全部'?'今天没有其他定时任务。':'暂无符合条件的任务。'}</p>}
      </>}
    </section>}
    {showDeliveries && <section className="board-focus" aria-labelledby="board-delivery-title">
      <header><h2 id="board-delivery-title"><Package size={17} aria-hidden="true" />最近交付</h2><a href="#/assets">全部作品<ArrowUpRight size={15} aria-hidden="true" /></a></header>
      {deliveryError ? <p role="alert" className="board-notice">交付记录无法更新{deliveries.length ? '，以下为上次读取的记录。' : '，请稍后再试。'}</p>
        : !deliveryLoaded ? <p role="status" className="board-notice">正在读取交付记录…</p> : null}
      {deliveries.slice(0, 4).map(d => {
        const path = d.openPath || (d.type === 'file' ? d.wsPath : '')
        const url = path ? `/api/ws/file?path=${encodeURIComponent(path)}` : ''
        const video = /\.(mp4|webm|mov|m4v)$/i.test(path)
        if (video || /\.(png|jpe?g|webp|gif|avif)$/i.test(path)) {
          const Icon = video ? Play : Image
          return <button type="button" className="board-row" key={d.wsPath || d.name} aria-haspopup="dialog"
            onClick={() => setPreview({ name: d.name, url: withFileToken(url), video })}>
            {cover === d && <img className="ys-thumb" alt="" src={withFileToken(url)} loading="lazy" onError={e=>{e.currentTarget.hidden=true}}/>}
            <Icon size={17} aria-hidden="true" /><span><strong>{d.name}</strong><small>{video ? '预览视频' : '预览图片'}</small></span>
          </button>
        }
        return <a className="board-row" key={d.wsPath || d.name} href={url ? withFileToken(url) : '#/assets'} {...(path ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          <Package size={17} aria-hidden="true" /><span><strong>{d.name}</strong><small>{d.mtime ? d.mtime.slice(5, 16).replace('T', ' ') : '未记录交付时间'} · {path ? '打开文件' : '在资产页查看'}</small></span><ArrowUpRight size={16} aria-hidden="true" />
        </a>
      })}
      {schedule && deliveryLoaded && !deliveryError && !deliveries.length && <p className="ys-quiet">还没有交付记录。<a href="#/workshop">开始创作 →</a></p>}
    </section>}
    {preview && <DeliveryPreview item={preview} onClose={() => setPreview(null)} />}
  </div>
}
