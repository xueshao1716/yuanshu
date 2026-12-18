import { createHash } from 'node:crypto'

const limits = {title:120, detail:8000, contact:200, installId:64, ticketId:40}
const diagnosticKeys = ['platform','arch','node','version','commit','eventId','occurredAt','signature','uptimeSec','exitCode']
export function normalizeFeedback(body) {
  if (!['bug','idea'].includes(body?.type) || typeof body.title!=='string' || !body.title.trim()) return
  const data = {type:body.type,env:{}}
  for(const [key,max] of Object.entries(limits)) {
    const value=body[key]??''
    if(typeof value!=='string'||value.length>max) return
    data[key]=value.trim()
  }
  for(const key of diagnosticKeys) {
    const v=body.env?.[key]
    if(typeof v==='string' && v.length<=256 || Number.isFinite(v) || v===null) data.env[key]=v
  }
  return data
}

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0,32)
const clean = value => String(value || '').trim()

// 旧回执可能只有正文中的设备短号。没有设备标识时，不用 IP 猜设备。
export function describeReport(item) {
  const { title, detail='', env } = item
  const raw = title + '\n' + detail
  const device = item.installId || detail.match(/设备\s+([a-f0-9]{8,})/i)?.[1] || ''
  const platform = clean(env?.platform || env?.os || (/file:\/\/\/[A-Z]:|Windows_NT/i.test(raw) ? 'win32' : /file:\/\/\/home\/|Linux/.test(raw) ? 'linux' : ''))
  const version = clean(env?.version || detail.match(/版本:\s*v?(\d+\.\d+\.\d+)/)?.[1])
  const build = clean(env?.commit)
  const automated = item.type !== 'idea' && /^\[自动上报\]/.test(title)
  // 只有服务内部采集可写 local。工作台手动报告即使带诊断也不代表本机异常。
  const category = item.type === 'idea' ? 'idea' : item.source === 'local' ? 'local'
    : automated && item.source === 'public' ? 'external' : 'feedback'
  const fingerprint = automated ? (detail.match(/^· (?:crash|restart|model-fail): (.+)/)?.[1] || title)
    .replace(/(?:uptime=\d+s?|pid=\d+)/g,'').replace(/\s+/g,' ').trim() : [title, detail]
  const frame = automated ? (raw.match(/[\w.-]+\.[cm]?[jt]s:\d+:\d+/)?.[0] || '') : ''
  const kind = title.match(/^\[自动上报\]\s*(restart|model-fail|crash):/)?.[1] || item.kind
  const family = hash([item.source,device,platform,item.type,kind,fingerprint,frame])
  const signature = hash([family,version,build])
  const code = automated ? raw.match(/\[exit\]\s+code=(-?\d+)/)?.[1] : ''
  const advice = code === '0' ? '核对是否为计划更新，正常退出可忽略。'
    : code === '78' ? '先查端口占用和重复启动，再用单实例复测。'
    : automated && title.includes('restart:') ? '核对近期掉线时间，排除计划重启和累计计数。'
    : automated && !build ? '补齐构建号和异常栈，按发生时间核对日志。'
    : automated ? '在对应构建回放异常，修复后重试同一操作。' : '确认复现步骤、预期结果和实际表现。'
  return {signature, family, kind, platform, version, build, deviceKey:device ? hash(device) : '', advice, automated, category}
}

export function analyze(items) {
  const fixed = new Map()
  return items.map(item=>{
    const info=describeReport(item)
    const previous=fixed.get(info.family)
    const occurredAt=Number(item.env?.occurredAt) || item.at
    const recurrenceOf=info.deviceKey && previous && previous.handledAt <= occurredAt ? previous.id : undefined
    if (recurrenceOf) fixed.delete(info.family)
    if(item.status==='done' && item.verification) fixed.set(info.family,item)
    return {...item,...info,recurrenceOf}
  })
}

export function publicFeedbackInput(b, ip) {
  return {type:b?.type,title:b?.title,detail:b?.detail,contact:b?.contact,env:b?.env,
    ticketId:b?.ticketId,installId:b?.installId,source:'public',ip}
}

export function validateResolution(proof) {
  const change=typeof proof?.change==='string' ? proof.change.trim() : ''
  const verify=typeof proof?.verify==='string' ? proof.verify.trim() : ''
  if(!change || !verify || change.length>1000 || verify.length>2000) return {error:'请填写修复内容和实际验证结果'}
  return {verification:{change,verify,at:Date.now()}}
}
