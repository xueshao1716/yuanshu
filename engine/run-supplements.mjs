import { hashArgs } from './run-effects.mjs'
import { belongs } from './run-continuity.mjs'
import { scopeKey } from './run-recovery.mjs'

const limit = 12 * 1024 * 1024
const size = body => Buffer.byteLength(JSON.stringify(body))
const reply = (status,error) => ({status,data:{error}})
const receipt = ({id,state,reason}) => ({status:200,data:{id,state,reason}})
const rows = run => run.checkpoint?.supplements || []
const validPath = p => typeof p === 'string' && p.length <= 512 &&
  !/[\\:\x00-\x1f]/.test(p) && p.split('/').every(s=>s && s !== '.' && s !== '..' && !/[. ]$/.test(s))
const validFile = f => validPath(f?.path) && typeof f.content === 'string' &&
  Object.keys(f).every(key=>['path','content','image','digest'].includes(key)) &&
  (f.digest === undefined || (!f.content && !f.image && typeof f.digest==='string' && /^[a-f0-9]{64}$/.test(f.digest))) &&
  (f.image === undefined || (!f.content && typeof f.image==='string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(f.image)))

export function createSupplements({store, executions, continuityActor, workspaceScope, append}) {
  const owns = (run,ctx) => run && belongs(run,continuityActor(ctx),scopeKey(workspaceScope()))
  const notify = (run,type,count) => {
    try { append(run,'supplement_'+type,{count}) } catch { /* durable receipt wins */ }
  }
  function submit(body,ctx,check=false) {
    const {runId,sessionId,attempt,id,sequence,message,files} = body || {}
    if (typeof runId !== 'string' || !/^[\w-]{1,80}$/.test(runId) || typeof id !== 'string' ||
        !id.startsWith(runId+':') || !/^[\w-]{16,80}$/.test(id.slice(runId.length+1)) ||
        !Number.isSafeInteger(attempt) || attempt<0) return reply(400,'invalid_target')
    const run = store.get(runId)
    if (!owns(run,ctx) || run.sessionId !== sessionId) return reply(403,'not_owner')
    const list = rows(run)
    const existing = list.find(r=>r.id===id)
    if (existing && existing.attempt!==attempt) return reply(409,'different_target')
    if (check) return existing ? receipt(existing) : reply(404,'not_received')
    if (!Number.isSafeInteger(sequence) || sequence<1 || typeof message!=='string' || message.length>4000 ||
        !Array.isArray(files) || (!message.trim() && !files.length) || files.length>20 ||
        !files.every(validFile) || files.filter(f=>f.image).length>3) return reply(400,'invalid_supplement')
    const bytes = size(body)
    if (bytes>limit) return reply(413,'too_large')
    const digest = hashArgs(body)
    if (existing) return existing.digest===digest ? receipt(existing) : reply(409,'different_content')
    const control = executions.get(runId)
    if (!control || control.stopRequested || run.stopRequestedAt || !['running','queued'].includes(run.status)
        || run.checkpoint.attempt!==attempt) return reply(409,'task_closed')
    const pending = list.filter(r=>r.state==='received')
    if (pending.length>=32 || pending.reduce((n,r)=>n+r.bytes,bytes)>limit) return reply(413,'queue_full')
    const row = {id,attempt,sequence,message,files,bytes,digest,state:'received'}
    store.saveCheckpoint(runId,{supplements:[...list,row]})
    notify(run,'received',1)
    control.body.__runContext.steering.flushNative?.()
    return receipt(row)
  }
  function settle(run, reason='原任务已结束，未赶上下一轮。') {
    const pending = rows(run).filter(r=>r.state==='received' && !r.native)
    if (!pending.length) return run
    const updated = store.saveCheckpoint(run.id,{supplements:rows(run).map(r=>
      pending.includes(r) ? {...r,state:'unused',reason} : r)})
    notify(updated,'unused',pending.length)
    return updated
  }
  return {submit,owns,settle,notify}
}
