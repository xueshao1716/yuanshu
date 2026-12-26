import test from 'node:test'
import assert from 'node:assert/strict'
import { clientContract } from '../../engine/client-contract.mjs'
import { existsSync } from 'node:fs'
const lib = new URL('../../engine/run-continuity.mjs', import.meta.url)
const { parseControl, selectRuns, describeRun } = existsSync(lib) ? await import(lib) : {}
const contract = clientContract('打包四大客户端，安卓闪退')
const run = { id: 'abc', sessionId: 'old', status: 'interrupted', resumeAvailable: true,
  request: { message: 'secret' }, continuityActor: 'host', backgroundRecovery: { scope: 'root' },
  clientContract: contract, createdAt: '2026-12-25T09:00:00Z', updatedAt: '2026-12-25T09:30:00Z' }
const ctx = { actor: 'host', scope: 'root', sessionId: 'new', timeZone: 'Asia/Shanghai', now: Date.parse('2026-12-25T17:00:00Z') }

test('仅明确的指令可以续办，查询、引用、否定不执行', () => {
  assert.equal(typeof parseControl, 'function')
  assert.equal(parseControl('继续昨天的四端打包').name, '四端打包')
  for (const s of ['继续吗？','不要继续','“继续昨天的四端打包”','上次四端打包到哪了？','继续四端打包吗','如果继续四端打包','继续写代码']) {
    assert.notEqual(parseControl(s)?.action, 'resume')
  }
  assert.equal(parseControl('上次四端打包到哪了？').action, 'query')
  assert.equal(parseControl('查看待办 第2页').page, 2)
})

test('跨会话仅唯一匹配，跨页同名不默认最近，当前会话不能误接旧任务', () => {
  assert.equal(typeof selectRuns, 'function')
  const rows = Array.from({ length: 26 }, (_, i) => ({ ...run, id: 'r'+i }))
  const find = (text, records = rows, options = ctx) => selectRuns(records, parseControl(text), options)
  assert.equal(find('继续').total, 0)
  assert.equal(find('继续昨天的四端打包').total, 26)
  assert.equal(find('查看待办 第2页').page.length, 6)
  assert.equal(find('继续 #r25').page[0].id, 'r25')
  assert.equal(find('继续昨天的四端打包', rows, { ...ctx, timeZone: null }).uncertainDate, true)
  assert.equal(find('继续昨天的四端打包', [{ ...run, createdAt: '2026-12-25T16:01:00Z' }]).total, 0)
  assert.equal(find('查看待办', [{ ...run, status:'completed' },{ ...run, status:'stopped' }]).total, 0)
  for (const override of [{continuityActor:'device:a'}, {continuityActor:null}, {backgroundRecovery:{}}, {kind:'internal'}, {request:{workflow:'team-general'}}])
    assert.equal(find('继续 #abc', [{ ...run, ...override }]).total, 0)
})

test('安全摘要标示上次记录、欠缺的真机证据，不带消息和文件路径', () => {
  assert.equal(typeof describeRun, 'function')
  const items = Object.fromEntries(contract.clients.map(id => [id, { id, attempts: 1, build:'key', inspect:'key2', file:'secret' }]))
  const result = describeRun({ ...run, checkpoint: { taskStages: { v:2, runId:run.id, contract, items } } })
  assert.match(result, /四端打包/)
  assert.match(result, /待.*真机/)
  assert.match(result, /上次/)
  assert.doesNotMatch(result, /secret|09:30|全部完成/)
})
