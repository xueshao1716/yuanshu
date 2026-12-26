import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRunStore } from '../../engine/run-store.mjs';
import { createRunEventLog } from '../../engine/run-event-log.mjs';
import { createRunManager } from '../../engine/run-manager.mjs';
import { createRunEffects } from '../../engine/run-effects.mjs';
import { checkClientRun } from '../../engine/client-delivery.mjs';

for (const checker of ['missing', 'async', 'fallback']) test('客户端未取得检查点不得成功：' + checker, async t => {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'client-run-'));
  t.after(() => fs.rmSync(rootDir, { recursive: true, force: true }));
  const store = createRunStore({ rootDir });
  const effects = createRunEffects({ rootDir });
  let context;
  const done = Promise.withResolvers();
  const manager = createRunManager({ store, effects, instanceId: 'i', eventLog: createRunEventLog({ rootDir }),
    executeChat: async (_req, res, body) => { context = body.__runContext; res.end(); },
    checkRunDelivery: checker === 'async' ? run => checkClientRun(run, effects)
      : checker === 'fallback' ? () => ({ complete: true }) : null,
    onRunFinished: done.resolve });
  const run = manager.create({ message: '重打安卓', sessionId: 's', clientRequestId: 'r' });
  const result = await done.promise;
  assert.equal(result.status, 'interrupted');
  assert.deepEqual(context.clientContract, run.clientContract);
  assert.equal(manager.readAfter(run.id, 0).some(e => e.type === 'completed'), false);
});

import { createClientDelivery } from '../../engine/client-delivery.mjs';
import { fingerprint } from '../../engine/client-evidence.mjs';

for (const mode of ['verified', 'swapped', 'generic']) test('只有独立异步终检通过才发布完成事件：' + mode, async t => {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'client-run-'));
  t.after(() => fs.rmSync(rootDir, { recursive: true, force: true }));
  const store = createRunStore({ rootDir });
  const effects = createRunEffects({ rootDir });
  const done = Promise.withResolvers();
  const host = { root: rootDir, async run(job) {
    if (job.action === 'build') fs.writeFileSync(job.file, 'shell', { flag: 'wx' });
    return { ...job, digest: await fingerprint(job.file), arch: 'x64', checks: { nsis: true, desktop: true } };
  } };
  let checked = false;
  const manager = createRunManager({ store, effects, instanceId: 'i', eventLog: createRunEventLog({ rootDir }),
    executeChat: async (_req, res, body) => {
      const ctx = body.__runContext;
      const stage = createClientDelivery({ contract: ctx.clientContract, runId: ctx.runId, effects, host,
        save: taskStages => ctx.saveCheckpoint({ taskStages }) });
      for (let i = 0; i < 3; i++) await stage.advance({ sandboxMode: 'workspace-write' });
      res.end();
    },
    checkRunDelivery: async run => {
      await new Promise(resolve => setImmediate(resolve));
      checked = true;
      if (mode === 'generic') return { complete: true, reason: 'file_verified' };
      if (mode === 'swapped') fs.writeFileSync(run.checkpoint.taskStages.items['win-shell'].file, 'changed');
      return checkClientRun(run, effects, host);
    },
    onRunFinished: done.resolve });
  const run = manager.create({ message: '重打 Windows 轻量壳', sessionId: 's', clientRequestId: 'r' });
  const result = await done.promise;
  assert.ok(checked, result.error || result.pauseMessage);
  assert.equal(result.status, mode === 'verified' ? 'completed' : 'interrupted', result.pauseMessage);
  const events = manager.readAfter(run.id, 0).filter(e => e.type === 'completed');
  assert.equal(events.length, mode === 'verified' ? 1 : 0);
  if (events.length) assert.match(JSON.stringify(events), /包检查通过.*未发布/);
});
