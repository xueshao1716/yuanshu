import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { summarizeAuditRows, renderAuditDigest, buildAuditDigest, localDay, stamp, auditArgsText } from '../../engine/audit-digest.mjs';

// 2026-12-20：动作审计 10.67MB 不应直接喂进上下文；按天压缩成小摘要，写 动作审计/YYYY-MM-DD.md。

const T = (day, h, m = 0, s = 0) => new Date(2026, 11, day, h, m, s).getTime();
const before = (at, hash, args) => ({ at, phase: 'before', tool: 'bash', argsHash: hash, argsPreview: JSON.stringify(args) });
const after = (at, hash, o = {}) => ({ at, phase: 'after', tool: 'bash', argsHash: hash, ok: true, ms: 1200, error: '', resultPreview: '', ...o });

test('按天过滤：before/after 配对取参数；统计成功/失败/工具/run/session；最近动作新的在前', () => {
  const rows = [
    before(T(19, 21, 0), 'old', { command: 'old day' }),
    after(T(19, 21, 0) + 500, 'old', { tool: 'read' }),
    before(T(20, 9, 0), 'a1', { command: 'ls 记忆/运行时 | head' }),
    after(T(20, 9, 1), 'a1', { tool: 'bash', ok: true, ms: 1500, runId: 'run-1', sessionId: 's1' }),
    before(T(20, 10, 0), 'a2', { path: 'D:/x/不存在.md' }),
    after(T(20, 10, 1), 'a2', { tool: 'read', ok: false, ms: 5, error: '文件不存在或不可读: D:/x/不存在.md', runId: 'run-1', sessionId: 's1' }),
    before(T(20, 11, 0), 'a3', { problem: '一个很长的修复事项 ' + 'x'.repeat(200) }),
    after(T(20, 11, 2), 'a3', { tool: 'fix_problem', ok: true, ms: 20, runId: 'run-2', sessionId: 's2' }),
  ];
  const s = summarizeAuditRows(rows, { day: '2026-12-20', limit: 2, now: T(20, 22, 0), fileBytes: 1000 });
  assert.equal(s.day, '2026-12-20');
  assert.equal(s.totalRows, 6); // before+after on day; excludes 12-19 rows
  assert.equal(s.actions, 3); assert.equal(s.ok, 2); assert.equal(s.failed, 1);
  assert.deepEqual(s.tools, { read: 1, bash: 1, fix_problem: 1 });
  assert.equal(s.runCount, 2); assert.equal(s.sessionCount, 2);
  assert.equal(s.latest.length, 2);
  assert.equal(s.latest[0].tool, 'fix_problem'); // 新的在前
  assert.match(s.latest[0].args, /一个很长的修复事项/);
  assert.ok(s.latest[0].args.length <= 100);
  assert.equal(s.latest[1].tool, 'read');
  assert.equal(s.latest[1].ok, false);
  assert.match(s.latest[1].error, /文件不存在/);
  assert.equal(s.latestAt, T(20, 11, 2));
  assert.equal(localDay(T(20, 11, 2)), '2026-12-20');
  assert.match(stamp(T(20, 11, 2)), /^2026-12-20 11:02:00$/);
});

