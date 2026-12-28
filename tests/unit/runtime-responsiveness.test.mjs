import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initSessionFiles } from '../../engine/session/files.mjs';
import { handleDailyStats, handleProviderStats } from '../../engine/stats-api.mjs';

async function response(handler) {
  let output;
  await handler({ writeHead(code) { assert.equal(code, 200); }, end(data) { output = JSON.parse(data); } });
  return output;
}

test('daily usage yields to the HTTP loop and shares provider data across file sizes', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-stats-'));
  t.after(() => { initSessionFiles(); fs.rmSync(root, { recursive: true, force: true }); });
  const sessionsDir = path.join(root, 'sessions');
  fs.mkdirSync(sessionsDir);
  initSessionFiles({ sessionsDir });
  const timestamp = new Date().toISOString();
  const event = JSON.stringify({ id: 'entry', timestamp, type: 'message', message: { role: 'assistant',
    provider: 'test', usage: { input: 5, output: 8, cost: { total: 0.01 } } } });
  fs.writeFileSync(path.join(sessionsDir, 'a.jsonl'), event + '\n{broken\n');
  fs.writeFileSync(path.join(sessionsDir, 'b.jsonl'), JSON.stringify({ text: 'x'.repeat(4194304) }) + '\n' + event);
  let yielded = false;
  setImmediate(() => { yielded = true; });
  const daily = await response(handleDailyStats);
  assert.ok(yielded);
  const day = daily.days.find(d => d.day === timestamp.slice(0,10));
  assert.deepEqual([day.messages, day.input, day.output, day.cost, day.sessions], [2,10,16,0.02,1]);
  assert.equal((await response(handleProviderStats)).totalCost, day.cost);
});

test('stall time and active requests belong to the longest observed gap, not flush time', async () => {
  const mod = await import('../../engine/loop-stall.mjs').catch(() => ({}));
  assert.equal(typeof mod.createStallSampler, 'function');
  const sampler = mod.createStallSampler(100);
  const inflight = new Map([['a',{ at: 5000, path: '/api/stats/daily' }]]);
  sampler.sample(7461, 12361, inflight);
  inflight.clear();
  sampler.sample(10000, 14900, inflight);
  const peak = sampler.take();
  assert.equal(peak.stallFrom, new Date(5000).toISOString());
  assert.equal(peak.stallUntil, new Date(12361).toISOString());
  assert.equal(peak.sampleMs, 7361);
  assert.deepEqual(peak.inflightTop, [{ id:'a', path:'/api/stats/daily', ms:7361 }]);
  sampler.sample(10050, 14950, inflight);
  assert.equal(sampler.take(), null);
});

test('long-lived notification and session streams do not hide a pending HTTP read', async () => {
  const { createStallSampler } = await import('../../engine/loop-stall.mjs');
  const sampler = createStallSampler(0);
  sampler.sample(7000, 17000, new Map([
    ['n1', { at: 1, path: '/api/notify/stream' }],
    ['n2', { at: 2, path: '/api/notify/stream' }],
    ['s', { at: 3, path: '/api/sessions/abc/stream' }],
    ['m', { at: 9999, path: '/api/sessions/abc/messages' }],
  ]));
  assert.deepEqual(sampler.take().inflightTop.map(r => r.id), ['m', 'n1', 'n2']);
});
