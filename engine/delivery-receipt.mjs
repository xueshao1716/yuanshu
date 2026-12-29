// 站内记录与外发回执分开。只保存状态，不保留可能含隐私的渠道错误文本。
export const CHANNELS = Object.freeze(['wechat','pushplus','qq'])

export function deliveryReceipt(receipt) {
  const fields = {}
  for (const key of CHANNELS) {
    if (receipt?.[key] != null) fields[key] = String(receipt[key]).split(':')[0]
  }
  const targets = Object.values(fields).filter(s => s !== 'skipped')
  const status = targets.includes('sent') ? 'sent'
    : targets.includes('paused') || receipt?.paused ? 'paused'
    : targets.length ? (targets.every(s => s === 'failed') ? 'failed' : 'unconfirmed')
    : receipt?.id && !receipt.historyFailed && receipt.ok !== false ? 'in-app' : 'unconfirmed'
  return { status, ...fields, eventId: receipt?.id || null }
}
