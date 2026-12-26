import fs from 'node:fs'
import path from 'node:path'
import { atomicWriteJson } from './atomic-io.mjs'
import { hashArgs } from './run-effects.mjs'

const fail = (status, error) => ({ status, data: { error } })
const unknown = () => fail(404, 'receipt_unknown')
const pending = () => fail(409, 'receipt_pending')

// The file is both the reservation and the receipt. A crash after reserving
// must never turn "we don't know" into permission to repeat a control action.
export function createMessageReceipts(store, identify, workspace) {
  function describe(body, context) {
    if (!/^msg1-[a-f0-9]{32}$/.test(body?.clientRequestId) ||
        typeof body.sessionId !== 'string' || !body.sessionId ||
        typeof body.message !== 'string' || !body.message.trim() || body.workflow || body.origin) return null
    const actor = identify(context)
    const scope = workspace()
    if (!actor || !scope) return null
    const key = hashArgs([body.sessionId, body.clientRequestId])
    const file = path.join(store.receiptDir, key + '.json')
    return { file, owner: hashArgs([actor,scope]), digest: hashArgs(body) }
  }

  function read(ref, creating) {
    let saved
    try { saved = JSON.parse(fs.readFileSync(ref.file, 'utf8')) }
    catch { return creating ? pending() : unknown() }
    if (saved?.owner !== ref.owner) return creating ? fail(409,'request_conflict') : unknown()
    if (saved.digest !== ref.digest) return fail(409,'request_conflict')
    if (typeof saved.control === 'string' && saved.control) return { status:200, data:{control:saved.control} }
    if (!saved.runId) return pending()
    const run = store.get(saved.runId)
    if (!run || run.id !== saved.runId ||
        hashArgs([run.continuityActor,run.backgroundRecovery?.scope]) !== ref.owner ||
        hashArgs([run.sessionId,run.clientRequestId]) + '.json' !== path.basename(ref.file)) return pending()
    return { status:202, data:{ runId:run.id, sessionId:run.sessionId, status:run.status, lastSeq:0 } }
  }

  return {
    lookup(body, context) {
      const ref = describe(body, context)
      return ref ? read(ref, false) : unknown()
    },
    async submit(body, context, dispatch) {
      const ref = describe(body, context)
      if (!ref) return fail(403,'receipt_unavailable')
      const { file, owner, digest } = ref
      fs.mkdirSync(store.receiptDir, { recursive:true })
      try { fs.writeFileSync(file, JSON.stringify({owner,digest}), {flag:'wx',mode:0o600}) }
      catch (error) {
        if (error.code === 'EEXIST') return read(ref, true)
        throw error
      }
      // A missing receipt beside an older run cannot prove attachment equality.
      if (store.list().some(r=>r.sessionId === body.sessionId && r.clientRequestId === body.clientRequestId)) return pending()
      let result
      try { result = await dispatch() }
      catch (error) {
        if (error.code === 'session_busy' || error.code === 'invalid_request') fs.unlinkSync(file)
        throw error
      }
      const {runId,control} = result.data
      atomicWriteJson(file, { owner, digest, runId, control })
      return result
    },
  }
}
