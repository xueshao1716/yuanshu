import { createHash } from 'node:crypto'

// Only structured local references are resolved. Never interpret notification text as a URL or command.
const ref = v => typeof v === 'string' && /^[a-z0-9_-]{1,128}$/i.test(v) ? v : ''
export function safeText(value, limit=600, preserveWhitespace=false) {
  return String(value ?? '').slice(0,32000)
    .replace(/```[\s\S]*?(?:```|$)|`[^\n`]+`/g,'[已隐藏]')
    .replace(/(?:^|\s)(?:[$>]\s+|(?:cmd(?:\.exe)?|powershell|pwsh|bash|sh|curl|git|npm|node|python3?|rm|sudo|wget|ssh|ffmpeg|adb)\s+)[^\n]*/gim,' [命令已隐藏]')
    .replace(/(?:https?:\/\/|[a-z]:[\\/]|\\\\|\/(?:api\/|[\w.-]+\/))\S*/gi,'[地址已隐藏]')
    .replace(/(?:authorization|bearer|cookie|password|passwd|token|secret|api[_-]?key|密码|令牌|密钥)["'\s:=：]+[^\n]*/gi,'[凭据已隐藏]')
    .replace(/\b(?:sk-|ghp_|github_pat_|eyJ)[\w.-]{8,}/g,'[凭据已隐藏]')
    .replace(preserveWhitespace ? /[ \t]+/g : /\s+/g,' ').trim().slice(0,limit)
}
function references(e) {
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
    evidence:safeText(i.samples?.[0],160),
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
        status:h.status, result:safeText(h.result,16000,true), truncated:String(h.result||'').length>=16000,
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
  if (original?.issues) {
    const [i,...rest]=original.issues
    row.title=i.title+' · '+i.detail.slice(0,48)+(rest.length?' 等 '+original.issues.length+' 项':'')
    row.status='可能跑偏'
    row.body=(i.evidence || i.detail)+' · 提醒时未干预'
    row.issues=original.issues
    row.pending=true
    row.sessionId=''
    if(!rest.length && i.runId && i.code)
      row.group=JSON.stringify(['watchdog',i.runId,i.sessionId,i.code,i.tool,i.detail,row.status,row.pending])
  } else if (original?.status) {
    row.status=({ok:'已完成',error:'失败',stopped:'已停止'})[original.status] || '已结束'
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
