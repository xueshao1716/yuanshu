import assert from 'node:assert/strict';
import registry from '../../engine/tools/confirm-registry.mjs';
export async function approveStep(job, sid='s1') {
  await new Promise(r=>setImmediate(r));
  const card = registry.list().find(x=>x.sessionId===sid && x.toolName==='computer-use');
  assert.ok(card, 'expected an explicit action card before dispatch');
  assert.equal(registry.settle(sid,card.id,true).ok,true);
  return job;
}
