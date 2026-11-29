// 帮你跟进：用户自己说过要办的事 + 消耗品余量（2026-11-29）
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  parseDue, extractTodos, extractSupply, estimateDays, addTodo, recordSupply, absorbTurn, resolveFollowup, unmute,
  dueFollowups, markAsked, quietStale, pushCandidate, publicFollowups, followupPromptText, followupExecutors,
  readFollowups, writeFollowups, MAX_ASKS,
} from '../../engine/followups.mjs'

const NOW = new Date('2026-11-25T15:00:00') // 周三
const empty = () => ({ items: [], supplies: {}, muted: [] })

test('parseDue：常见时间词', () => {
  const d = (s) => parseDue(s, NOW)
  assert.equal(d('明天交房租').getDate(), 26)
  assert.equal(d('后天').getDate(), 27)
  assert.equal(d('今晚').getHours(), 21)
  assert.equal(d('周五体检').getDate(), 27)
  assert.equal(d('周一开会').getDate(), 30)      // 本周一已过 → 下周一
  assert.equal(d('下周三').getDate(), 2)          // 12/2
  assert.equal(d('3天后').getDate(), 28)
  assert.equal(d('月底').getDate(), 30)
  assert.equal(d('回头再说'), null)
})

test('extractTodos：抽时间词+要/得 和 提醒我；排除疑问、假设、使唤助手、长文', () => {
  const a = extractTodos('我明天要交房租，烦死了', NOW)
  assert.equal(a.length, 1)
  assert.equal(a[0].text, '明天交房租')
  assert.equal(new Date(a[0].due).getDate(), 26)
  assert.equal(extractTodos('提醒我周五去体检', NOW)[0].text, '周五去体检')
  assert.equal(extractTodos('下周三我得去银行改密码', NOW)[0].text, '下周三去银行改密码')
  assert.deepEqual(extractTodos('我明天要不要去爬山？', NOW), [])
  assert.deepEqual(extractTodos('如果我明天要加班就算了', NOW), [])
  assert.deepEqual(extractTodos('我明天要你帮我写周报', NOW), [])
  assert.deepEqual(extractTodos('我明天要' + '很'.repeat(400), NOW), [])
  assert.deepEqual(extractTodos('今天天气不错', NOW), [])
})

test('extractSupply：开封 + 可选天数', () => {
  assert.deepEqual(extractSupply('今天开了一袋猫粮，能吃30天'), { name: '猫粮', unit: '袋', days: 30 })
  assert.deepEqual(extractSupply('刚拆了一盒隐形眼镜'), { name: '隐形眼镜', unit: '盒', days: null })
  assert.equal(extractSupply('换了一桶水大概能喝两周').days, 14)
  assert.equal(extractSupply('要不要开了一袋猫粮？'), null)
  assert.equal(extractSupply('今天开会了'), null)
})

test('estimateDays：按开封间隔平均，异常间隔不算', () => {
  assert.equal(estimateDays(['2026-10-01', '2026-10-31']), 30)
  assert.equal(estimateDays(['2026-10-01', '2026-10-31', '2026-11-28']), 29)
  assert.equal(estimateDays(['2026-10-01', '2026-10-01T05:00:00']), null)
  assert.equal(estimateDays(['2026-10-01']), null)
})

test('recordSupply：没天数第一次只记开封，第二次按间隔推算；新开一袋结掉上一袋的提醒', () => {
  let data = empty()
  let r = recordSupply(data, { name: '猫粮', unit: '袋' }, new Date('2026-10-26T09:00:00'))
  assert.equal(r.added, null)
  r = recordSupply(r.data, { name: '猫粮', unit: '袋' }, NOW)
  assert.equal(r.estimate, 30)
  assert.match(r.added.text, /猫粮大概快用完了.*约 30 天一袋/)
  assert.equal(new Date(r.added.due).getDate(), 23) // 11/25 + 28 天 = 12/23
  const first = r.added
  r = recordSupply(r.data, { name: '猫粮', days: 10 }, new Date('2026-12-20T09:00:00'))
  assert.equal(r.data.items.find(i => i.id === first.id).status, 'done')
  assert.match(r.added.text, /你说能用 10 天/)
})

