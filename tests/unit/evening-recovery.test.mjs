import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createTimeEngine } from '../../engine/time-engine.mjs'

const original = '晚报正文\n第二段：原样补投。'
const day = '2026-12-24'
const failed = { status:'failed', wechat:'failed', pushplus:'failed', qq:'skipped' }
function setup(t, receipt = { wechat:'sent', pushplus:'failed', qq:'skipped' }) {
  t.mock.timers.enable({ apis:['Date'], now:+new Date(2026,11,24,21,50) })
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'evening-'))
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}))
  const file = path.join(dir, 'tasks.json')
  const calls = [], sent = [], claims = []
  const open = () => createTimeEngine(task => { calls.push(task.label); return '恢复生成' }, {
    file, onTaskFinished(task) {
      if (task.notify) {
        sent.push(task)
        claims.push(JSON.parse(fs.readFileSync(file,'utf8')).tasks[0].history[0]?.redelivery)
        return receipt
      }
    }
  })
  const engine = open()
  function add(label, at='21:50') {
    const task = engine.find(engine.register({ label, at, prompt:label, notify:true }).id)
    task.created = '2020-01-01'
    return task
  }
  const primary = add('晚报','21:30')
  primary.scheduledRun = { slotDay:day, status:'ok', queueId:'primary' }
  const row = { trigger:'schedule', startedAt:Date.now()-1200000, status:'ok', queueId:'primary', result:original, delivery:{...failed} }
  primary.history.push(row)
  const backup = add('晚报补发兜底')
  return {file,engine,primary,row,backup,add,open,calls,sent,claims}
}

for (const outcome of ['sent','failed']) test('全失败只补投原文一次，先记账，重启后不重发：'+outcome, async t => {
  const {engine,primary,row,backup,add,open,calls,sent,claims} = setup(t,{wechat:outcome,pushplus:'failed',qq:'skipped'})
  add('晚报补发兜底')
  await engine.check()
  await engine.check()
  const next = open()
  next.start()
  next.stop()
  await next.check()
  assert.deepEqual(calls,[])
  assert.deepEqual(sent.map(x=>x.redelivery?.body),[original])
  assert.deepEqual(sent[0].redelivery.allowedChannels,['wechat','pushplus'])
  assert.equal(claims[0].taskId,primary.id)
  assert.equal(claims[0].day,day)
  assert.equal(claims[0].queueId,row.queueId)
  assert.equal(claims[0].attemptId,backup.history[0].queueId)
  assert.deepEqual(row.delivery,failed)
  assert.equal(backup.history[0].delivery.status,outcome)
  assert.equal(next.find(primary.id).history[0].redelivery.delivery.status,outcome)
})

test('证据不全、权限变化和成功回执均不外发，不执行旧脚本', async t => {
  const {engine,primary,row,backup,calls,sent} = setup(t)
  const clean = structuredClone({primary,backup})
  for (const change of [
    r=>r.delivery.status='sent', r=>r.delivery.qq='sent', r=>r.delivery.wechat='partial',
    r=>r.delivery.status='unconfirmed', r=>r.delivery.status='in-app', r=>delete r.delivery.qq,
    r=>r.delivery.pushplus='paused', r=>r.result=' ', r=>r.resultTruncated=true,
    r=>r.result='x'.repeat(16000), r=>r.startedAt-=86400000, r=>r.trigger='manual',
    r=>r.queueId='', r=>primary.notify=false, r=>backup.notify=false,
    r=>primary.scheduledRun.status='started', r=>primary.workspace='other',
    r=>primary.history.push({...r}), r=>r.redelivery={attemptId:'claimed'},
  ]) {
    const fresh = structuredClone(clean)
    Object.assign(primary,fresh.primary)
    delete primary.workspace
    Object.assign(backup,fresh.backup)
    delete backup.scheduledRun
    delete backup.lastStart
    change(primary.history[0])
    await engine.check()
    assert.deepEqual(calls,[],String(change))
    assert.deepEqual(sent,[],String(change))
    assert.match(backup.history[0].result,/核查|已送达|已尝试/,String(change))
  }
})

for (const state of ['error','missed']) test('生成失败或明确漏跑保留恢复路径：'+state, async t => {
  const {engine,primary,row,calls,sent} = setup(t)
  row.status = primary.scheduledRun.status = state
  await engine.check()
  assert.deepEqual(calls,['晚报补发兜底'])
  assert.equal(sent[0].result,'恢复生成')
  assert.equal(row.redelivery,undefined)
})

for (const scenario of ['记账失败','迟到成功回执']) test(scenario+'时不发出已准备的补投', async t => {
  const {file,engine,row,calls,sent} = setup(t)
  const rename = fs.renameSync
  let intercepted = false
  t.mock.method(fs, 'renameSync', (from,to) => {
    if (to === file && fs.readFileSync(from,'utf8').includes('"redelivery"')) {
      intercepted = true
      if (scenario==='记账失败') throw Error('模拟磁盘故障')
      row.delivery.wechat = row.delivery.status = 'sent'
    }
    return rename(from,to)
  })
  await engine.check()
  assert.equal(intercepted,true)
  assert.deepEqual(calls,[])
  assert.deepEqual(sent,[])
})

test('正报 QQ 已成功时不因微信失败而补投', async t => {
  const {engine,primary,backup,calls} = setup(t,{wechat:'failed',pushplus:'skipped',qq:'sent'})
  primary.history = []
  delete primary.scheduledRun
  await engine.check()
  assert.deepEqual(calls,['晚报'])
  assert.equal(primary.history[0].delivery.qq,'sent')
  assert.match(backup.history[0].result,/已送达/)
})
