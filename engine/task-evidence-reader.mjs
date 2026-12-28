import fs from 'node:fs';
import { Worker, parentPort, workerData } from 'node:worker_threads';
import { reviewStoragePath } from './review-file-safety.mjs';
import { readEvidenceEvents } from './task-evidence-events.mjs';

if (workerData?.kind === 'task-evidence-reader' && parentPort) {
  const { rootDir, id, sessionId } = workerData;
  try { parentPort.postMessage(readEvidenceEvents(rootDir, id, sessionId)); }
  catch { parentPort.postMessage(null); }
}

// undefined means the normal small-file path; never retry a failed worker
// synchronously on the HTTP thread. Limit concurrent large reads.
let tail = Promise.resolve();
export async function prepareEvents(rootDir, { id, sessionId }) {
  try {
    const file = reviewStoragePath(rootDir, 'events/' + id + '.jsonl');
    if ((await fs.promises.lstat(file)).size <= 8 * 1024 * 1024) return undefined;
  } catch { return null; }
  const read = tail.then(() => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), {
      workerData: { kind: 'task-evidence-reader', rootDir, id, sessionId },
      execArgv: [], resourceLimits: { maxOldGenerationSizeMb: 256 },
    });
    const timer = setTimeout(() => { void worker.terminate(); }, 15000);
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', () => {
      clearTimeout(timer);
      reject(new Error('验收事件读取失败，请稍后重试'));
    });
  }));
  tail = read.then(() => {}, () => {});
  return read;
}
