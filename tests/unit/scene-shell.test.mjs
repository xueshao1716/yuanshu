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
const chat = read('components/chat/ChatArea.tsx')
test('空对话只在经典模式挂载欢迎区、快捷网格、晨报和目标', () => {
  assert.ok(layout.includes("const studio = scene.mode === 'scene'"))
  assert.equal(layout.split('\n').filter(line => line.includes('<ChatArea ') && line.includes('studio={studio}')).length, 2)
  const welcome = chat.slice(chat.indexOf('const welcome = studio ? ('), chat.indexOf('const idleWarned'))
  const [scene, classic] = welcome.split(') : (')
  assert.ok(scene.includes('scene-chat-actions') && scene.includes('{compactHeader && searchCommand}'))
  for (const part of ['<h1>', 'workstart-hero', 'workstart-command-grid', 'welcomeActions.map', '<MorningPanel', '<GoalLoopPanel']) {
    assert.ok(!scene.includes(part) && classic.includes(part), part)
  }
  assert.ok(classic.includes('开始新对话') && classic.includes('{searchCommand}'))
  assert.ok(chat.includes('messages.length === 0 && !stream && !draftMsg ? welcome'))
  assert.equal(chat.split('<SendBox ').length - 1, 1)
  assert.ok(chat.includes('onRetry={retryFailed}') && chat.includes('onStop={stop} onSend={send}'))
})
test('空对话仅在顶栏搜索、侧栏新建不可见时提供同功能入口', () => {
  assert.ok(layout.includes('sidebarHidden={sidebarCollapsed || sidebarAutoHidden}'))
  assert.ok(chat.includes('sidebarHidden &&') && chat.includes('新建会话'))
  assert.ok(chat.includes('aria-label="新建对话" onClick={newSession}'))
  assert.ok(layout.includes('aria-label="打开会话列表"') && chat.includes("'打开工作区'"))
  assert.ok(chat.includes("new Event('pi-open-palette')") && layout.includes("addEventListener('pi-open-palette'"))
  const mast = read('theme/studio.css')
  assert.ok(read('components/shell/StudioHeader.tsx').includes('className="ys-search" onClick={search}'))
  assert.ok(mast.includes('.mobile-app-root .ys-mast :is(nav,.ys-search) { display: none }'))
  assert.ok(!mast.split('\n').some(line => line.includes('.ys-search') && !line.includes('.mobile-app-root')),
    '桌面包括 900–960px 的非空对话都要保留顶栏搜索')
  assert.ok(layout.includes('<ChatArea compactHeader studio={studio}'))
  assert.ok(!css.includes('.scene-chat-search'), '手机补位由 compactHeader 决定，不再使用第二个断点')
})
test('窄屏空对话操作可换行，留白仅使用场景色，不叠加人物或动画', () => {
  const background = css.split('[data-chat-content]:has(.scene-chat-actions) {')[1]?.split('}')[0]
  assert.ok(background?.includes('var(--scene-glow)') && !background.includes('scene-art') && !background.includes('animation'))
  assert.ok(css.split('.scene-chat-actions {')[1]?.split('}')[0].includes('flex-wrap: wrap'))
  assert.ok(css.split('.scene-chat-actions button {')[1]?.split('}')[0].includes('min-height: 44px'))
  assert.ok(css.includes('prefers-reduced-motion'))
})
