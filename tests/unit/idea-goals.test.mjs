import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dedupeIdeaGoals } from '../../scripts/dedupe-idea-goals.mjs';
import {
  acceptIdea, completeStep, curateIdeas, GOALS_FILE, goalsLine, readGoals, readIdeas,
} from '../../engine/idea-curator.mjs';

const text = '整理测试资料；检查结果完整性；发布验证报告';
function goal(id, createdAt, done = []) {
  return {
    id, text, createdAt, fromIdea: 'promise:' + id, score: 0.8,
    steps: text.split('；').map((label, i) => ({
      id: i + 1, text: label, done: done.includes(i),
      ...(done.includes(i) ? { doneAt: createdAt + 1 } : {}),
    })),
  };
}

function fixture(t, items = []) {
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-idea-goals-'));
  t.after(() => fs.rmSync(wsRoot, { recursive: true, force: true }));
  const file = path.join(wsRoot, GOALS_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const raw = JSON.stringify({ version: 1, items });
  fs.writeFileSync(file, raw);
  return { wsRoot, file, raw, read: () => JSON.parse(fs.readFileSync(file, 'utf8')) };
}

test('历史目标只按原样全文和有序步骤合并，读取不写盘，合并进度保留来源和旧 ID', t => {
  const a = goal('a', 10, [0]);
  const b = goal('b', 20, [0, 1]);
  const reversed = goal('c', 30);
  reversed.steps.reverse();
  const space = { ...goal('d', 40), text: text + ' ' };
  const { wsRoot, file, raw } = fixture(t, [a, b, reversed, space]);
  const rows = readGoals(wsRoot);
  assert.deepEqual(rows.map(x => x.id), ['a', 'c', 'd']);
  assert.deepEqual(rows[0].aliases, ['b']);
  assert.deepEqual(rows[0].sources.map(x => [x.id, x.fromIdea, x.createdAt, x.score]),
    [['a', 'promise:a', 10, 0.8], ['b', 'promise:b', 20, 0.8]]);
  assert.deepEqual(rows[0].steps.map(x => x.doneAt), [11, 21, undefined]);
  assert.match(goalsLine(wsRoot), /还有 1 步，下一步：发布验证报告/);
  assert.equal(fs.readFileSync(file, 'utf8'), raw);
});

test('迁移前旧 ID 勾选合并后的剩余步骤；重复勾选不改时间，日常写入不清理历史', t => {
  const { wsRoot, read } = fixture(t, [goal('a', 10, [0]), goal('b', 20, [1])]);
  assert.deepEqual(completeStep({ wsRoot, goalId: 'b', stepId: 3, now: 31 }), { ok: true, left: 0 });
  assert.equal(completeStep({ wsRoot, goalId: 'b', stepId: 3, now: 32 }).left, 0);
  assert.equal(readGoals(wsRoot)[0].steps[2].doneAt, 31);
  assert.equal(goalsLine(wsRoot), '');
  assert.equal(read().items.length, 2);
  assert.equal(read().version, 1);
});

test('重复采纳只增加来源，不重复创建目标或牵挂、不重置进度；同毫秒不同目标 ID 不冲突', t => {
  const { wsRoot, read } = fixture(t);
  const added = [];
  function accept(id, body, now) {
    const doc = curateIdeas({ wsRoot, promises: [{ id, text: body }], force: true, now });
    const result = acceptIdea({ wsRoot, id: doc.items[0].id, now,
      addLingXi: (_, payload) => { added.push(payload); return { ok: true }; } });
    assert.equal(result.ok, true);
    assert.equal(readIdeas(wsRoot).items.length, 0);
  }
  accept('a', text, 10);
  const goalId = read().items[0].id;
  completeStep({ wsRoot, goalId, stepId: 1, now: 11 });
  accept('b', text, 20);
  accept('b', text, 30);
  assert.equal(added.length, 1);
  assert.equal(read().items.length, 1);
  assert.equal(read().items[0].id, goalId);
  assert.equal(read().items[0].steps[0].doneAt, 11);
  assert.deepEqual(read().items[0].sources.map(s => s.fromIdea), ['promise:a', 'promise:b']);
  const prefix = '长'.repeat(220);
  accept('c', prefix + '甲', 40);
  accept('d', prefix + '乙', 40);
  assert.equal(new Set(read().items.map(g => g.id)).size, 3);
});

test('损坏的台账不会被采纳操作覆盖或产生牵挂', t => {
  const { wsRoot, file } = fixture(t);
  fs.writeFileSync(file, '{');
  curateIdeas({ wsRoot, promises: [{ id: 'a', text }] });
  const result = acceptIdea({ wsRoot, id: 'promise:a', addLingXi: () => assert.fail('不应写入牵挂') });
  assert.equal(result.ok, false);
  assert.equal(fs.readFileSync(file, 'utf8'), '{');
  assert.equal(readIdeas(wsRoot).items.length, 1);
});

const script = fileURLToPath(new URL('../../scripts/dedupe-idea-goals.mjs', import.meta.url));
function run(...args) {
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
}

test('迁移默认只预演统计；显式执行先逐字节备份再原子写入，旧 ID 和不同步骤编号可继续用', t => {
  const b = goal('b', 20, [1]);
  b.steps[2].id = 77;
  const { wsRoot, file, raw, read } = fixture(t, [goal('a', 10, [0]), b]);
  const preview = run('--root', wsRoot);
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(preview.stdout.includes(text), false);
  assert.deepEqual(JSON.parse(preview.stdout), { before: 2, after: 1, removed: 1, applied: false });
  assert.equal(fs.readFileSync(file, 'utf8'), raw);
  assert.deepEqual(fs.readdirSync(path.dirname(file)), [path.basename(file)]);
  const applied = run('--root', wsRoot, '--apply');
  assert.equal(applied.status, 0, applied.stderr);
  const report = JSON.parse(applied.stdout);
  assert.equal(report.applied, true);
  assert.equal(fs.readFileSync(report.backup, 'utf8'), raw);
  assert.equal(read().version, 1);
  assert.equal(read().items.length, 1);
  assert.deepEqual(read().items[0].steps.map(s => s.doneAt), [11, 21, undefined]);
  assert.deepEqual(completeStep({ wsRoot, goalId: 'b', stepId: 77, now: 42 }), { ok: true, left: 0 });
  assert.equal(read().items[0].steps[2].doneAt, 42);
  assert.deepEqual(JSON.parse(run('--root', wsRoot, '--apply').stdout),
    { before: 1, after: 1, removed: 0, applied: false });
  assert.equal(fs.readdirSync(path.dirname(file)).length, 2);
});

test('迁移拒绝缺少根目录、未知参数及损坏的台账，不输出原文', t => {
  const { wsRoot, file } = fixture(t, [goal('a', 1), goal('b', 2)]);
  assert.notEqual(run('--apply').status, 0);
  assert.notEqual(run('--root', wsRoot, '--apply', '--dry-rnu').status, 0);
  fs.writeFileSync(file, text);
  const failed = run('--root', wsRoot, '--apply');
  assert.notEqual(failed.status, 0);
  assert.equal((failed.stderr + failed.stdout).includes(text), false);
  assert.equal(fs.readFileSync(file, 'utf8'), text);
  assert.deepEqual(fs.readdirSync(path.dirname(file)), [path.basename(file)]);
  assert.throws(() => dedupeIdeaGoals({ root: wsRoot }), /目标台账格式异常/);
});

test('空白建议不能使已有目标台账无法读取', t => {
  const { wsRoot, file, raw } = fixture(t, [goal('a', 10)]);
  curateIdeas({ wsRoot, promises: [{ id: 'blank', text: '   ' }] });
  const result = acceptIdea({ wsRoot, id: 'promise:blank', addLingXi: () => ({ ok: true }) });
  assert.equal(result.ok, false);
  assert.equal(fs.readFileSync(file, 'utf8'), raw);
  assert.equal(readGoals(wsRoot).length, 1);
});
