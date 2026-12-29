import { safeText, failureCause } from './dynamic-text.mjs'

const size=value=>/^[1-9]\d{0,4}x[1-9]\d{0,4}$/.test(value)?value.replace('x','×'):''
function imageOf(data) {
  if(data.type!=='image' || data.source!=='tool' || data.toolName!=='generate_image' ||
    !String(data.url).startsWith('/api/ws/file?')) return
  const paths=new URLSearchParams(data.url.slice(data.url.indexOf('?')+1)).getAll('path')
  const path=paths[0]?.replaceAll('\\','/')
  if(paths.length!==1 || !/^生成物\/图片\/(?:\d{4}-\d{2}-\d{2}\/)?[\p{L}\p{N}\p{M}_. 【】（），。：、！()_-]{1,200}\.(png|jpe?g|webp|gif)$/iu.test(path)) return
  const v=data.verification||{}
  const actual=size(v.width+'x'+v.height)||size(v.actualSize)
  const target=size(v.requestedSize)
  const exact=!!actual && !!target && actual===target && v.exactSize===true
  const model=safeText(String(data.model||'').split('/').pop(),90)
  const caption=[model,actual && '实际 '+actual,target && target!==actual && '目标 '+target].filter(Boolean).join(' · ')
  return {path,caption:caption||'生成图片',exact}
}

function load(ctx,id,sessionId) {
  if(!id || !sessionId || !ctx.findRun || !ctx.readEvents) return
  const run=ctx.findRun(id)
  if(!run || run.id!==id || run.sessionId!==sessionId || run.kind==='internal' || run.clientContract) return
  const events=ctx.readEvents(id).filter(e=>e?.runId===id && e.sessionId===sessionId && e.data)
  const gate=ctx.delivery?.(id)
  const red=gate?.verdict==='RED'
  const durationMs=Date.parse(run.completedAt||run.failedAt)-Date.parse(run.startedAt||run.createdAt)
  let text=''
  for(const {type,data} of events) {
    if(['tool','tool_end','tool_started','tool_finished','retry','resumed'].includes(type)) text=''
    if(type==='delta' && typeof data.text==='string') text+=data.text
  }
  const reply=!red && ['completed','failed'].includes(run.status) ? safeText(text,16000,true) : ''
  return {run,events,red,reply,gate,durationMs:durationMs>=0?durationMs:undefined}
}

function evidence(events,issue) {
  const causes=new Set(issue?.causes||[])
  const images=new Map()
  let failed=false, recovery=''
  for(const {type,data,ts} of events) {
    const at=Date.parse(ts)
    if(type==='tool_end' && (!issue || issue.tool===data.name)) {
      if(data.isError===true) {
        failed=true
        recovery='仍失败'
        const reason=failureCause(data.output)
        if(reason) causes.add(reason)
        if(issue) images.clear()
      } else if(issue && failed && data.isError===false && issue.tool!=='generate_image' && at>issue.lastAt) {
        recovery='已恢复'
      }
    }
    if(type!=='media' || (issue && (!failed || issue.tool!==data.toolName || !(at>issue.lastAt)))) continue
    const image=imageOf(data)
    if(!image) continue
    images.set(image.path,image)
    recovery=image.exact?'已恢复':'部分恢复'
  }
  return {images:[...images.values()].slice(-12),causes:[...causes].slice(-8),recovery}
}

const lines=(...parts)=>parts.filter(Boolean).join('\n')
const outputs=images=>images.map(i=>'已出图：'+i.caption).join('\n')
const gateProblem=gate=>'验收未通过：'+(safeText(gate.summary,400)||'请核对交付记录')
export function runReport(row,ctx) {
  const data=load(ctx,row.runId,row.sessionId)
  if(!data || !['completed','failed'].includes(data.run.status)) return
  const {run,events,red,gate,reply,durationMs}=data
  const {images,causes}=evidence(events)
  const failed=run.status==='failed'
  const status=failed?'失败':red?'验收未通过':'已结束'
  const problem=red?gateProblem(gate):''
  const error=failed?'失败原因：'+(failureCause(run.error)||safeText(run.error,500)||'暂无原因记录'):''
  const body=lines(error,problem,outputs(images),...causes,reply && '\n'+reply).trim()
  if(!body) return
  return {title:(safeText(run.title,56)||'对话任务')+' · '+status,status,durationMs,images,
    body:body.slice(0,16000),pending:failed||red,summaryOnly:false,truncated:body.length>16000||reply.length===16000}
}

export function driftReport(issue,ctx) {
  const data=load(ctx,issue.runId,issue.sessionId)
  if(!data || issue.code!=='failing' || !issue.tool) return
  const {images,causes,recovery}=evidence(data.events,issue)
  const status=data.red?'验收未通过':recovery||'暂无恢复证据'
  const reason=causes.length?causes.join('\n'):issue.evidence||issue.detail
  const body=lines(data.red?gateProblem(data.gate):'后续：'+status,outputs(images),reason,data.reply && '\n'+data.reply)
  return {status,images,body:body.slice(0,16000),pending:status!=='已恢复',durationMs:data.durationMs,
    finalReport:['completed','failed'].includes(data.run.status) && (data.red || !!data.reply),
    truncated:body.length>16000||data.reply.length===16000}
}
