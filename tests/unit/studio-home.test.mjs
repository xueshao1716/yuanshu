import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = file => readFileSync(new URL('../../frontend/src/' + file, import.meta.url), 'utf8')

test('图谱缺失核心节点时局部重试，刷新后原节点不存在时回到核心', () => {
  const graph = src('soul/SoulGraph.tsx')
  assert.ok(graph.includes('Array.isArray(graph?.nodes)') && graph.includes('Array.isArray(graph.links)'))
  assert.ok(graph.includes("node.id === 'core'") && graph.includes('|| byId.core'))
})

test('默认设置数据缺失时只提示重试，不能中断模型列表', () => {
  const card = src('components/models/ModelDefaultsCard.tsx')
  assert.ok(card.includes('Array.isArray(r.fallbacks)'))
  assert.ok(card.includes('默认设置暂时不可用') && card.includes('重试'))
})

test('首页独立于工作台，原有深链和经典主题仍可用', () => {
  const shell = src('AppLayout.tsx')
  for (const item of ["'home'", '<StudioHeader', '<Home', "route === 'chat'", '<DesktopMoreMenu', '<ProfileManager']) assert.ok(shell.includes(item), item)
  assert.ok(src('hooks/useHashRoute.tsx').includes("!h && routes.includes('home')"))
  assert.ok(src('nav.ts').includes("home: '首页'"))
})
test('首页发送只交给新会话消费一次，不绕开原有聊天流程', () => {
  const chat = src('components/chat/ChatArea.tsx')
  assert.ok(chat.includes('launch.sessionId !== currentSessionId'))
  assert.ok(chat.indexOf('launchRef.current = null') < chat.indexOf('send(launch.text, launch.files)'))
  assert.ok(src('pages/Home.tsx').includes('SessionsApi.create()'))
})
test('工作台日程按本地日期过滤，区分运行中和已经执行', async () => {
  const { dayItems } = await import('../../frontend/src/lib/day-items.mjs')
  const items = dayItems([
    {type:'weekly',day:7,at:'10:00',state:'active'},
    {type:'once',date:'2026-12-13',at:'08:10',state:'done',lastRun:'2026-12-13T08:11:00'},
    {type:'weekly',day:1,state:'active'},
    {type:'daily',state:'paused'}, {type:'daily',running:true,state:'active'},
    {type:'once',state:'done',date:'2026-12-12'},
  ],new Date(2026,11,13,12))
  assert.deepEqual(items.map(i=>i.at),['08:10','10:00'])
  assert.deepEqual(items.map(i=>i.ran),[true,false])
})
