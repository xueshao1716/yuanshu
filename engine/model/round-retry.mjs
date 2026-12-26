import { setTimeout as delay } from 'node:timers/promises'
import { isLiveText } from './router.mjs'
import { declaredContextWindow, clampOutputTokens } from '../output-budget.mjs'
import { modelSupportsVision } from '../tool-vision.mjs'

const transient = new Set(['ECONNRESET','ETIMEDOUT','EAI_AGAIN','UND_ERR_CONNECT_TIMEOUT','UND_ERR_SOCKET'])
const limits = new Set(['rate_limit_exceeded','rate_limit_error','insufficient_quota','overloaded_error','quota_exceeded'])
async function classify(error) {
  const status = error?.status
  if (!status) return error?.message === 'timeout' || transient.has(error?.cause?.code ?? error?.code) ? 'network' : 'stop'
  if (![402,429,529,400,404].includes(status)) return 'stop'
  let info = error
  if (typeof error.text === 'function') {
    const body = await error.text().catch(()=>null)
    if (body === null) return 'stop'
    if (body) {
      try { info = JSON.parse(body)?.error } catch { return 'stop' }
      if (!info || typeof info !== 'object') return 'stop'
    }
  }
  // 只接受明确且一致的上游信号，不能让限流码掩盖权限或策略拒绝。
  const codes = [info.code,info.type].filter(value=>value!=null)
  const accepted = [400,404].includes(status) ? code=>code==='model_not_found' : code=>limits.has(code)
  return codes.length && codes.every(accepted) ? 'switch' : 'stop'
}

export function compatibleRoutes(current, configured, available, base, defaultBase) {
  return configured.flatMap(def=>{
    const item = available.find(m=>m.provider===current.provider && m.id===def.id)
    if (!item || !isLiveText(item) || (def.provider && def.provider!==item.provider)) return []
    const candidate = {...item,...def}
    const url = (def.baseUrl || defaultBase || item.baseUrl || '').replace(/\/+$/,'')
    if (!isLiveText(candidate) || url!==base || candidate.api!==current.api ||
        candidate.compat?.supportsTools===false || !!candidate.reasoning!==!!current.reasoning ||
        JSON.stringify(candidate.compat || {})!==JSON.stringify(current.compat || {}) ||
        JSON.stringify(candidate.thinkingLevelMap)!==JSON.stringify(current.thinkingLevelMap) ||
        (declaredContextWindow(candidate)||0)<(declaredContextWindow(current)||0) ||
        clampOutputTokens(candidate)<clampOutputTokens(current) ||
        modelSupportsVision({model:current})!==modelSupportsVision({model:candidate})) return []
    return [candidate]
  })
}

// Persist before POST. A crash after dispatch leaves an indeterminate request,
// never a fresh allowance. Only a definite pre-stream failure can arm another.
export async function requestRound({ledger,turn,digest,route,candidates,send,locked,signal,
  wait=ms=>delay(ms,undefined,{signal})}) {
  ledger.started = true
  let record = ledger.read()
  if (record?.turn > turn || (record?.turn===turn && (record.digest!==digest || record.state!=='ready' ||
      !Number.isInteger(record.attempt) || record.attempt<1 || record.attempt>=3))) {
    throw new Error('本轮已用尽次数或请求状态不明，需核对记录。')
  }
  if (record?.turn!==turn) record = {turn,digest,attempt:0,used:[],next:route,original:route}
  for (;;) {
    signal?.throwIfAborted()
    const selected = record.next
    if (!ledger.guard(turn,digest,record.attempt) || !selected || !candidates().includes(selected) ||
        (selected!==route && locked)) {
      throw new Error('授权、预算、通道或工具回执已变化，未发送模型请求。')
    }
    record = {...record,attempt:record.attempt+1,state:'sending',used:[...new Set([...record.used,selected])]}
    ledger.save(record)
    let response
    try { response = await send(selected,record.attempt) } catch (error) { response = error }
    if (response?.ok) return response
    signal?.throwIfAborted()
    const kind = await classify(response)
    const next = kind==='network' ? selected : kind==='switch' && !locked
      ? candidates().find(id=>!record.used.includes(id)) : null
    const allowed = ledger.canRetry?.() !== false
    const retry = allowed && next && record.attempt<3
    const reason = !allowed ? '工具结果或权限需复核' : kind==='stop' ? '上游拒绝或未知错误' : record.attempt>=3 ? '已达三次请求上限'
      : locked ? '已锁定模型' : '没有兼容的备用通道'
    record = {...record,next,state:retry?'ready':'blocked'}
    ledger.save(record)
    if (!retry) {
      await response?.body?.cancel?.().catch(()=>{})
      const status = Number.isInteger(response?.status) ? ' HTTP '+response.status : ''
      throw new Error(reason+status+'，已保留上一步工具记录。')
    }
    if (kind==='network') await wait(record.attempt===1 ? 1000 : 3000)
  }
}
