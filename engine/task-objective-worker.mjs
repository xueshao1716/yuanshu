import { parentPort, workerData } from 'node:worker_threads';
import { createTaskEvidence } from './task-evidence.mjs';
import { taskEvidenceSnapshot } from './task-evidence-snapshot.mjs';
import { checkDelivery } from './task-objective-checks.mjs';

const { wsRoot, rootDir, previous } = workerData;
const { items } = createTaskEvidence({ wsRoot, rootDir }).list();
const records = new Map();
const deadline = performance.now() + 20000;
let skipped = 0;
for (const item of items) {
  if (item.status !== 'completed' || item.lane !== 'task') continue;
  const id = item.runId;
  const prior = previous.get(id);
  // A missing or temporarily unreadable file must not reset its baseline.
  if (prior) records.set(id, { digest: prior.digest, failures: prior.failures ??
    prior.checks?.flatMap((c, i) => c.status === 'FAIL' ? [i] : []) });
  try {
    const collect = { bytes: new Map() };
    const row = taskEvidenceSnapshot({ wsRoot, rootDir, id, collect });
    if (!row.reviewable || !row.artifacts.length || ['invalid', 'stale', 'fail', 'revoke'].includes(item.acceptance)) {
      skipped++;
      continue;
    }
    // A changed file cannot inherit the original delivery's observation.
    if (prior && prior.digest !== row.digest && item.acceptance === 'pending') {
      skipped++;
      continue;
    }
    const checks = [];
    for (const artifact of row.artifacts) {
      const old = prior?.digest === row.digest && prior.checks?.[checks.length];
      if (old && old.status !== 'UNVERIFIED') checks.push(old);
      else if (performance.now() < deadline) {
        checks.push(checkDelivery(wsRoot, artifact, collect.bytes.get(artifact.path), collect.events));
      } else checks.push({ status: 'UNVERIFIED', scope: 'budget', message: '等待下次后台检查' });
      const i = checks.length - 1;
      if (checks[i].status === 'UNVERIFIED' && prior?.digest === row.digest && prior.failures?.includes(i)) {
        checks[i] = { version: 2, status: 'FAIL', scope: 'previous', message: '上次检查未通过，本次未能重新验证' };
      }
    }
    records.set(id, { digest: row.digest, checks, pending: item.acceptance === 'pending',
      skills: row.skills, input: row.input.slice(0, 2000), at: row.at });
  } catch { skipped++; }
}
parentPort.postMessage({ records, skipped });
