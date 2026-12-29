import { CHANNELS } from './delivery-receipt.mjs'

const review = { result: '晚报投递待核查，未自动补发。' }

// 返回 null 才允许进入原任务执行器。没有可靠的运行记录不等于确认漏跑。
export function eveningRecovery({ tasks, task, day, localYmd, running, resultCap, claim }) {
  if (task.type !== 'daily' || task.label !== '晚报补发兜底') return null
  const reports = tasks.filter(item => item.type === 'daily' && item.label === '晚报'
    && (item.workspace ?? '') === (task.workspace ?? '') && (item.cwd ?? '') === (task.cwd ?? ''))
  if (reports.length !== 1) return review
  const [report] = reports
  const rows = report.history.filter(r => r.trigger === 'schedule' && localYmd(new Date(r.startedAt)) === day)
  if (rows.some(r => r.status === 'ok' && (r.delivery?.status === 'sent'
      || CHANNELS.some(k => r.delivery?.[k] === 'sent') || r.redelivery?.delivery?.status === 'sent'))) {
    return { result:'当天晚报已送达，跳过自动补发。' }
  }
  if (!task.notify || task.state !== 'active' || report.notify !== true || report.state !== 'active'
      || running.has(report.id) || rows.length !== 1) return review
  const [row] = rows
  const run = report.scheduledRun
  if (!row.queueId || run?.slotDay !== day || run.queueId !== row.queueId || run.status !== row.status) return review
  if (row.redelivery && row.redelivery !== claim) return { result:'当天晚报已尝试补投，待核查，不再重发。' }
  if (['error','missed'].includes(row.status)) return null
  if (row.status !== 'ok' || typeof row.result !== 'string' || !row.result.trim()
      || row.resultTruncated || (row.result.length >= resultCap && row.resultTruncated !== false)) return review

  // 旧记录可能没保存 QQ，不能把汇总 failed 推断为所有外发都失败。
  const receipt = row.delivery
  if (receipt?.status !== 'failed' || !CHANNELS.every(k => ['failed','skipped'].includes(receipt[k]))) return review
  const allowedChannels = CHANNELS.filter(k => receipt[k] === 'failed')
  if (!allowedChannels.length) return review
  return {
    result:'晚报已登记一次原文补投，结果以渠道回执为准。',
    row, taskId:report.id,
    notice: {
      title: String(report.title || report.label).slice(0,40),
      body:row.result, allowedChannels,
    },
  }
}
