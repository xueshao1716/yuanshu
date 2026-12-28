import { knowledgeStorage } from './knowledge/storage.mjs'
import { digest, validId } from './knowledge/state.mjs'
import { reviewStoragePath, reviewAtomicWrite } from './review-file-safety.mjs'
import { readReviewBounded } from './review-read.mjs'

// A knowledge receipt only releases intake capacity. It is not a skill verdict.
export function retirementLedger(wsRoot) {
  const io = knowledgeStorage(wsRoot)
  const migration = io.read('migration.json')
  if (migration?.v !== 1 || migration.done !== true) return null
  const { jobs, workspace } = io.readState()

  function committed(run) {
    const { jobId, sourceVersion } = run.knowledgeIntake || {}
    if (!validId(jobId) || !validId(sourceVersion) || !run.sessionId) return false
    const job = jobs[jobId]
    const source = job?.sources?.[0]
    return job?.state === 'committed' && job.sourceId === 'run:' + run.id &&
      job.runId === run.id && job.sessionId === run.sessionId && job.event === 'completed' &&
      job.sourceVersion === sourceVersion && source?.kind === 'run' &&
      source.runId === run.id && source.sessionId === run.sessionId &&
      jobId === digest([workspace, job.sourceId, sourceVersion, job.event, run.sessionId]) &&
      job.entryId === digest([workspace, jobId, sourceVersion])
  }

  function archive(run, candidate) {
    if (!committed(run)) return null
    const { jobId, sourceVersion } = run.knowledgeIntake
    const { entryId } = jobs[jobId]
    const entry = io.read('entries/' + entryId + '.json')
    const journal = io.read('journal/' + jobId + '.json')
    if (entry?.id !== entryId || entry.workspace !== workspace || entry.jobId !== jobId ||
        entry.sessionId !== run.sessionId || entry.sourceVersion !== sourceVersion ||
        journal?.jobId !== jobId || journal.sourceVersion !== sourceVersion ||
        journal.hash !== digest(entry) || journal.hash !== digest(journal.entry)) return null

    const file = reviewStoragePath(wsRoot, '记忆/运行时/提炼归档/' + jobId + '.json')
    const proof = { v: 1, workspace, runId: run.id, sessionId: run.sessionId,
      jobId, sourceVersion, entryId, hash: journal.hash }
    let saved
    try { saved = JSON.parse(readReviewBounded(file, 128 * 1024)) }
    catch (e) {
      if (e.code !== 'ENOENT' || (!candidate && run.learningIntake?.state === 'queued')) throw e
      saved = { ...proof, candidate, previous: run.learningIntake, at: new Date().toISOString() }
      reviewAtomicWrite(file, JSON.stringify(saved), { flush: true })
    }
    if (!saved.at || Object.keys(proof).some(k => proof[k] !== saved[k]) ||
        (candidate && digest(saved.candidate) !== digest(candidate))) return null
    return { state: 'retired', jobId, entryId, sourceVersion, at: saved.at }
  }
  return { committed, archive }
}
