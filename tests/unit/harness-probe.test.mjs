import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  MIN_SAMPLES, PROBE_LOG_FILE, abCompare, appendLesson, appendProbeLog, markProbed, probeLogPath,
  renderProbeRow, shouldProbe, splitBeforeAfter, summarizeProbeLog, traceMetrics,
} from '../../engine/harness-probe.mjs';

const DAY = (i) => `2026-10-${String(10 + i).padStart(2, '0')}T00:00:00Z`;
const row = (i, durationMs, status = 'ok') => ({ startedAt: DAY(i), durationMs, status, queueId: `q${i}` });

function ws(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-probe-'));
  if (typeof t?.after === 'function') t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

test('仅晚报兜底按中位数判耗时，保留长尾与失败告警', t => {
  const task = '晚报补发兜底'
  const before = [20,22,29].map((ms,i)=>row(i,ms))
  const after = [29,34,160698].map((ms,i)=>row(i+3,ms))
  const comparison = abCompare(before,after,{task})
  assert.equal(comparison.verdict,'no_worse')
  assert.equal(comparison.b.medianMs,34)
  assert.equal(traceMetrics([...before,row(3,31)]).medianMs,25.5)
  assert.equal(abCompare(before,after).verdict,'worse')
  const log = {...comparison,at:DAY(6),task}
  assert.match(renderProbeRow(log),/中位数.*22→34.*均值.*53587.*p90.*160698/i)
  const root=ws(t)
  appendProbeLog(root,log)
  assert.match(summarizeProbeLog(root),/没有变差/)
  after[2].status='error'
  assert.equal(abCompare(before,after,{task}).verdict,'worse')
  after[2].status='ok'
  after[1].durationMs=11000
  assert.equal(abCompare(before,after,{task}).verdict,'worse')
})

test('traceMetrics：失败率与平均耗时按客观计数算', () => {
  const m = traceMetrics([row(0, 1000), row(1, 3000, 'error'), row(2, 2000)]);
  assert.equal(m.runs, 3);
  assert.equal(m.failures, 1);
  assert.equal(m.failRate, 0.33);
  assert.equal(m.avgMs, 2000);
  assert.equal(traceMetrics([]).runs, 0);
});

test('splitBeforeAfter：history 是新的在前也切对（旧→新）', () => {
  const newestFirst = [row(0, 90000), row(1, 95000), row(2, 88000), row(3, 30000), row(4, 31000), row(5, 29000)].reverse();
  const { before, after } = splitBeforeAfter(newestFirst);
  assert.deepEqual(before.map(r => r.durationMs), [90000, 95000, 88000]);
  assert.deepEqual(after.map(r => r.durationMs), [30000, 31000, 29000]);
});

test('abCompare：变快/变慢/失败变多/样本不足 四种判定', (t) => {
  const before = [row(0, 90000), row(1, 95000), row(2, 88000)];
  assert.equal(abCompare(before, [row(3, 30000), row(4, 31000), row(5, 29000)]).verdict, 'better');
  assert.equal(abCompare(before, [row(3, 200000), row(4, 210000), row(5, 190000)]).verdict, 'worse');
  assert.equal(abCompare(before, [row(3, 90000, 'error'), row(4, 90000), row(5, 90000)]).verdict, 'worse');
  assert.equal(abCompare(before.slice(0, 2), [row(3, 90000)]).verdict, 'insufficient');
  assert.equal(abCompare(before, [row(3, 91000), row(4, 92000), row(5, 90500)]).verdict, 'no_worse');
});

test('试验记录：落盘成 markdown、可读、可汇总', (t) => {
  const root = ws(t);
  const verdict = abCompare([row(0, 90000), row(1, 95000), row(2, 88000)], [row(3, 200000), row(4, 210000), row(5, 190000)]);
  assert.equal(appendProbeLog(root, { at: DAY(5), task: '每日复盘', verdict: verdict.verdict, a: verdict.a, b: verdict.b, reason: verdict.reason }), true);
  const md = fs.readFileSync(probeLogPath(root), 'utf8');
  assert.match(md, /# Harness 试验记录/);
  assert.match(md, /变差/);
  assert.match(renderProbeRow({ at: DAY(1), verdict: 'better', a: { runs: 3 }, b: { runs: 3 } }), /变好了/);
  assert.match(summarizeProbeLog(root), new RegExp(PROBE_LOG_FILE.replace('/', '\\/')));
});

test('节流：同一任务每天只做一次对照', (t) => {
  const root = ws(t);
  const now = new Date('2026-10-20T03:00:00Z');
  assert.equal(shouldProbe(root, 'task-1', { now }), true);
  assert.equal(markProbed(root, 'task-1', { now }), true);
  assert.equal(shouldProbe(root, 'task-1', { now }), false);
  assert.equal(shouldProbe(root, 'task-1', { now: new Date('2026-10-21T03:00:00Z') }), true);
  assert.ok(fs.existsSync(path.join(root, '记忆', '运行时', 'harness-试验.json')));
});

test('结论回写经验：变差写该回退、变好写可保留、中性不推广', (t) => {
  const root = ws(t);
  assert.equal(appendLesson(root, { at: '2026-10-20T03:00:00Z', task: '自我反思', verdict: 'worse', reason: '失败率 0→0.67' }), true);
  assert.equal(appendLesson(root, { at: '2026-10-20T04:00:00Z', task: '每日推进', verdict: 'better', reason: '耗时 -25%' }), true);
  assert.equal(appendLesson(root, { at: '2026-10-20T05:00:00Z', task: '巡检', verdict: 'no_worse' }), true);
  const md = fs.readFileSync(path.join(root, '工程', '经验库', 'harness-lessons.md'), 'utf8');
  assert.match(md, /该回退/);
  assert.match(md, /可保留/);
  assert.match(md, /不推广/);
  assert.match(md, /回退到改动前的版本/);
});
// 2026-11-19：判「变差」要进待办，不能只写日志；同一任务只挂一条，且不被 3 天保鲜期搁置
test('变差 → 修复账：同任务合并计数、不过期、置顶进提示词', async () => {
  const { probeFixPromise } = await import('../../engine/harness-probe.mjs');
  const { loadPromises, expireStalePromises, pendingPromiseText } = await import('../../engine/promises.mjs');
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-fix-'));
  assert.equal(probeFixPromise(ws, { verdict: 'better', task: '自我反思' }).skipped, true);
  const r1 = probeFixPromise(ws, { verdict: 'worse', taskId: 't1', task: '自我反思', reason: '平均耗时 1→3', at: '2026-11-01T00:00:00Z' });
  assert.equal(r1.added, 1);
  const r2 = probeFixPromise(ws, { verdict: 'worse', taskId: 't1', task: '自我反思', reason: '平均耗时 1→4', at: '2026-11-02T00:00:00Z' });
  assert.equal(r2.merged, r1.id);
  let list = loadPromises(ws);
  assert.equal(list.length, 1);
  assert.equal(list[0].hits, 2);
  assert.equal(list[0].kind, 'fix');
  assert.equal(expireStalePromises(ws, { now: new Date('2026-11-19T00:00:00Z') }).expired, 0);
  const text = pendingPromiseText(ws, { now: new Date('2026-11-19T00:00:00Z') });
  assert.match(text, /系统判定·待处理/);
  assert.match(text, /已判 2 次/);
});