test('addTodo / absorbTurn：去重，别再提清单里的不收', () => {
  let r = absorbTurn(empty(), { message: '我明天要交房租', sessionId: 's1' }, NOW)
  assert.equal(r.added.length, 1)
  r = absorbTurn(r.data, { message: '我明天要交房租' }, NOW)
  assert.equal(r.added.length, 0)
  const id = r.data.items[0].id
  const m = resolveFollowup(r.data, id, { action: 'mute' }, NOW)
  assert.equal(m.data.muted.length, 1)
  assert.equal(addTodo(m.data, { text: '明天交房租' }, NOW).reason, 'muted')
  assert.equal(addTodo(unmute(m.data, m.data.muted[0].key), { text: '明天交房租' }, NOW).added.text, '明天交房租')
  assert.throws(() => resolveFollowup(m.data, id, { action: 'done' }), /处理过/)
  assert.equal(resolveFollowup(m.data, id, { action: 'reopen' }).item.status, 'pending')
})

test('到点问：最多问 2 次、间隔 20 小时，问满后 24 小时没动静就搁置', () => {
  let data = addTodo(empty(), { text: '回头整理照片' }, NOW).data   // 没时间词 → 两天后问
  assert.equal(dueFollowups(data, new Date('2026-11-26T15:00:00')).length, 0)
  let t = new Date('2026-11-27T16:00:00')
  const [it] = dueFollowups(data, t)
  assert.ok(it)
  assert.equal(pushCandidate(it).trigger, 'followup')
  data = markAsked(data, it.id, t)
  assert.equal(dueFollowups(data, new Date(t.getTime() + 3600_000)).length, 0)
  t = new Date(t.getTime() + 21 * 3600_000)
  data = markAsked(data, dueFollowups(data, t)[0].id, t)
  assert.equal(data.items[0].asks, MAX_ASKS)
  assert.equal(dueFollowups(data, new Date(t.getTime() + 30 * 3600_000)).length, 0)
  assert.equal(quietStale(data, new Date(t.getTime() + 3600_000)).quieted, 0)
  const q = quietStale(data, new Date(t.getTime() + 25 * 3600_000))
  assert.equal(q.data.items[0].status, 'quiet')
})

test('snooze 推迟后才再问；publicFollowups 分进行中/已结束', () => {
  let data = addTodo(empty(), { text: '明天交房租', due: new Date('2026-11-26T10:00:00').toISOString() }, NOW).data
  const id = data.items[0].id
  data = resolveFollowup(data, id, { action: 'snooze', days: 2 }, new Date('2026-11-26T11:00:00')).data
  assert.equal(dueFollowups(data, new Date('2026-11-27T12:00:00')).length, 0)
  assert.equal(dueFollowups(data, new Date('2026-11-28T12:00:00')).length, 1)
  const p = publicFollowups(data, new Date('2026-11-28T12:00:00'))
  assert.equal(p.open.length, 1)
  assert.equal(p.open[0].overdue, true)
  assert.equal(p.closed.length, 0)
})

test('落盘 + 提示词只放到点的 + 模型工具 add/done', () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'followups-'))
  try {
    writeFollowups(ws, addTodo(empty(), { text: '明天交房租', due: new Date('2026-11-26T10:00:00').toISOString() }, NOW).data)
    assert.equal(followupPromptText(ws, { now: NOW }), '')
    const txt = followupPromptText(ws, { now: new Date('2026-11-26T11:00:00') })
    assert.match(txt, /帮用户跟进/)
    assert.match(txt, /明天交房租/)
    const ex = followupExecutors(ws, { now: () => NOW }).followup
    assert.match(ex({ action: 'add', text: '给妈妈打电话', when: '周日' }).text, /记下了.*11\/29/)
    assert.match(ex({ action: 'add', text: '给妈妈打电话' }).text, /已经记着/)
    const id = readFollowups(ws).items[0].id
    assert.match(ex({ action: 'done', id }).text, /办完了/)
    assert.equal(ex({ action: 'done' }).isError, true)
    assert.equal(readFollowups(ws).items[0].status, 'done')
  } finally { fs.rmSync(ws, { recursive: true, force: true }) }
})
