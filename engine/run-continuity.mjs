import { packages } from './client-contract.mjs'
import { validState } from './client-evidence.mjs'

const names = new Map([['四大客户端打包','四端打包'], ['四端打包','四端打包'],
  ['打包四大客户端','四端打包'], ['手机打包','安卓打包'], ['文件任务','文件任务'], ['后台任务','后台任务'],
  ...Object.values(packages).map(p => [p.label.replaceAll(' ','')+'打包', p.label+'打包'])])

export function parseControl(message) {
  const s = String(message || '').trim().replace(/[ \t]/g, '').replace(/[。！!]$/, '')
  if (s === '继续') return { action:'resume', local:true }
  const list = /^(?:查看|查询|我的)?(?:待办任务|待办|未完成任务)(?:第([1-9]\d{0,4})页)?[?？]?$/.exec(s)
  if (list) return { action:'query', page:Number(list[1] || 1) }
  const id = /^(继续|查看|查询)(?:任务)?#([a-zA-Z0-9_-]{1,64})$/.exec(s)
  if (id) return { action:id[1] === '继续' ? 'resume' : 'query', id:id[2] }
  const resume = /^继续(昨天的|上次的)?(.+)$/.exec(s)
  const query = /^(?:查看|查询)?(昨天的?|上次的?)?(.+?)(?:到哪了|到哪里了|的?进度|怎么样了)[?？]?$/.exec(s)
  const match = resume || query
  if (!match) return null
  const name = names.get(match[2])
  if (!name) return null
  return { action:resume ? 'resume' : 'query', name, yesterday:!!match[1]?.startsWith('昨天') }
}

function title(run) {
  const ids = run.clientContract?.clients
  if (ids?.length === 4) return '四端打包'
  if (ids?.length === 1 && Object.hasOwn(packages, ids[0])) return packages[ids[0]].label + '打包'
  return run.checkpoint?.taskStages?.v === 1 ? '文件任务' : '后台任务'
}

export function belongs(run, actor, scope) {
  return !!actor && !!scope && run.continuityActor === actor && run.backgroundRecovery?.scope === scope &&
    run.kind !== 'internal' && !run.request?.workflow && !run.request?.origin && !run.checkpoint?.team && !run.voiceTaskAdmission
}

function yesterdayKey(now, timeZone) {
  if (!timeZone) return null
  try {
    const fmt = new Intl.DateTimeFormat('sv-SE', { timeZone, year:'numeric', month:'2-digit', day:'2-digit' })
    const d = new Date(fmt.format(now) + 'T00:00:00Z')
    d.setUTCDate(d.getUTCDate() - 1)
    const key = d.toISOString().slice(0, 10)
    return date => Number.isFinite(Date.parse(date)) && fmt.format(Date.parse(date)) === key
  } catch { return null }
}

export function selectRuns(records, command, { actor, scope, sessionId, timeZone, now = Date.now() }) {
  const date = command.yesterday && yesterdayKey(now, timeZone)
  const matches = records.filter(r => {
    if (!belongs(r, actor, scope) || !/^[a-zA-Z0-9_-]{1,64}$/.test(r.id)) return false
    if (command.local && r.sessionId !== sessionId) return false
    if (command.id) return r.id === command.id
    if (command.name) return title(r) === command.name && (!date || date(r.createdAt))
    return ['queued','running','stopping','interrupted'].includes(r.status) || (r.status === 'failed' && r.resumeAvailable)
  }).sort((a,b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || a.id.localeCompare(b.id))
  const number = command.page || 1
  return { total:matches.length, page:matches.slice((number-1)*20, number*20), uncertainDate:!!command.yesterday && !date }
}

const stamp = value => Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : ''
export function describeRun(run) {
  const stage = run.checkpoint?.taskStages
  const contract = run.clientContract
  const done = [], missing = []
  if (contract && validState(contract, run.id, stage)) {
    for (const id of contract.clients) {
      const item = stage.items[id]
      if (item.inspect && !item.blocked && run.pauseReason !== 'task_stage_changed') done.push(packages[id].label)
      else missing.push(packages[id].label + (item.build ? '待复核' : '待构建'))
      if (id === 'android' && contract.device && !item.device) missing.push('待安卓真机记录（升级、冷启动、控制、更新）')
    }
  }
  const state = { queued:'排队中', running:'执行中', stopping:'正在停止', completed:'已完成', stopped:'已停止' }[run.status] ||
    (run.approvalRequired ? '待授权' : run.checkpoint?.uncertainSteps?.length || !run.resumeAvailable ? '需人工核对' :
      missing.some(m => m.includes('真机')) ? '等待证据' : '可手动续办')
  const steps = run.checkpoint?.completedSteps?.length
  const record = done.length ? '包检通过：'+done.join('、') : steps ? '已记录 '+steps+' 项工具结果' : '未核验'
  return [title(run)+' #'+run.id, state, '上次记录：'+record, ...missing,
    '最后核验：'+(stamp(run.lastVerifiedAt) || '未记录')].join(' · ')
}
