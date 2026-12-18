import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8')
test('Windows 快捷球不抢焦点，主窗口关闭时退出', () => {
  const native = read('app/src-tauri/src/bubble.rs')
  for (const item of ['.focusable(false)', '.always_on_top(true)', '.skip_taskbar(true)', 'WindowEvent::Destroyed', 'WindowEvent::Focused', '.unminimize()', '.set_focus()'])
    assert.ok(native.includes(item), item)
  const caps = JSON.parse(read('app/src-tauri/capabilities/bubble.json'))
  assert.deepEqual(caps.windows, ['bubble'])
  assert.ok(!caps.remote)
  assert.ok(!caps.permissions.includes('core:default'))
})
