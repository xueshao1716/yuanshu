import { createRunHistorySnapshot } from './chat-history.mjs'
import { buildConstraint, changesGoal, supplementInput } from './supplement-input.mjs'

const pending = row => row.state==='received' && !row.native
const pause = '补充涉及目标变更，原任务已暂停。请核对原目标与新要求后重新规划。'

// Before the first emitted token/tool the outer loop can switch providers.
// The original request predates any additions adopted by the first provider.
export function supplementRetryOptions(opts,context) {
  const snapshot = context?.getCheckpoint?.()?.historySnapshot
  if (!snapshot?.messages?.some(m=>m._supplement)) return opts
  return {...opts,resumeSnapshot:snapshot,resumeCheckpointKind:'model_request',resumeToolPlan:null}
}

export function supplementChannel({get, save, notify, root, authorized}) {
  const rows = () => get()?.checkpoint?.supplements || []
  const restore = (ref,vision=true) => {
    const row = rows().find(r=>r.id===ref.id && r.state==='applied')
    if (!row) throw Error('补充记录缺失，已暂停恢复。')
    const input = supplementInput(row,{vision,root})
    if (input._supplement.hash!==ref.hash) throw Error('补充内容变化，已暂停恢复。')
    return input
  }
  function commit(run,changes,extra={}) {
    const supplements = run.checkpoint.supplements.map(row=>changes.get(row.id) || row)
    save({...extra,supplements})
    notify(run,'updated',changes.size)
  }
  function consume(history,turn,{vision,stage,guardOnly=false,textRecovery}={}) {
    const run = get(), list = run?.checkpoint?.supplements || []
    if (list.some(r=>r.state==='change')) return {pause}
    const batch = list.filter(pending)
    if (!batch.length) return {messages:[]}
    if (!authorized(run)) return {pause:'当前登录或任务已失效，补充未采用。'}
    const changes = new Map(), messages = []
    const contract = run.clientContract
    const fixed = stage?.advance || contract
    const match = row => buildConstraint(contract,stage?.outputRoot,row.message)
    if (batch.some(row=>fixed ? row.message.trim() && !match(row) : changesGoal(row.message))) {
      const goal = contract ? contract.version+' · '+contract.clients.join('、') : '原任务'
      for (const row of batch) changes.set(row.id,{...row,state:'change',reason:goal+'：请核对整批新要求，重新规划不等于操作授权。'})
      commit(run,changes)
      return {pause}
    }
    if (guardOnly) return {messages:[]}
    let snapshot
    for (const row of batch) {
      let reason
      if (fixed) {
        if (row.files.length || !stage?.advance) {
          changes.set(row.id,{...row,state:'unused',reason:'固定打包执行器不能核对附件或当前目标。'})
          continue
        }
        reason = match(row)
      } else {
        let input
        try { input=supplementInput(row,{vision,root}) }
        catch (e) { changes.set(row.id,{...row,state:'unused',reason:e.message}); continue }
        const trial = createRunHistorySnapshot([...history,...messages,input],{turn,textRecovery})
        const refs = trial.messages.filter(m=>m._supplement).map(m=>m._supplement)
        if (![...messages,input].every(m=>refs.some(ref=>ref.id===m._supplement.id && ref.hash===m._supplement.hash)) ||
            !trial.messages.some(m=>m.role==='user' && !m._supplement)) break
        snapshot = trial
        messages.push(input)
      }
      changes.set(row.id,{...row,state:'applied',reason})
    }
    if (changes.size) commit(run,changes,snapshot ? {
      historySnapshot:snapshot,historyDigest:snapshot.digest,historyCount:snapshot.messages.length,
      checkpointKind:'model_request',turn,step:'model-request',phase:'executing',toolPlan:[],
    } : {})
    return {messages}
  }

  let native, busy=false
  async function flushNative() {
    if (!native || busy) return
    busy=true
    try {
      while (native) {
        const run=get(), row=run?.checkpoint?.supplements?.find(pending)
        if (!row || !authorized(run)) break
        if (consume([],0,{guardOnly:true}).pause) { native.stop?.(); break }
        const change = patch => commit(get(),new Map([[row.id,{...row,...patch}]]))
        if (row.files.length) { change({state:'unused',reason:'原生通道不支持补充附件。'}); continue }
        change({native:true,reason:'已收到，原生通道采用情况待核对。'})
        try { await native.send(row.message) }
        catch { change({state:'unused',reason:'原生通道拒绝了这条补充。'}) }
      }
    } catch {
      // A change may not have reached the checkpoint. Stop, never retry blindly.
      try { await native?.stop?.() } catch {}
    }
    finally { busy=false }
  }
  return {restore, consume, flushNative, attachNative(send,stop) { native=send ? {send,stop} : null; void flushNative() }}
}
