import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('只把没有具体内容的创作快捷话题识别为裸意图', async () => {
  const { isBareCreativeIntent } = await import('../../engine/creative-intent.mjs')
  assert.equal(isBareCreativeIntent('把我的灵感变成作品'), true)
  assert.equal(isBareCreativeIntent('把我的灵感变成作品！'), true)
  assert.equal(isBareCreativeIntent('把我的灵感变成作品：做一支鹈鹕骑车视频'), false)
  assert.equal(isBareCreativeIntent('请把我的灵感变成作品'), false)
  assert.equal(isBareCreativeIntent(''), false)
})

test('欢迎页的创作草稿原样提交也走澄清，用户补充内容后不拦截', async () => {
  const { isBareCreativeIntent } = await import('../../engine/creative-intent.mjs')
  const welcome = readFileSync(new URL('../../frontend/src/components/chat/ChatWelcome.tsx', import.meta.url), 'utf8')
  const line = welcome.split('\n').find(line => line.includes('把我的灵感变成作品'))
  const draft = line.split("text:'")[1]?.split("'")[0]
  assert.ok(draft)
  assert.equal(isBareCreativeIntent(draft), true)
  assert.equal(isBareCreativeIntent(draft + '我想画一只猫'), false)
})

test('裸意图只生成澄清提示，不替用户挑历史任务或执行工具', async () => {
  const { buildCreativeIntentPrompt } = await import('../../engine/creative-intent.mjs')
  const prompt = buildCreativeIntentPrompt('把我的灵感变成作品')
  assert.match(prompt, /先请用户描述灵感内容/)
  assert.match(prompt, /询问想做成哪一类作品/)
  assert.match(prompt, /禁止查询历史记忆自行挑选任务/)
  assert.match(prompt, /禁止调用工具/)
  assert.match(prompt, /把我的灵感变成作品/)
})

test('聊天后端把裸意图锁到无工具澄清通道', () => {
  const server = readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8')
  const unified = readFileSync(new URL('../../engine/unified-chat.mjs', import.meta.url), 'utf8')
  assert.ok(server.includes('isBareCreativeIntent(message)'))
  assert.match(server, /forceUnified = forceResumeUnified \|\| useStagedUnified \|\| creativeClarification/)
  assert.match(server, /creativeClarification,/)
  assert.match(server, /if \(!creativeClarification && \(chatSelection\.kind === 'image' \|\| chatSelection\.kind === 'video'\)\)/)
  assert.match(unified, /buildCreativeIntentPrompt/)
  assert.match(unified, /const skipTools = creativeClarification \|\|/)
  assert.ok(unified.includes('const canGenerate = !creativeClarification && !isPlanLock'))
  assert.ok(unified.includes('const mediaIntents = canGenerate &&'))
  assert.ok(unified.includes('if (isPlanLock && !creativeClarification)'))
  assert.ok(unified.includes('todos: creativeClarification ? "" : formatTodoPrompt(sessionId)'))
  assert.ok(unified.includes('resumeSnapshot: !creativeClarification && runContext?.resume'))
  assert.match(unified, /const taskStage = creativeClarification \? null :/)
})
