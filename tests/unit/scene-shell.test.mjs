import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = name => readFileSync(new URL('../../frontend/src/' + name, import.meta.url), 'utf8')
const layout = read('AppLayout.tsx')
const css = read('theme/scene.css')

test('共享页面容器按路由分配材质，不对素材预览本身加滤镜', () => {
  assert.ok(layout.includes('data-workspace={route}'))
  for (const group of ['board', 'soul', 'goals', 'workshop', 'apps', 'models', 'system']) {
    assert.ok(css.includes('[data-workspace="' + group + '"]'), group)
  }
  assert.ok(layout.includes("onOpenTheme={() => nav('themes')}"))
  assert.ok(css.includes('.board-welcome') && css.includes('.board-shortcuts'))
})
test('沉浸欢迎使用真实聊天输入，窄容器保留人物和可滚动入口', () => {
  const chat = read('components/chat/ChatArea.tsx')
  assert.ok(chat.includes('<SceneGreeting />'))
  assert.equal(chat.split('<SendBox ').length - 1, 1)
  assert.ok(css.includes('[data-chat-content]:has(.chat-workstart)'))
  assert.ok(css.includes('container: scene-chat / inline-size'))
  assert.ok(css.includes('@container scene-chat') && css.includes('prefers-reduced-motion'))
})
