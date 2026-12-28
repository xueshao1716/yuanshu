import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRunStore } from '../../engine/run-store.mjs'
import { createLearningIntake } from '../../engine/learning-intake.mjs'
import { knowledgeStorage } from '../../engine/knowledge/storage.mjs'
import { digest } from '../../engine/knowledge/state.mjs'

function fixture(t) {
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-retire-'))
  t.after(() => fs.rmSync(wsRoot, {recursive:true,force:true}))
  const io = knowledgeStorage(wsRoot), store = createRunStore({rootDir:wsRoot})
  io.write('migration.json', {v:1,done:true})
  const service = createLearningIntake({wsRoot,store,limit:1})
  function complete(clientRequestId) {
    const r = store.create({clientRequestId,sessionId:'s',message:'test',backgroundRecovery:{scope:wsRoot}})
    const run = store.update(r.id,{status:'completed',completedAt:new Date().toISOString()})
    service.enqueue(run)
    return run.id
  }
  function commit(runId) {
    const workspace = io.workspace, sessionId = 's', sourceVersion = digest(runId), sourceId = 'run:'+runId
    const jobId = digest([workspace,sourceId,sourceVersion,'completed',sessionId])
    const entryId = digest([workspace,jobId,sourceVersion])
    const entry = {id:entryId,jobId,workspace,sessionId,sourceVersion,text:'fact'}
    const data = io.readState()
    data.jobs[jobId] = {id:jobId,workspace,runId,sessionId,sourceId,sourceVersion,event:'completed',
      sources:[{kind:'run',runId,sessionId}],state:'committed',revision:2,generation:1,entryId}
    io.write('state.json',data)
    io.write('entries/'+entryId+'.json',entry)
    io.write('journal/'+jobId+'.json',{entry,jobId,sourceVersion,hash:digest(entry)})
    store.update(runId,{knowledgeIntake:{jobId,sourceVersion}})
    return entry
  }
  return {io,store,complete,commit,service,wsRoot}
}

test('only durable knowledge commits release capacity, including already committed backlog',async t=>{
  const {store,complete,commit,service,wsRoot} = fixture(t)
  const one=complete('1'), two=complete('2'), three=complete('3')
  const original=service.status().entries[0], entry=commit(one)
  commit(two)
  await Promise.all([service.reconcile(),service.reconcile()])
  assert.deepEqual(service.status().entries.map(e=>e.runId),[three])
  assert.equal(service.status().retired,1)
  assert.equal(service.status().backlog,0)
  for(const id of [one,two]) assert.equal(store.get(id).learningIntake.state,'retired')
  const archive=path.join(wsRoot,'记忆/运行时/提炼归档',entry.jobId+'.json')
  const saved=JSON.parse(fs.readFileSync(archive,'utf8'))
  assert.deepEqual(saved.candidate,original)
  assert.equal(saved.hash,digest(entry))
  store.update(one,{learningIntake:{state:'queued'}})
  await service.reconcile()
  assert.equal(store.get(one).learningIntake.state,'retired')
  assert.equal(service.status().retired,1)
  assert.deepEqual(JSON.parse(fs.readFileSync(archive,'utf8')),saved)
})

test('missing records, mismatched receipts and damaged archives never evict candidates or churn blocked runs',async t=>{
  const {store,complete,commit,service,io,wsRoot}=fixture(t)
  const one=complete('1'),two=complete('2'),entry=commit(one)
  let writes=0
  const update=store.update
  store.update=(id,patch)=>{ if(id===two) writes++; return update(id,patch) }
  const keep=async()=>{
    await service.reconcile()
    assert.equal(service.status().entries[0].runId,one)
    assert.equal(service.status().backpressure,true)
    assert.equal(writes,0)
  }
  io.write('entries/'+entry.id+'.json',{...entry,text:'changed'})
  await keep()
  io.write('entries/'+entry.id+'.json',entry)
  update(one,{knowledgeIntake:{jobId:entry.jobId,sourceVersion:digest('other')}})
  await keep()
  update(one,{knowledgeIntake:{jobId:entry.jobId,sourceVersion:entry.sourceVersion},sessionId:'wrong'})
  await keep()
  update(one,{sessionId:'s'})
  const dir=path.join(wsRoot,'记忆/运行时/提炼归档')
  fs.mkdirSync(dir,{recursive:true})
  fs.writeFileSync(path.join(dir,entry.jobId+'.json'),'{broken')
  await keep()
  fs.unlinkSync(path.join(wsRoot,'runs',one+'.json'))
  await keep()
})
