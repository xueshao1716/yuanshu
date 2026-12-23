import test from 'node:test'
import assert from 'node:assert/strict'
import * as connection from '../../app/startup/connect.mjs'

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
