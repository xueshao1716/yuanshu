import test from 'node:test'
import assert from 'node:assert/strict'
import { choosePresence, freshDecision, homePeriod } from '../src/lib/home-presence.mjs'

const now = 200000
const scope = 3
const stamp = { scope, observedAt: now - 1000 }
const snapshot = { ...stamp, goals: [{ id:'g&1', title:'private', status:'active',
  insights:[{ id:'i?1', status:'pending', problem:'private' }, { id:'i2', status:'pending' }] }] }
const decision = freshDecision(snapshot, scope, now)
const busy = { ...stamp, busy:[{ id:'hidden' }, { id:'s1' }, { id:'s1' }] }
const base = { scope, now, busy, sessions:[{ id:'s1', title:'private' }] }
const idle = { kind:'idle' }

test('only one action, pending wins; no titles or problem text', () => {
  assert.deepEqual(choosePresence({...base, decision}), { kind:'decision', count:2, goal:'g&1', insight:'i?1' })
  assert.deepEqual(choosePresence(base), { kind:'working', session:'s1' })
})
test('no snapshot, unknown or invisible session, offline: no claim', () => {
  for (const override of [{ busy:null }, { sessions:[] }, { offline:true, decision }, {busy:{...stamp, busy:null}}])
    assert.deepEqual(choosePresence({...base,...override}), idle)
})
test('previous login, negative age, expired records are ignored', () => {
  for (const override of [{scope:4}, {now:now-10000}, {now:now+95000}]) {
    const args = {...base,...override}
    assert.equal(freshDecision(snapshot,args.scope,args.now), null)
    assert.deepEqual(choosePresence(args), idle)
  }
  assert.deepEqual(choosePresence({...base,now:now+21000}), idle)
  assert.equal(freshDecision({...snapshot,goals:[{...snapshot.goals[0],status:'done'}]},scope,now), null)
})
test('no completion inferred from missing links, file metadata, read results or idle', () => {
  for (const delivery of [{status:'success'}, {path:'private',mtime:now}, {read:true}, {url:'https://example.org'}])
    assert.deepEqual(choosePresence({...base,busy:null,delivery}), idle)
})
test('unreachable decisions never displace a valid action', () => {
  const [valid] = snapshot.goals
  const invalid = [{...valid,id:''}, {...valid,insights:[{status:'pending',id:'  '}]}, {...valid,id:null}]
  const pick = goals => choosePresence({...base,decision:freshDecision({...stamp,goals},scope,now)})
  assert.deepEqual(pick(invalid), {kind:'working',session:'s1'})
  assert.deepEqual(pick([...invalid,valid]), decision)
})
test('device clock selects the four periods', () => {
  assert.deepEqual([4,5,11,12,16,17,18,19,23].map(homePeriod),
    ['night','morning','morning','day','day','dusk','dusk','night','night'])
})
