import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { salutation, shortcuts } from '../src/lib/scene-workspace.mjs'

test('称呼只使用定义值，未定义不猜测，保留完整文字', () => {
  for (const value of [null, undefined, '  ', ['人'], 3]) assert.equal(salutation('早上好', value), '早上好')
  const title = '阿 洛<老师>'.repeat(12)
  assert.equal(salutation('下午好', '  '+title+' '), '下午好，'+title)
})
test('固定入口去重、排除主导航、过滤失效值、最多两个', () => {
  assert.deepEqual(shortcuts(['chat','models','models',1,'missing','soul','system'], ['models','soul','system']), ['models','soul'])
  assert.deepEqual(shortcuts(null, ['models']), [])
})
test('称呼只在首页问候中显示，桌面直接访问创作、资产与任务', () => {
  const src = path => readFileSync(new URL('../src/'+path,import.meta.url),'utf8')
  const home = src('pages/Home.tsx')
  assert.ok(home.includes('useSalutation(hour)') && home.includes('{greeting}</h1>'))
  const chat = src('components/chat/ChatArea.tsx')
  assert.ok(!chat.includes('SceneGreeting') && !chat.includes('useSalutation('))
  assert.ok(src('hooks/useSalutation.ts').includes('definition?.called'))
  assert.ok(src('nav.ts').includes("['home', 'chat', 'board', 'workshop', 'assets', 'tasks']"))
})
