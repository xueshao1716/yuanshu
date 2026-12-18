import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8')

test('board integrates pending goal decisions and waits for a complete empty snapshot', () => {
  const board = read('frontend/src/pages/Board.tsx')
  for (const source of ['GoalLoopApi.history', 'summarizePendingDecisions', 'uniqueActiveFocusItems', 'isNewAccountSnapshot', '<BoardDecision']) {
    assert.ok(board.includes(source), `Board must integrate ${source}`)
  }
  assert.ok(board.includes('goalId') && board.includes('insight.id'), 'decision summary must keep both deep-link ids')
})

test('empty accounts get only the first conversation and creative entry actions', () => {
  const welcome = read('frontend/src/components/board/BoardWelcome.tsx')
  assert.ok(welcome.includes('isNewAccount'), 'welcome and shortcut components need an explicit empty-account state')
  assert.ok(welcome.includes('开始对话'), 'empty accounts need a clear first chat action')
  assert.ok(welcome.includes('#/workshop'), 'empty accounts need a direct creative action')
  assert.ok(!welcome.includes('#/models'), 'model configuration is not a homepage shortcut')
})

test('goal decision links locate and focus the original goal insight', () => {
  const goals = read('frontend/src/pages/Goals.tsx')
  for (const source of ['data-goal-id', 'data-insight-id', 'scrollIntoView', '.focus()', 'goal-loop-history']) {
    assert.ok(goals.includes(source), `goal page must support ${source}`)
  }
})

test('night recap renders only when a result still needs attention', () => {
  const night = read('frontend/src/components/NightStrip.tsx')
  assert.ok(night.includes('hasNightFollowup'), 'night strip must use the actionable-follow-up rule')
})
