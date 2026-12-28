import fs from 'node:fs'
import path from 'node:path'
import { atomicWriteJson } from './atomic-io.mjs'
import { scopeKey } from './run-recovery.mjs'
import { sanitizeText } from './sanitize.mjs'
import { retirementLedger } from './learning-retirement.mjs'

export const intakeText = (value, limit = 200) => sanitizeText(String(value || '')
  .replace(/https?:\/\/[^\s<>]+/g, url => url.split(/[?#]/)[0])).slice(0, limit)
export const inWorkspace = (run, wsRoot) => !!run?.backgroundRecovery?.scope
  && scopeKey(run.backgroundRecovery.scope) === scopeKey(wsRoot)

// Local references only: no model invocation, adoption, or fabricated quality labels.
export function createLearningIntake({ wsRoot, store, limit = 500 }) {
  const file = path.join(wsRoot, '记忆', '运行时', '待提炼任务.json')
  const read = () => {
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (data.v !== 1 || !Array.isArray(data.entries)) throw Error('Invalid intake state')
      return data
    } catch (e) { if (e.code === 'ENOENT') return { v: 1, entries: [], retired: 0 }; throw e }
  }
  const eligible = run => run?.status === 'completed' && inWorkspace(run, wsRoot)
  const pending = run => eligible(run) && !['queued','retired'].includes(run.learningIntake?.state)
  function enqueue(run) {
    if (!pending(run)) return
    const data = read()
    if (!data.entries.some(e => e.runId === run.id && e.sessionId === run.sessionId)) {
      if (data.entries.length >= limit) {
        if (run.learningIntake?.state === 'blocked' && run.learningIntake.reason === 'candidate_capacity') return
        store.update(run.id, { learningIntake: { state: 'blocked', reason: 'candidate_capacity' } })
        return
      }
      data.entries.push({ runId: run.id, sessionId: run.sessionId, state: 'pending',
        at: run.completedAt || run.updatedAt, title: intakeText(run.input?.messagePreview) || '已完成任务',
        source: 'run-ledger' })
      data.entries.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
      data.updatedAt = new Date().toISOString()
      atomicWriteJson(file, data)
    }
    // Mark only after queue persistence; restart reconciliation repairs the gap.
    store.update(run.id, { learningIntake: { state: 'queued', at: new Date().toISOString() } })
  }
  function retire(run, ledger) {
    const data = read()
    const matches = data.entries.filter(e => e.runId === run.id)
    const candidate = matches[0]
    if (matches.length > 1 || (candidate && (candidate.sessionId !== run.sessionId ||
        candidate.source !== 'run-ledger' || candidate.state !== 'pending'))) return false
    const receipt = ledger.archive(run, candidate)
    if (!receipt) return false
    // Archive -> remove -> acknowledge. The same receipt repairs either crash gap.
    if (candidate) {
      data.entries.splice(data.entries.indexOf(candidate), 1)
      data.retired = (data.retired || 0) + 1
      data.updatedAt = new Date().toISOString()
      atomicWriteJson(file, data)
    }
    store.update(run.id, { learningIntake: receipt })
    return true
  }
  async function reconcileOnce() {
    const runs = (store.listAsync ? await store.listAsync() : store.list()).filter(eligible)
    let ledger, errors = 0
    try { ledger = retirementLedger(wsRoot) } catch { errors++ }
    const retired = new Set()
    for (const snapshot of runs) {
      if (snapshot.learningIntake?.state === 'retired' || !ledger?.committed(snapshot)) continue
      await new Promise(r => setImmediate(r))
      try {
        const run = store.get(snapshot.id)
        if (eligible(run) && run.id === snapshot.id && retire(run, ledger)) retired.add(run.id)
      } catch { errors++ } // Fail closed per record; never evict an unproven candidate.
    }
    const backlog = runs.filter(r => pending(r) && !retired.has(r.id))
      .sort((a, b) => new Date(a.completedAt || a.updatedAt) - new Date(b.completedAt || b.updatedAt)).slice(0, 100)
    for (const snapshot of backlog) {
      try { enqueue(store.get(snapshot.id)) }
      catch { store.update(snapshot.id, { learningIntake: { state: 'failed', reason: 'candidate_write_failed' } }) }
      await new Promise(r => setImmediate(r))
    }
    return { archived: retired.size, errors }
  }
  let reconciling
  function reconcile() {
    return reconciling ??= reconcileOnce().finally(() => { reconciling = null })
  }
  return { enqueue, reconcile,
    status() {
      const waiting = store.list().filter(pending)
      const backlog = { backlog: waiting.length, failed: waiting.filter(r => r.learningIntake?.state === 'failed').length }
      try {
        const data = read()
        return { ...backlog, ok: true, count: data.entries.length, limit, backpressure: data.entries.length >= limit && waiting.length > 0, retired: data.retired, updatedAt: data.updatedAt || null,
          entries: data.entries.slice().reverse() }
      } catch { return { ...backlog, ok: false, reason: 'candidate_state_unreadable', count: 0, entries: [] } }
    },
  }
}
