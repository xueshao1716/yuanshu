import { createHash } from 'node:crypto'
import { runReport, driftReport } from './dynamic-run.mjs'
import { safeText } from './dynamic-text.mjs'
export { safeText }

// Only structured local references are resolved. Never interpret notification text as a URL or command.
const ref = v => typeof v === 'string' && /^[a-z0-9_-]{1,128}$/i.test(v) ? v : ''
function references(e) {
  const run=e.kind==='run' && /^run:([\w-]{1,128})$/.exec(e.key)
  if(run) return {source:'run',runId:run[1]}
  const batch=e.kind==='image' && /^image:([a-f0-9-]{36})$/.exec(e.key)
  if(batch) return {source:'image',batchId:batch[1]}
  const task=e.kind==='task' && /^task:([\w-]{1,128}):([\w-]{1,128})$/.exec(e.key)
  if (task) return {source:'task',taskId:task[1],queueId:task[2]}
  if (e.kind==='watchdog') {
    const links=[...String(e.body).matchAll(/^· 详情：\/api\/watchdog\/drift\/(drift-\d{8}T\d{6}-[a-f0-9]{6})\s*$/gm)]
    const id=e.incidentId || (links.length===1 ? links[0][1] : '')
    return {source:'watchdog',incidentId:/^drift-\d{8}T\d{6}-[a-f0-9]{6}$/.test(id)?id:''}
  }
  return {source:['system','update','recovery'].includes(e.kind)?'system':'companion'}
}
function issueDetail(i) {
  const tool=ref(i.tool)
  if(tool && Number.isSafeInteger(i.n) && i.n>0) {
    if(i.code==='failing') return tool+' 连续失败 '+i.n+' 次'
    if(i.code==='loop') return tool+' 同参数重复 '+i.n+' 次'
  }
  return safeText(i.detail || i.reason || i.code,180) || '暂无原因记录'
}
function issuesOf(record) {
  return record.issues.map(i=>({
    title:safeText(i.title || i.tool,50) || '运行 '+ref(i.runId || record.id).slice(-6),
    detail:issueDetail(i),
    evidence:(i.samples||[]).slice(0,3).map(s=>safeText(s,160)).join('\n'),
    causes:(i.causes||[]).slice(0,8).map(s=>safeText(s,160)),
    lastAt:Number.isFinite(i.lastAt)?i.lastAt:undefined,
    sessionId:i.runIds?.length>1 ? '' : ref(i.sessionId),
    runId:i.runIds?.length>1 ? '' : ref(i.runId), code:ref(i.code), tool:ref(i.tool)
  }))
}
export function resolveOriginal(r,ctx) {
  if(r.incidentId) {
    const item=ctx.incident(r.incidentId)
    if(item?.id===r.incidentId && item.issues?.length) return {issues:issuesOf(item)}
  }
  if(r.taskId) {
    const task=ctx.findTask(r.taskId)
    const rows=task?.history?.filter(h=>h.queueId===r.queueId)
    if(task?.id===r.taskId && rows?.length===1) {
      const h=rows[0]
      return {name:safeText(task.title || task.label,50) || '定时任务 '+r.taskId.slice(-6),
        status:h.status, reminderStatus:safeText(h.reminderStatus || '',30), result:safeText(h.result,16000,true), truncated:String(h.result||'').length>=16000,
        durationMs:h.durationMs,runId:ref(h.runId)}
    }
  }
  return null
}
export function snapshot(e,ctx) {
  const refs=references(e)
  const original=resolveOriginal(refs,ctx)
  const row={...refs,id:e.id,ts:e.ts,title:safeText(e.title,80)||'元枢',body:safeText(e.body,16000,true),
    sessionId:ref(e.sessionId),pending:e.pending===true,status:safeText(e.status,30)||'已通知',summaryOnly:!original}
  if(refs.source==='run' && e.workspace===ctx.workspace) {
    Object.assign(row,runReport(row,ctx))
  } else if (original?.issues) {
    const [i,...rest]=original.issues
    row.title=i.title+' · '+i.detail.slice(0,48)+(rest.length?' 等 '+original.issues.length+' 项':'')
    row.status='可能跑偏'
    row.body=original.issues.map(issue=>issue.causes.join('\n') || issue.evidence || issue.detail).join('\n')
    row.issues=original.issues
    row.pending=true
    row.sessionId=''
    if(!rest.length && i.runId && i.code) {
      if(e.workspace===ctx.workspace) Object.assign(row,driftReport(i,ctx))
      row.group=JSON.stringify(['watchdog',i.runId,i.sessionId,i.code,i.tool,i.detail,row.status,row.pending])
    }
  } else if (original?.status) {
    row.status=({ok:'已完成',error:'失败',stopped:'已停止'})[original.status] || '已结束'
    if(original.status==='ok' && original.reminderStatus) row.status=original.reminderStatus
    row.pending ||= original.status==='error'
    row.body=original.result || row.body || (row.pending?'暂无原因记录':'暂无结果记录')
    row.title=original.name+' · '+row.status+(row.pending?'：'+row.body.slice(0,40):'')
    row.durationMs=original.durationMs
    row.runId=original.runId
    const digest=createHash('sha256').update(row.body).digest('hex')
    row.group=JSON.stringify(['task',row.taskId,row.queueId,row.status,digest,row.pending])
  } else if(refs.source==='task' && row.title.includes('失败')) {
    row.pending=true
    row.status='失败'
  } else if(refs.source==='watchdog') {
    row.pending=true
    row.status='可能跑偏'
  }
  return row
}
