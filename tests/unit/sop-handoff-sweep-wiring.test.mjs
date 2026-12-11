import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// 2026-12-11：人工挂起过期扫描必须有自动调用者，否则过期记录会一直 pending。
// StaffDeck 那块就没有超时（全库零命中），人工不回 = 永久占住流程。这里钉住"服务里真的挂了扫描"。

const server = fs.readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8');

test('server.mjs 导入了 sweepExpiredHandoffs', () => {
  assert.match(server, /import \{[^}]*sweepExpiredHandoffs[^}]*\} from "\.\/engine\/sop\/handoff-sweep\.mjs"/);
});

test('server.mjs 有扫描函数并挂到定时器上（不是只定义不调用）', () => {
  assert.match(server, /const runSopHandoffSweepQuietly = async/);
  assert.match(server, /setInterval\(\(\) => \{ void runSopHandoffSweepQuietly\(\); \}, 30 \* 60_000\)/);
  assert.match(server, /setTimeout\(\(\) => \{ void runSopHandoffSweepQuietly\(\); \}, 2 \* 60_000\)/);
});

test('扫描失败不会把服务带崩（try/catch 兜住）', () => {
  const seg = server.slice(server.indexOf('const runSopHandoffSweepQuietly'), server.indexOf('setTimeout(() => { void runSopHandoffSweepQuietly()'));
  assert.match(seg, /try \{/);
  assert.match(seg, /catch \(e\)/);
});

test('天团转人工默认关闭，只能由环境变量打开', () => {
  const src = fs.readFileSync(new URL('../../engine/team-subagents.mjs', import.meta.url), 'utf8');
  assert.match(src, /export function teamHandoffEnabled\(\)/);
  assert.match(src, /if \(state\.allowHandoff === undefined\) state\.allowHandoff = teamHandoffEnabled\(\);/);
});
