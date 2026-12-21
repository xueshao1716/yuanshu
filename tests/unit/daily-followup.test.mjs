import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  generateDailyFollowup, maybeAutoFollowup, readFollowupStatus, mergeWorkMemory, taskStatsForDay, followupAttention,
  AUTO_START, AUTO_END,
} from '../../engine/daily-followup.mjs';

// 2026-12-21：工作记忆/动手记录不再靠人手动更新——server 每 5 分钟看动作审计变化，自动收成小记录。
const T = (day, h, m = 0, s = 0) => new Date(2026, 11, day, h, m, s).getTime();
const before = (at, hash, args) => ({ at, phase: 'before', tool: 'bash', argsHash: hash, argsPreview: JSON.stringify(args) });
const after = (at, hash, o = {}) => ({ at, phase: 'after', tool: 'bash', argsHash: hash, ok: true, ms: 1200, error: '', resultPreview: '', ...o });
function mkRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'followup-'));
  fs.mkdirSync(path.join(root, '记忆', '运行时'), { recursive: true });
  fs.writeFileSync(path.join(root, '记忆', '工作记忆.md'), '# 工作记忆 · 手工交接（2026-10-25）\n\n原始正文不能丢。\n', 'utf8');
  return root;
}
function writeAudit(root, rows) {
  const file = path.join(root, '记忆', '运行时', '动作审计.jsonl');
  fs.writeFileSync(file, rows.map(r => JSON.stringify(r)).join('\n') + '\n', 'utf8');
  return file;
}
function rowsForDay(day, tool = 'bash') {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const at = T(day, 10, i);
    out.push(before(at, `h-${day}-${i}`, { command: `echo ${day}-${i}` }));
    out.push(after(at + 100, `h-${day}-${i}`, { tool, ok: i !== 1, error: i === 1 ? '命令执行失败' : '', ms: 100 + i, runId: `run-${day}`, sessionId: 's1' }));
  }
  out.push(before(T(day, 11, 0), `w-${day}`, { path: `笔记/${day}.md` }));
  out.push(after(T(day, 11, 0) + 50, `w-${day}`, { tool: 'write', ok: true, ms: 3, runId: `run-${day}`, sessionId: 's1' }));
  return out;
}
const tasks = [
  { id: 't1', label: '晚报', state: 'active', history: [{ queueId: 'q1', startedAt: T(20, 21, 30), status: 'ok', delivery: { status: 'sent' } }] },
  { id: 't2', label: '台账未填提醒', state: 'active', history: [{ queueId: 'q2', startedAt: T(20, 23, 30), status: 'error', result: 'fetch failed' }] },
  { id: 't3', label: '早报', state: 'active', history: [{ queueId: 'q3', startedAt: T(19, 9, 0), status: 'ok', delivery: { status: 'sent' } }] },
  { id: 't4', label: '早报', state: 'active', history: [] }, // 无历史不告警
];

test('taskStatsForDay / followupAttention：按天统计例行任务，需要处理的带原因', () => {
  const s = taskStatsForDay(tasks, '2026-12-20');
  assert.equal(s.total, 2); assert.equal(s.ok, 1); assert.equal(s.failed, 1);
  assert.deepEqual(s.okLabels, ['晚报']); assert.deepEqual(s.failedLabels, ['台账未填提醒(error)']);
  const a = followupAttention(tasks);
  assert.equal(a.length, 1); assert.equal(a[0].label, '台账未填提醒'); assert.match(a[0].message, /fetch failed/);
});

