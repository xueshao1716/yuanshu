import { Worker } from 'node:worker_threads';
import { reviewStoragePath, reviewAtomicWrite } from './review-file-safety.mjs';
import { readReviewBounded } from './review-read.mjs';
import { evidenceHash } from './task-evidence-artifacts.mjs';

function scan(workerData) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./task-objective-worker.mjs', import.meta.url), {
      workerData, execArgv: [], resourceLimits: { maxOldGenerationSizeMb: 384 },
    });
    const timer = setTimeout(() => {
      reject(new Error('技术验收超时'));
      void worker.terminate();
    }, 40000);
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', () => {
      clearTimeout(timer);
      reject(new Error('技术验收未返回结果'));
    });
  });
}

// Derived observations are replaceable. They never enter the human ledger,
// verified skill episodes or policy promotion/retry evidence.
export function createObjectiveScan({ wsRoot, rootDir }) {
  let records, latest = null;
  // Keep only fingerprints and negative flags, never user content or a persisted
  // positive verdict. Recheck successes after every restart.
  const index = () => reviewStoragePath(rootDir, 'objective-v1-' + evidenceHash(wsRoot) + '.json');
  function load() {
    if (records) return;
    try {
      const entries = JSON.parse(readReviewBounded(index(), 256 * 1024));
      if (!Array.isArray(entries) || entries.length > 400) throw new Error('技术检查索引损坏');
      records = new Map(entries.map(([id, digest, failures]) => {
        if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id) || !/^[a-f0-9]{64}$/.test(digest) || !Array.isArray(failures))
          throw new Error('技术检查记录损坏');
        return [id, { digest, failures }];
      }));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      records = new Map();
    }
  }
  const changed = new Set();
  function apply(row) {
    try { load(); } catch { return; }
    const record = records.get(row.runId);
    if (record?.digest !== row.digest || !row.reviewable) return;
    row.artifacts.forEach((artifact, i) => {
      if (record.checks?.[i]) artifact.objective = { ...record.checks[i] };
      else if (record.failures?.includes(i)) artifact.objective = {
        version: 2, status: 'FAIL', scope: 'previous', message: '上次技术检查未通过，等待复核',
      };
    });
  }
  async function update(rank, policy) {
    load();
    changed.clear();
    const { records: next, skipped } = await scan({ wsRoot, rootDir, previous: records });
    const summary = { passed: 0, failed: 0, unverified: 0, skipped, observed: 0, top3Overlap: rank ? 0 : null,
      checkedAt: new Date().toISOString() };
    const entries = [];
    for (const [runId, row] of next) {
      const failures = row.checks?.flatMap((c, i) => c.status === 'FAIL' ? [i] : []) ?? row.failures ?? [];
      entries.push([runId, row.digest, failures]);
      if (!row.checks) continue;
      if (row.checks.some(c => c.status === 'FAIL')) { summary.failed++; continue; }
      if (!row.checks.every(c => c.status === 'PASS')) { summary.unverified++; continue; }
      summary.passed++;
      if (!row.pending || changed.has(runId) || !row.skills.length) continue;
      summary.observed++;
      if (summary.top3Overlap !== null) {
        try {
          const ranked = rank({ runId, input: row.input, at: row.at }, policy);
          if (ranked.slice(0, 3).some(skill => row.skills.includes(skill))) summary.top3Overlap++;
        } catch { summary.top3Overlap = null; }
      }
    }
    reviewAtomicWrite(index(), JSON.stringify(entries));
    records = next;
    latest = summary;
    return summary;
  }
  async function refresh(rank, policy) {
    try { return await update(rank, policy); }
    catch (error) {
      console.warn('[dream] 技术检查未完成:', error.code || error.name);
      latest = { unavailable: true };
      return latest;
    }
  }
  return { apply, refresh, status: () => latest, reviewed: id => { changed.add(id); latest = null; } };
}
