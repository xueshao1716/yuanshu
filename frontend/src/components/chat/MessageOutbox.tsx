import { useEffect, useRef, useState } from 'react'
import type { Outgoing } from '../../lib/message-outbox'
import { messageStorage } from '../../lib/message-storage'

interface Props {
  scope: string
  sessionId: string
  revision: number
  busy: boolean
  unsaved: Outgoing | null
  check: (item: Outgoing) => Promise<boolean>
  retry: (item: Outgoing) => void
}

export default function MessageOutbox({ scope, sessionId, revision, busy, unsaved, check, retry }: Props) {
  const [rows, setRows] = useState<Outgoing[]>([])
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  const sequence = useRef(0)
  const checkRef = useRef(check)
  checkRef.current = check

  const load = async (verify: boolean, id?: string) => {
    const generation = ++sequence.current
    setChecking(verify)
    setError('')
    try {
      const items = await messageStorage.list(scope, sessionId)
      if (generation !== sequence.current) return
      setRows(items)
      if (!verify) return
      for (const item of items) {
        if (generation !== sequence.current) return
        if (item.state !== 'pending' || (id && item.id !== id)) continue
        if (await checkRef.current(item)) {
          setRows(prev => prev.filter(row => row.id !== item.id))
        } else if (id) {
          setError('暂未确认，请稍后再核对，勿重复发送。')
        }
      }
    } catch {
      if (generation === sequence.current) setError('本机发件箱不可用，请检查存储空间。')
    } finally {
      if (generation === sequence.current) setChecking(false)
    }
  }

  useEffect(() => {
    const resume = () => { if (!document.hidden) void load(true) }
    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      sequence.current++
      window.removeEventListener('online', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [scope, sessionId])
  useEffect(() => {
    void load(!busy)
  }, [revision])

  const items = unsaved ? [unsaved, ...rows] : rows
  if (!items.length && !error) return null
  return (
    <div className="max-h-40 overflow-y-auto text-xs text-pi-dim" aria-live="polite">
      {items.map(item => {
        const pending = item.state === 'pending'
        const label = pending ? '待确认' : item.state === 'rejected' ? '会话忙，未受理' : '未发送'
        return (
          <div key={item.id} className="flex items-center gap-2 py-1">
            <span className="shrink-0">{label}</span>
            <span className="truncate flex-1">{item.body.message}</span>
            {!!item.body.files?.length && <span>{item.body.files.length} 个附件</span>}
            <button className="btn-ghost shrink-0 min-h-[44px]" disabled={busy || checking}
              aria-label={`${pending ? '核对结果' : '原件重试'}：${item.body.message.slice(0, 30)}`}
              onClick={() => pending ? void load(true, item.id) : retry(item)}>
              {pending ? (checking ? '核对中…' : '核对结果') : '原件重试'}
            </button>
          </div>
        )
      })}
      {error && <p className="py-1">{error}</p>}
    </div>
  )
}
