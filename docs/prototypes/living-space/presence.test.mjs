import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
const choose = existsSync(new URL('./presence.js', import.meta.url))
  ? createRequire(import.meta.url)('./presence.js') : () => undefined

const job = { current: true, running: true, title: '崆峒山的分镜' }
test('运行中的项目指向进度', () => {
  assert.deepEqual(choose(job), { state:'working', text:'正在整理崆峒山的分镜。', action:'进度' })
})
test('完成且有可查看的新成果，才指向交付', () => {
  const done = { ...job, running:false, completed:true }
  assert.equal(choose(done)?.state, 'idle')
  assert.equal(choose({ ...done, available:true, seen:true })?.state, 'idle')
  assert.equal(choose({ ...job, available:true })?.state, 'working')
  assert.deepEqual(choose({ ...done, available:true, seen:false }), {
    state:'ready', text:'崆峒山的分镜整理好了。', action:'查看分镜'
  })
})
test('待确认排在成果和正在执行之前', () => {
  assert.equal(choose({ ...job, completed:true, available:true, seen:false, pending:2 })?.text, '有 2 件事想和你商量。')
})
test('无数据、已过期和缺少标题不编造近况', () => {
  for (const data of [null, {}, { ...job, current:false, pending:3 }, { ...job, title:' ' }]) {
    assert.deepEqual(choose(data), { state:'idle', text:'', action:'' })
  }
})
