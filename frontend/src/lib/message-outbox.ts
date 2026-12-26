import { hash } from 'fast-sha256'
import type { RunStatus } from './run-events'

interface MessageBody {
  sessionId: string
  message: string
  files?: { path: string; content: string }[]
  model?: string
  params?: { temperature?: number; top_p?: number }
  timeZone: string
  continuity: true
}
export interface Outgoing {
  scope: string
  id: string
  at: number
  state: 'prepared' | 'pending' | 'rejected'
  body: MessageBody & { clientRequestId: string }
}
type Receipt = { control: string } | { runId: string; sessionId: string; status: RunStatus; lastSeq: number }
type Transport = (body: Outgoing['body']) => Promise<unknown>
type Storage = { transition: (item: Outgoing, next: Outgoing['state']) => Promise<boolean> }

const hex = (bytes: Uint8Array) => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')
export function deliveryScope(base: string, token: string) {
  return hex(hash(new TextEncoder().encode(JSON.stringify([base, token]))))
}
export function newMessage(scope: string, body: MessageBody): Outgoing {
  const id = 'msg1-' + hex(crypto.getRandomValues(new Uint8Array(16)))
  // Snapshot the two mutable fields without requiring structuredClone on older WebViews.
  const snapshot = { ...body, files: body.files?.map(file => ({ ...file })),
    params: body.params && { ...body.params }, clientRequestId: id }
  return { scope, id, at: Date.now(), state: 'prepared', body: snapshot }
}

export function matches(value: any, session: string): value is Receipt {
  if (typeof value?.control === 'string' && value.control.trim() && !value.runId) return true
  return value?.sessionId === session && typeof value.runId === 'string' && !!value.runId &&
    ['queued','running','stopping','completed','failed','stopped','interrupted'].includes(value.status) &&
    value.lastSeq === 0 && !('control' in value)
}

// Only a committed transition from an unsent state may issue a create.
// After a lost response even "not found" is not proof the command never ran.
export async function deliver(item: Outgoing, storage: Storage, current: () => string,
  send: Transport, lookup: Transport, online = () => globalThis.navigator?.onLine !== false
): Promise<{ state: Outgoing['state']; receipt?: Receipt }> {
  const pending = { state: 'pending' } as const
  const valid = () => item.scope === current() && item.id === item.body.clientRequestId
  if (!valid()) return pending
  if (item.state === 'prepared' || item.state === 'rejected') {
    if (!online()) return { state: item.state }
    if (!await storage.transition(item, 'pending')) return pending
    if (!valid()) {
      await storage.transition({ ...item, ...pending }, item.state)
      return { state: item.state }
    }
    try {
      const response = await send(item.body)
      if (valid() && matches(response, item.body.sessionId)) return { ...pending, receipt: response }
    } catch (error: any) {
      if (error?.status === 409 && error.message === 'session_busy' &&
          await storage.transition({ ...item, ...pending }, 'rejected')) return { state: 'rejected' }
    }
  }
  if (!valid()) return pending
  try {
    const response = await lookup(item.body)
    if (valid() && matches(response, item.body.sessionId)) return { ...pending, receipt: response }
  } catch { /* Keep the original for the next read-only check. */ }
  return pending
}
