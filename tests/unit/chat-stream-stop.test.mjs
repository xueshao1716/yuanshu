import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { createChatStreamHub, closeHandlerFor } from '../../engine/chat-stream.mjs'
import { createSseWriter, sseWrite } from '../../engine/sse.mjs'

test('流关闭不得在中断、失败、已完成之后给直播或重连补发成功', () => {
  for (const event of ['interrupted', 'error', 'done', 'turn_end', 'aborted']) {
    const stream = createChatStreamHub().create(event)
    const live = [], replay = []
    const native = { write: chunk => live.push(chunk) }
    stream.attach(native)
    const res = stream.wrapResponse(native)
    createSseWriter(res).push('media', { type: 'image', url: 'test' })
    if (event === 'error') sseWrite(res, event, { message: 'failed' })
    else createSseWriter(res).push(event, { reason: 'tool_loop_stuck' })
    res.end()
    stream.attach({ write: chunk => replay.push(chunk) })
    assert.deepEqual(replay, live)
    assert.deepEqual(live.join('').match(/^event: .+$/gm), ['event: media', 'event: ' + event])
    assert.doesNotMatch(live.join(''), /"ok":true/)
  }
})

test('没有终态的旧执行器仍补一次 done；显式取消不能补成功', () => {
  for (const aborted of [true, false]) {
    const stream = createChatStreamHub().create('fallback')
    const events = []
    stream.subscribe(e => events.push(e.payload))
    stream.feed('event: delta\ndata: {"text":"event: done"}\n\n')
    if (aborted) stream.abort()
    stream.finish()
    stream.finish()
    assert.equal(events.filter(e => e.includes('"ok":true')).length, aborted ? 0 : 1)
  }
})

// 2026-11-18 真机：点停止后模型又自顾自想了 4 分 24 秒才停。
// Run 管理器的停止 = 关它自己造的 req；脱钩模式把这个 close 当成"刷新页面"，只 detach 不 abort。
test('Run 托管的请求被关闭（= 伙伴点停止）：必须立刻中断模型调用', () => {
  const stream = createChatStreamHub().create('s1')
  const nativeRes = { write() {}, writeHead() {} }
  stream.attach(nativeRes)
  closeHandlerFor(stream, nativeRes, { ownedByRun: true })()
  assert.equal(stream.signal.aborted, true)
  assert.equal(stream.signal.reason?.code, 'user_stop')
})

test('浏览器直连断开（刷新/切后台）：只断显示，任务继续', () => {
  const stream = createChatStreamHub().create('s2')
  const nativeRes = { write() {}, writeHead() {} }
  stream.attach(nativeRes)
  closeHandlerFor(stream, nativeRes, { ownedByRun: false })()
  assert.equal(stream.signal.aborted, false)
})

test('server.mjs 按是否 Run 托管挑 close 行为', () => {
  const src = readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8')
  assert.match(src, /closeHandlerFor\(stream, nativeRes, \{ ownedByRun \}\)/)
})
