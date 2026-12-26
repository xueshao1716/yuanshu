import { useEffect, useRef, useState } from 'react'
import { RunsApi } from '../../api'
import { dismissSupplement, drainSupplements, listSupplements, type Supplement } from '../../lib/supplement-outbox'

const labels = {queued:'待确认', pending:'待确认', received:'已收到', applied:'已加入当前任务', unused:'未能采用', change:'需确认变更'}
type Props = {scope:string; sessionId:string; revision:number; current:()=>string; insert:(text:string)=>void}

export default function SupplementOutbox({scope,sessionId,revision,current,insert}:Props) {
  const [rows,setRows] = useState<Supplement[]>([])
  const [error,setError] = useState('')
  const [checking,setChecking] = useState(false)
  const check = useRef<(manual?:boolean)=>void>(()=>{})
  useEffect(() => {
    let alive = true, running = false, again = false
    let timer: number | undefined
    const refresh = async (manual=false) => {
      if (running) { again = true; return }
      running = true
      window.clearTimeout(timer)
      setChecking(manual)
      try {
        const items = await listSupplements(scope,sessionId)
        if (!alive || scope !== current()) return
        setRows(items)
        setError('')
        const waiting = items.some(r=>['queued','pending'].includes(r.state) ||
          (r.state === 'received' && (manual || !r.reason?.includes('原生通道'))))
        if (!waiting || document.hidden) return
        await drainSupplements(scope,sessionId,current,RunsApi,manual)
        if (!alive || scope !== current()) return
        setRows(await listSupplements(scope,sessionId))
        if (alive) timer = window.setTimeout(resume,8000)
      } catch {
        if (alive) setError('本机补充记录不可用，请检查存储空间。')
      } finally {
        running = false
        if (alive) setChecking(false)
        if (alive && again) { again = false; resume() }
      }
    }
    const resume = () => { if (!document.hidden) void refresh() }
    check.current = refresh
    window.addEventListener('online',resume)
    document.addEventListener('visibilitychange',resume)
    return () => {
      alive = false
      window.clearTimeout(timer)
      window.removeEventListener('online',resume)
      document.removeEventListener('visibilitychange',resume)
    }
  },[scope,sessionId,current])
  useEffect(()=>{check.current()},[revision,scope,sessionId])
  if (!rows.length && !error) return null
  return <div className="max-h-40 overflow-y-auto text-xs text-pi-dim" aria-live="polite">
    {rows.map((row,i)=>{
      const change = row.state === 'change'
      const pending = row.state === 'queued' || row.state === 'pending'
      const prefix = change ? '/plan 仅重新规划，不执行任何操作，也不新增授权。原目标：' + (row.goal || row.runId) + '\n新要求：' : ''
      return <details key={row.nonce}>
        <summary className="min-h-[44px] cursor-pointer py-3 truncate">
          <span className="text-pi-text">{labels[row.state]}</span>
          {row.files.length > 0 && ' · ' + row.files.length + ' 个附件'} · {row.message || row.files[0]?.path}
        </summary>
        {row.goal && <p className="break-words">原目标：{row.goal}</p>}
        <p className="whitespace-pre-wrap break-words text-pi-text">{change && '新要求：'}{row.message}</p>
        {row.files.map((file,j)=><div key={j} className="break-words">
          {file.path}
          {file.image ? <img className="max-h-32" src={file.image} alt={file.path}/> :
            <pre className="whitespace-pre-wrap break-all">{file.digest || file.content}</pre>}
        </div>)}
        <p>{row.reason || (pending ? (rows.slice(0,i).some(r=>['pending','queued'].includes(r.state)) ?
          '等待上一条核对，原件已保存在本机。' : '等待核对原任务，请勿重复发送。') :
          row.state === 'applied' ? '已纳入任务，不代表执行完成。' : '已保存，等待下一步采用。')}</p>
        {pending || row.state === 'received' ?
          <button className="btn-ghost min-h-[44px]" disabled={checking} onClick={()=>check.current(true)}>
            {checking ? '核对中…' : '核对结果'}</button> :
          <>
            {row.message && <button className="btn-ghost min-h-[44px]" onClick={()=>insert(prefix+row.message)}>
              {change ? '确认变更，填入规划草稿' : '复制文字到草稿'}</button>}
            <button className="btn-ghost min-h-[44px]" onClick={()=>void dismissSupplement(row)?.then(()=>check.current()).catch(()=>setError('移除失败，请稍后重试。'))}>
              移除本机记录</button>
          </>}
      </details>
    })}
    {error && <p role="alert">{error}</p>}
  </div>
}