test('render：当天摘要紧凑、含概览/最新时间/最近动作，不带原始整文件；空天给明确 0 记录', () => {
  const rows = [
    before(T(20, 9, 0), 'a1', { command: 'ls 记忆/运行时 | head' }),
    after(T(20, 9, 1), 'a1', { ok: true, ms: 1500, runId: 'run-1', sessionId: 's1' }),
  ];
  const s = summarizeAuditRows(rows, { day: '2026-12-20', now: T(20, 22, 0), fileBytes: 10671891 });
  const text = renderAuditDigest(s);
  assert.match(text, /# 动作审计日报 · 2026-12-20/);
  assert.match(text, /10\.18 MB/);
  assert.match(text, /最近完成动作（新的在前）/);
  assert.match(text, /ls 记忆\/运行时/);
  assert.match(text, /成功 1 \/ 失败 0/);
  assert.ok(text.length < 7000);
  const empty = summarizeAuditRows([after(T(19, 9, 0), 'x', {})], { day: '2026-12-20', now: T(20, 22, 0) });
  assert.equal(empty.actions, 0);
  assert.match(renderAuditDigest(empty), /当天没有完成的动作记录/);
  assert.match(renderAuditDigest(empty), /文件最新一条：2026-12-19 09:00:00/);
});

test('auditArgsText：优先抽取 command/path/problem，兜底原文，非 JSON 预览也能用', () => {
  assert.equal(auditArgsText(JSON.stringify({ command: 'ls -la', other: 1 })), 'ls -la');
  assert.equal(auditArgsText(JSON.stringify({ path: 'D:/x/a.md' })), 'D:/x/a.md');
  assert.match(auditArgsText('{"command":"echo hi'), /echo hi/);
  assert.equal(auditArgsText(''), '');
});

test('buildAuditDigest：流式读大 JSONL，写小日报文件 动作审计/YYYY-MM-DD.md，不改原始文件', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-digest-'));
  const dir = path.join(root, '记忆', '运行时');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, '动作审计.jsonl');
  const rows = [];
  for (let i = 0; i < 80; i++) {
    const at = T(20, 9 + Math.floor(i / 10), i % 10);
    rows.push(before(at, `h${i}`, { command: `cmd-${i} ` + 'z'.repeat(50) }));
    rows.push(after(at + 100, `h${i}`, { tool: i % 7 === 0 ? 'read' : 'bash', ok: i % 7 !== 0, ms: i * 10, error: i % 7 === 0 ? '文件不存在或不可读: nope' : '' , runId: `run-${i % 4}`, sessionId: `s-${i % 3}` }));
  }
  rows.push(before(T(19, 9), 'old', { command: 'old' }), after(T(19, 9) + 1, 'old', {}));
  fs.writeFileSync(file, rows.map(r => JSON.stringify(r)).join('\n') + '\n', 'utf8');
  const origSize = fs.statSync(file).size;
  const r = await buildAuditDigest(root, { day: '2026-12-20', limit: 10, now: T(20, 22, 0), write: true });
  assert.equal(r.ok, true);
  assert.equal(r.summary.actions, 80);
  assert.equal(r.summary.latest.length, 10);
  assert.equal(r.summary.latest[0].args, `cmd-${79} ` + 'z'.repeat(50));
  assert.equal(r.digestPath, path.join(root, '记忆', '运行时', '动作审计', '2026-12-20.md'));
  assert.equal(fs.existsSync(r.digestPath), true);
  const digest = fs.readFileSync(r.digestPath, 'utf8');
  assert.ok(digest.length < 7000);
  assert.match(digest, /动作审计日报 · 2026-12-20/);
  assert.match(digest, /cmd-79/);
  assert.equal(fs.statSync(file).size, origSize, '原始大 JSONL 不被改写');
  const noWrite = await buildAuditDigest(root, { day: '2026-12-20', limit: 3, now: T(20, 22, 0), write: false });
  assert.equal(noWrite.digestPath, ''); assert.equal(noWrite.summary.latest.length, 3);
  const missing = await buildAuditDigest(path.join(root, 'nope'), { day: '2026-12-20' });
  assert.equal(missing.ok, false);
});

test('接线契约：存在 audit_digest 工具 schema/执行分支与日报 CLI', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const tools = read('../../engine/tools/unified-tools.mjs');
  const engine = read('../../engine/audit-digest.mjs');
  const cli = read('../../scripts/audit-digest.mjs');
  for (const s of ['name: "audit_digest"', 'buildAuditDigest(getCwd()', '动作审计摘要读取失败']) assert.ok(tools.includes(s), `unified-tools 缺 ${s}`);
  assert.ok(engine.includes('按天压缩摘要') && engine.includes('AUDIT_DAY_DIR_REL') && engine.includes('readline'));
  assert.ok(cli.includes('buildAuditDigest') && cli.includes('--day') && cli.includes('--limit'));
});
