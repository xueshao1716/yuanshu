import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ensureCachedBrief, readCachedBrief } from '../../engine/morning-brief.mjs';

// 2026-12-21：09:00 早报又因 晨报-2026-12-21.json 未生成而猜路径 read 失败 5 次。
// 根因：快照只有 GET /api/brief/today 被访问时才写；现在调度循环每 10 分钟 ensureCachedBrief，
// 当日缺失自动生成，已有缓存复用；另有 scripts/brief-today.mjs 作为早报的兜底生成入口。
const T = (d, h, m = 0) => new Date(2026, 11, d, h, m, 0);

test('ensureCachedBrief：当日快照缺失就生成，生成后复用；force 可重建', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'brief-cache-'));
  const agentDir = path.join(root, 'agent');
  fs.mkdirSync(agentDir, { recursive: true });
  const now = T(21, 8, 30);
  const r1 = ensureCachedBrief(root, { agentDir, now });
  assert.equal(r1.ok, true); assert.equal(r1.cached, false); assert.equal(r1.date, '2026-12-21');
  assert.ok(r1.file.endsWith(path.join('记忆', '运行时', '晨报-2026-12-21.json')));
  assert.equal(fs.existsSync(r1.file), true);
  const brief = readCachedBrief(root, '2026-12-21');
  assert.equal(brief.date, '2026-12-21'); assert.ok(brief.generatedAt); assert.ok(Array.isArray(brief.lines));
  const r2 = ensureCachedBrief(root, { agentDir, now: T(21, 9, 0) });
  assert.equal(r2.cached, true); assert.equal(r2.date, '2026-12-21'); assert.equal(r2.file, r1.file);
  const r3 = ensureCachedBrief(root, { agentDir, now: T(21, 9, 5), force: true });
  assert.equal(r3.cached, false); assert.equal(r3.ok, true);
});

test('已有缓存不被重写；换天后自动生成新一天的快照', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'brief-cache-'));
  const agentDir = path.join(root, 'agent');
  fs.mkdirSync(path.join(root, '记忆', '运行时'), { recursive: true }); fs.mkdirSync(agentDir, { recursive: true });
  const file = path.join(root, '记忆', '运行时', '晨报-2026-12-21.json');
  fs.writeFileSync(file, JSON.stringify({ date: '2026-12-21', generatedAt: T(21, 8, 0).toISOString(), briefMarker: 'keep-me', headline: 'x' }), 'utf8');
  const before = fs.readFileSync(file, 'utf8');
  const r = ensureCachedBrief(root, { agentDir, now: T(21, 8, 10) });
  assert.equal(r.cached, true); assert.equal(fs.readFileSync(file, 'utf8'), before);
  const rNext = ensureCachedBrief(root, { agentDir, now: T(22, 0, 5) });
  assert.equal(rNext.ok, true); assert.equal(rNext.cached, false); assert.equal(rNext.date, '2026-12-22');
  assert.equal(fs.existsSync(path.join(root, '记忆', '运行时', '晨报-2026-12-22.json')), true);
});

test('接线契约：server 调度循环自动 ensureMorningBriefSnapshot；早报兜底 CLI 存在', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const server = read('../../server.mjs');
  for (const s of ['ensureMorningBriefSnapshot', 'ensureCachedBrief(WS_ROOT', 'runWithInitiator("scheduler", () => ensureMorningBriefSnapshot().catch(() => {}))']) assert.ok(server.includes(s), `server 缺 ${s}`);
  const cli = read('../../scripts/brief-today.mjs');
  for (const s of ['ensureCachedBrief', '--refresh', 'agent-dir', '晨报快照生成失败']) assert.ok(cli.includes(s), `CLI 缺 ${s}`);
  const mod = read('../../engine/morning-brief.mjs');
  assert.ok(mod.includes('export function ensureCachedBrief'));
});
