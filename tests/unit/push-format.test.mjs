import test from 'node:test'
import assert from 'node:assert/strict'
import { formatWechatPush } from '../../engine/wechat/push-format.mjs'
import { splitForWechat } from '../../engine/wechat/ilink.mjs'

test('定时汇报混有列表时，不丢开头和结论',()=>{
  const card=formatWechatPush({kind:'task',title:'晚报 · 已完成',body:'正文（可发版）：\n今天核查完毕。\n\n- 复核三项。\n\n明早确认。'})
  assert.match(card,/今天核查完毕。\n\n• 复核三项。\n\n明早确认。/)
  assert.doesNotMatch(card,/可发版/)
})

test('微信早晚报完整保留长正文，不按要点数或总长度截断', () => {
  const body = `🗓 晚报 · 已完成\n━━━━━━━━\n${Array.from({ length: 20 }, (_, i) => `第${i + 1}段：今天核实完成了具体工作，并说明了结果与后续安排。`).join('\n\n')}`
  const card = formatWechatPush({ title: '晚报', body, kind: 'night', now: new Date(2026, 11, 28, 21, 30) })
  assert.ok(card.includes('第20段：今天核实完成了具体工作，并说明了结果与后续安排。'))
  assert.ok(card.length > 420)
})

test('微信长正文可按自然边界分多条发送，不超过单条上限', () => {
  const body = Array.from({ length: 30 }, (_, i) => `第${i + 1}段：这是完整的一段具体进展说明。`).join('\n\n')
  const chunks = splitForWechat(body, 500)
  assert.ok(chunks.length > 1)
  assert.ok(chunks.every((part) => part.length <= 500))
  assert.equal(chunks.join('\n\n'), body)
})
