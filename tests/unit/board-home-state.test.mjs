import test from 'node:test'
import assert from 'node:assert/strict'
import {
  chooseResumeSession,
  hasNightFollowup,
  isNewAccountSnapshot,
  summarizePendingDecisions,
  uniqueActiveFocusItems,
} from '../../frontend/src/lib/board-home-state.mjs'

test('resume follows the latest activity rather than creation or sidebar selection', () => {
  const sessions = [
    { id: 'new', createdAt: '2026-09-22', updatedAt: '2026-09-22' },
    { id: 'resumed', createdAt: '2026-08-01', updatedAt: '2026-09-23' },
  ]
  assert.equal(chooseResumeSession(sessions).id, 'resumed')
  assert.equal(sessions[0].id, 'new')
})

test('resume tolerates missing and invalid dates without losing valid sessions', () => {
  assert.equal(chooseResumeSession([]), null)
  assert.equal(chooseResumeSession([{ id: 'bad', updatedAt: 'invalid' }, { id: 'ok', createdAt: '2026-09-01' }]).id, 'ok')
  assert.equal(chooseResumeSession([{ id: 'fallback', updatedAt: 'bad', createdAt: '2026-09-23' }, { id: 'older', createdAt: '2026-09-01' }]).id, 'fallback')
})

test('homepage decision summary keeps only open goals and chooses the newest pending insight', () => {
  const summary = summarizePendingDecisions([
    { id: 'g1', title: '旧目标', status: 'active', insights: [
      { id: 'i1', status: 'pending', at: '2026-12-01T10:00:00Z', problem: '旧问题' },
      { id: 'i2', status: 'chosen', at: '2026-12-12T10:00:00Z', problem: '已处理' },
    ] },
    { id: 'g2', title: '新目标', status: 'paused', insights: [
      { id: 'i3', status: 'pending', at: '2026-12-15T10:00:00Z', problem: '新问题' },
      { id: 'i4', status: 'pending', at: '2026-12-10T10:00:00Z', problem: '另一个待定' },
    ] },
    { id: 'g3', title: '已完成', status: 'done', insights: [
      { id: 'i5', status: 'pending', at: '2026-12-18T10:00:00Z', problem: '不应上首页' },
    ] },
  ])

  assert.equal(summary.count, 3)
  assert.equal(summary.first.goalTitle, '新目标')
  assert.equal(summary.first.insight.problem, '新问题')
})

test('homepage active work deduplicates identical execution ids across sources', () => {
  const work = uniqueActiveFocusItems({
    runs: [{ id: 'same' }, { id: 'run-2' }, { id: 'run-2' }],
    tasks: [{ id: 'same' }, { id: 'task-1' }],
    agents: [{ id: 'same' }, { id: 'agent-1' }, { id: 'agent-1' }],
  })

  assert.deepEqual(work.runs.map(item => item.id), ['same', 'run-2'])
  assert.deepEqual(work.tasks.map(item => item.id), ['task-1'])
  assert.deepEqual(work.agents.map(item => item.id), ['agent-1'])
  assert.equal(work.count, 4)
})

test('homepage active work deduplicates a shared execution id across differently named fields', () => {
  const work = uniqueActiveFocusItems({
    runs: [{ id: 'run-row', executionId: 'exec-7' }],
    tasks: [{ id: 'task-row', runId: 'exec-7' }],
    agents: [{ id: 'exec-7' }],
  })
  assert.deepEqual(work.runs.map(item => item.id), ['run-row'])
  assert.deepEqual(work.tasks, [])
  assert.deepEqual(work.agents, [])
  assert.equal(work.count, 1)
})

test('new account shortcuts require a fully loaded empty workspace', () => {
  const empty = { sessions: [], deliveries: [], tasks: [], runs: [], agents: [], goals: [] }
  assert.equal(isNewAccountSnapshot(empty), true)
  assert.equal(isNewAccountSnapshot({ ...empty, tasks: undefined }), false)
  assert.equal(isNewAccountSnapshot({ ...empty, goals: [{ id: 'goal-1' }] }), false)
})

test('night strip is reserved for actionable results, not a completed empty recap', () => {
  assert.equal(hasNightFollowup({
    task: { status: 'done' },
    entry: { execSummary: '全部完成', execRows: [{ status: 'done', closed: true }] },
    commitments: { pending: 0, ask: 0 },
    proposals: { lesson: 0 },
  }), false)
  assert.equal(hasNightFollowup({
    entry: { execSummary: '', execRows: [{ status: 'failed', closed: false }] },
    commitments: { pending: 0, ask: 0 },
    proposals: { lesson: 0 },
  }), true)
  assert.equal(hasNightFollowup({
    entry: null,
    commitments: { pending: 0, ask: 0 },
    proposals: { lesson: 0 },
    dream: { skillEligible: 1 },
  }), true)
})
