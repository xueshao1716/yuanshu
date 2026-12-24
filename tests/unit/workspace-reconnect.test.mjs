import test from 'node:test'
import assert from 'node:assert/strict'
import * as connection from '../../app/startup/connect.mjs'

test('仅桌面冷启动等待本机；保留已保存的远端及返回操作', () => {
  assert.equal(connection.shouldWaitLocal(true, '', 'navigate'), true)
  assert.equal(connection.shouldWaitLocal(false, '', 'navigate'), false)
  assert.equal(connection.shouldWaitLocal(true, 'https://example.test/', 'navigate'), false)
  assert.equal(connection.shouldWaitLocal(true, '', 'back_forward'), false)
})

test('本机稍晚就绪时进入，超时后停止，改地址后忽略迟到的响应', async () => {
  let count = 0
  const controller = new AbortController()
  const wait = probe => connection.waitLocal(controller.signal, probe, 3, 0)
  assert.equal(await wait(async () => ++count === 2), true)
  assert.equal(count, 2)
  count = 0
  assert.equal(await wait(async () => { count++; return false }), false)
  assert.equal(count, 3)
  assert.equal(await wait(async () => { controller.abort(); return true }), false)
})

test('固定本机健康检查不发送凭据，拒绝无版本响应或重定向', async () => {
  for (const version of [undefined, '3.10.1']) {
    const result = await connection.probeLocal(new AbortController().signal, async (url, opts) => {
      assert.equal(url, 'http://127.0.0.1:8787/api/health')
      assert.equal(opts.credentials, 'omit')
      assert.equal(opts.redirect, 'error')
      return Response.json({ ok: true, version })
    })
    assert.equal(result, Boolean(version))
  }
})

test('首次启动不跳转，确认后重启恢复同一个工作台，不夹带登录信息', () => {
  const storage = {}
  assert.equal(connection.savedWorkspace(storage), '')
  const url = connection.rememberWorkspace(storage, 'https://EXAMPLE.test:443')
  assert.equal(url, 'https://example.test/')
  assert.equal(connection.savedWorkspace(storage), url)
  assert.deepEqual(Object.values(storage), [url])
  assert.throws(() => connection.rememberWorkspace(storage, 'https://example.test/?token=secret'))
  assert.equal(connection.savedWorkspace(storage), url)
  connection.rememberWorkspace(storage, 'http://192.168.0.12:8787')
  assert.equal(connection.savedWorkspace(storage), 'http://192.168.0.12:8787/')
})

test('旧配置必须重新校验，无法持久化也允许本次连接', () => {
  for (const raw of ['https://example.test/#secret', 'http://127.1.2.3', 'https://tauri.localhost', 'https://a:b@example.test']) {
    assert.equal(connection.savedWorkspace({ 'yuanshu.server': raw }), '')
  }
  assert.equal(connection.savedWorkspace(null), '')
  assert.equal(connection.rememberWorkspace(null, 'https://work.test'), 'https://work.test/')
})

test('退回连接页或离线时不反复跳转，也不丢失上次地址', () => {
  const storage = { 'yuanshu.server': 'http://192.168.1.5:8787' }
  for (const [type, online] of [['back_forward', true], ['navigate', false]]) {
    assert.equal(connection.shouldReconnect(connection.savedWorkspace(storage), type, online), false)
  }
  assert.equal(connection.shouldReconnect(connection.savedWorkspace(storage), 'navigate', true), true)
  assert.equal(connection.shouldReconnect('', 'navigate', true), false)
})