test('生成内容存在、短、可读；原始工作记忆保留且自动块唯一；无变化重跑跳过，审计变化后重跑更新', async () => {
  const root = mkRoot();
  const origWm = fs.readFileSync(path.join(root, '记忆', '工作记忆.md'), 'utf8');
  const audit = writeAudit(root, [...rowsForDay(19), ...rowsForDay(20)]);
  const r1 = await generateDailyFollowup({ wsRoot: root, now: T(20, 23, 40), tasks });
  assert.equal(r1.ok, true); assert.equal(r1.day, '2026-12-20');
  assert.equal(r1.summary.actions, 4); assert.equal(r1.summary.ok, 3); assert.equal(r1.summary.failed, 1);
  const rec = path.join(root, '文档', '动手记录', '2026-12-20.md');
  assert.equal(fs.existsSync(rec), true);
  const recText = fs.readFileSync(rec, 'utf8');
  assert.match(recText, /2026-12-20 动手记录（自动生成）/);
  assert.match(recText, /完成动作 4 次（成功 3 \/ 失败 1）/);
  assert.match(recText, /今日例行任务/); assert.match(recText, /晚报/); assert.match(recText, /台账未填提醒/);
  assert.match(recText, /需要跟进/); assert.match(recText, /write/); assert.match(recText, /笔记\/20\.md/);
  assert.ok(recText.length < 9000);
  // 动手记录回填：19 日缺失 → 自动补；18 日不存在也补
  assert.equal(fs.existsSync(path.join(root, '文档', '动手记录', '2026-12-19.md')), true);
  assert.equal(fs.existsSync(path.join(root, '文档', '动手记录', '2026-12-18.md')), true);
  // 工作记忆：自动块在顶部、原始正文保留、备份存在
  const wm = fs.readFileSync(path.join(root, '记忆', '工作记忆.md'), 'utf8');
  assert.ok(wm.startsWith(AUTO_START));
  assert.match(wm, /自动跟进 · 2026-12-20/);
  assert.match(wm, /完成动作 4 次/);
  assert.match(wm, /失败动作 1 次/);
  assert.ok(wm.includes(origWm));
  assert.equal(wm.split(AUTO_START).length - 1, 1);
  assert.equal(fs.readFileSync(path.join(root, '记忆', '工作记忆.md.bak-pre-auto-followup'), 'utf8'), origWm);
  // 未变化重跑 → skipped
  const r2 = await generateDailyFollowup({ wsRoot: root, now: T(20, 23, 45), tasks });
  assert.equal(r2.skipped, true); assert.equal(r2.day, '2026-12-20');
  // 审计变化（mtime/内容）→ 重跑更新，自动块仍只有一个
  await new Promise(r => setTimeout(r, 30));
  fs.appendFileSync(audit, JSON.stringify(before(T(20, 23, 50), 'new1', { command: 'new action' })) + '\n' + JSON.stringify(after(T(20, 23, 50) + 1, 'new1', { tool: 'bash', ok: true, ms: 7 })) + '\n');
  const r3 = await generateDailyFollowup({ wsRoot: root, now: T(20, 23, 55), tasks });
  assert.equal(r3.skipped, false); assert.equal(r3.summary.actions, 5);
  const wm3 = fs.readFileSync(path.join(root, '记忆', '工作记忆.md'), 'utf8');
  assert.equal(wm3.split(AUTO_START).length - 1, 1);
  assert.match(wm3, /完成动作 5 次/);
  assert.ok(wm3.includes(origWm));
  const st = readFollowupStatus(root);
  assert.equal(st.lastDay, '2026-12-20'); assert.equal(st.lastActionCount, 5); assert.equal(st.lastFailedCount, 1);
});

test('清晨无新动作时回落最近工作日；今天有动作则切到今天；不动已有手动命名的动手记录', async () => {
  const root = mkRoot();
  writeAudit(root, rowsForDay(20));
  const r = await generateDailyFollowup({ wsRoot: root, now: T(21, 8, 35), tasks });
  assert.equal(r.day, '2026-12-20'); // 21 日清晨尚无动作，摘要回落到 20 日
  const wm = fs.readFileSync(path.join(root, '记忆', '工作记忆.md'), 'utf8');
  assert.match(wm, /自动跟进 · 2026-12-20/);
  // 手动命名文件不受影响
  const manual = path.join(root, '文档', '动手记录', '2026-12-14-abc-手动触发.md');
  fs.mkdirSync(path.dirname(manual), { recursive: true }); fs.writeFileSync(manual, 'manual-report', 'utf8');
  await new Promise(r => setTimeout(r, 30));
  fs.appendFileSync(path.join(root, '记忆', '运行时', '动作审计.jsonl'), JSON.stringify(before(T(21, 9, 0), 't21', { command: 'today work' })) + '\n' + JSON.stringify(after(T(21, 9, 0) + 10, 't21', { tool: 'bash', ok: true })) + '\n');
  const r2 = await generateDailyFollowup({ wsRoot: root, now: T(21, 9, 5), tasks });
  assert.equal(r2.day, '2026-12-21'); assert.equal(r2.summary.actions, 1);
  assert.equal(fs.readFileSync(manual, 'utf8'), 'manual-report');
  assert.equal(fs.existsSync(path.join(root, '文档', '动手记录', '2026-12-21.md')), true);
});

test('mergeWorkMemory 幂等：旧块被新块替换，不重复堆叠，原正文保持', () => {
  const existing = '# 原始交接\n\n正文\n';
  const b1 = `${AUTO_START}\n# 自动跟进 · 2026-12-20\n${AUTO_END}`;
  const b2 = `${AUTO_START}\n# 自动跟进 · 2026-12-21\n${AUTO_END}`;
  const once = mergeWorkMemory(existing, b1);
  const twice = mergeWorkMemory(once, b2);
  assert.equal(twice.split(AUTO_START).length - 1, 1);
  assert.ok(twice.includes('2026-12-21')); assert.ok(!twice.includes('2026-12-20'));
  assert.ok(twice.endsWith(existing));
});

test('接线契约：server 有自动跟进定时循环与 /api/followup 路由；无模型调用', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const server = read('../../server.mjs');
  for (const s of ['maybeAutoFollowup', 'generateDailyFollowup', 'readFollowupStatus', '"/api/followup/status"', '"/api/followup/run"', 'followupLoop', 'setTimeout(followupLoop, 25_000)', '5 * 60_000']) assert.ok(server.includes(s), `server 缺 ${s}`);
  const mod = read('../../engine/daily-followup.mjs');
  assert.ok(mod.includes('文档') && mod.includes('动手记录') && mod.includes('工作记忆.md') && mod.includes('AUTO_START'));
  assert.ok(!/callModel|chatWithFailover|axios|fetch\(/.test(mod), '自动跟进不应调用模型或网络');
});
