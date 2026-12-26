import { matches, type Outgoing } from './message-outbox'
import { transaction } from './message-storage'
import type { RunsApi } from '../api'

export interface Attachment { path: string; content: string; image?: string; digest?: string }
interface Draft {
  scope: string
  sessionId: string
  runId?: string
  origin?: Outgoing['body']
  goal?: string
  attempt: number
  message: string
  files: Attachment[]
}
export interface Supplement extends Draft {
  nonce: string
  sequence: number
  state: 'queued' | 'pending' | 'received' | 'applied' | 'unused' | 'change'
  reason?: string
}
type Transport = Pick<typeof RunsApi, 'receipt' | 'supplement' | 'supplementReceipt'>

export async function queueSupplement(draft: Draft) {
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('')
  const row = { ...draft, nonce, state:'queued' }
  if (draft.message.length > 4000 || draft.files.length > 20 || draft.files.filter(f=>f.image).length > 3 ||
      new Blob([JSON.stringify({message:draft.message, files:draft.files})]).size + 1024 > 12 * 1024 * 1024)
    throw new RangeError('单条最多 4000 字、20 个文件、3 张图，合计不超过 12 MiB。')
  await transaction('readwrite', store => {
    store.add(row)
    return () => undefined
  }, true)
}

export function listSupplements(scope: string, sessionId: string) {
  return transaction<Supplement[]>('readonly', store => {
    const rows = store.index('session').getAll([scope,sessionId])
    return () => rows.result
  }, true)
}

// Only the tab that commits queued -> pending may send. A pending row is read-only on the wire.
function transition(row: Supplement, next: Supplement | null) {
  return transaction('readwrite', store => {
    let changed = false
    const req = store.get(row.sequence)
    req.onsuccess = () => {
      if (req.result?.nonce !== row.nonce || req.result.state !== row.state) return
      if (next) store.put(next)
      else store.delete(row.sequence)
      changed = true
    }
    return () => changed
  }, true)
}

export function dismissSupplement(row: Supplement) {
  if (['unused','change','applied'].includes(row.state)) return transition(row,null)
}

export async function drainSupplements(scope: string, sessionId: string, current: () => string, api: Transport,
  manual = false) {
  const valid = () => scope === current() && navigator.onLine !== false
  for (let row of await listSupplements(scope,sessionId)) {
    if (!valid()) return
    if (!['queued','pending','received'].includes(row.state)) continue
    if (row.state === 'received' && row.reason?.includes('原生通道') && !manual) continue
    let runId = row.runId
    if (!runId) {
      if (!row.origin || row.origin.sessionId !== sessionId) return
      const result = await api.receipt(row.origin).catch(() => null)
      if (!valid() || !matches(result,sessionId)) return
      if ('control' in result) {
        await transition(row,{...row,state:'unused',reason:'原消息没有创建任务。'})
        continue
      }
      runId = result.runId
    }
    const submit = row.state === 'queued'
    if (submit) {
      const claimed: Supplement = {...row,runId,origin:undefined,state:'pending'}
      if (!await transition(row,claimed)) return
      if (!valid()) { await transition(claimed,row); return }
      row = claimed
    }
    const target = {runId,sessionId,attempt:row.attempt,id:runId+':'+row.nonce}
    try {
      const result: any = submit
        ? await api.supplement({...target,sequence:row.sequence,message:row.message,files:row.files})
        : await api.supplementReceipt(target)
      if (!valid() || result?.id !== target.id || !['received','applied','change','unused'].includes(result.state)) return
      const reason = typeof result.reason === 'string' ? result.reason : undefined
      if (!await transition(row,{...row,state:result.state,reason})) return
    } catch (e: any) {
      if (!valid()) return
      if (submit && [400,403,409,413,404,405].includes(e.status)) {
        const reason = e.status === 409 ? '原任务已收尾、已换代或编号冲突。' :
          e.status === 403 ? '没有原任务权限。' : e.status === 413 ? '补充容量不足，请拆分或稍后再试。' :
          e.status === 400 ? '请检查附件格式、数量和正文长度。' : '服务不支持任务补充，请升级。'
        await transition(row,{...row,state:'unused',reason})
      } else if (row.state !== 'received') return
    }
  }
}
