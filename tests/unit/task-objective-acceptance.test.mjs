import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRunStore } from '../../engine/run-store.mjs';
import { createRunEventLog } from '../../engine/run-event-log.mjs';
import { createTaskEvidence } from '../../engine/task-evidence.mjs';
import { runEvolutionCycle, evolutionStatus } from '../../engine/evolution-cycle.mjs';
import { ffmpegPath } from '../../engine/media/stats.mjs';

function fixture(t) {
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-objective-'));
  t.after(() => fs.rmSync(wsRoot, { recursive: true, force: true }));
  fs.mkdirSync(path.join(wsRoot, '生成物'));
  const rootDir = path.join(wsRoot, 'runtime');
  const store = createRunStore({ rootDir });
  const log = createRunEventLog({ rootDir });
  const taskEvidence = createTaskEvidence({ wsRoot, rootDir });
  function deliver(name, bytes, skill = false) {
    const file = '生成物/' + name;
    const target = path.join(wsRoot, file);
    if (bytes !== null) fs.writeFileSync(target, bytes);
    const run = store.create({ sessionId: name, clientRequestId: name, message: '制作 ' + name });
    const event = (type, data, extra) => log.append({ runId: run.id, sessionId: name, type, data, ...extra });
    if (skill) {
      event('tool', { name: 'activate_skill', id: 'skill', args: { name: 'draw' } });
      event('tool_end', { name: 'activate_skill', id: 'skill', isError: false });
    }
    event('file', { path: file });
    store.update(run.id, { status: 'completed' });
    const get = () => taskEvidence.get(run.id);
    const review = verdict => taskEvidence.review(run.id, { verdict, digest: get().digest,
      revision: get().review?.revision || null, skills: verdict === 'pass' ? ['draw'] : [], note: '人工核对' });
    return { target, file, event, get, review };
  }
  return { wsRoot, rootDir, deliver, taskEvidence, rank: () => ['draw'] };
}

test('删除、替换和重启不会重置首次检查的指纹；恢复原件可复核', async t => {
  const f = fixture(t);
  const doc = f.deliver('original.md', '初稿', true);
  assert.equal((await f.taskEvidence.technical.refresh(f.rank)).observed, 1);
  fs.unlinkSync(doc.target);
  assert.equal((await f.taskEvidence.technical.refresh(f.rank)).observed, 0);
  fs.writeFileSync(doc.target, '替换稿');
  const fresh = createTaskEvidence(f);
  assert.equal((await fresh.technical.refresh(f.rank)).observed, 0);
  assert.equal(fresh.get(doc.get().runId).objective.status, 'UNVERIFIED');
  fs.writeFileSync(doc.target, '初稿');
  assert.equal((await fresh.technical.refresh()).top3Overlap, null);
  assert.equal((await fresh.technical.refresh(f.rank)).observed, 1);
});

test('复用、不确定及未完成的技能调用均不能作证', async t => {
  const f = fixture(t);
  for (const flag of ['reused', 'uncertain', 'unfinished', 'isError']) {
    const doc = f.deliver(flag + '.md', '说明');
    doc.event('tool', { name: 'activate_skill', id: 's', args: { name: 'draw' } });
    if (flag !== 'unfinished') doc.event('tool_end', { name: 'activate_skill', id: 's', isError: false, [flag]: true });
    assert.deepEqual(doc.get().skills, []);
  }
  assert.equal((await f.taskEvidence.technical.refresh(f.rank)).observed, 0);
});

test('后台线程无法读取运行目录时，不中断其他策略复核', async t => {
  const f = fixture(t);
  const result = await runEvolutionCycle({ ...f, taskEvidence: createTaskEvidence({ ...f, rootDir: f.rootDir + '-missing' }) });
  assert.equal(result.ok, true);
  assert.equal(result.technical.unavailable, true);
});

const media = (input, args, file) => spawnSync(ffmpegPath(), ['-v', 'error', '-f', 'lavfi', '-i', input,
  '-t', '0.2', ...args, file], { windowsHide: true, timeout: 8000 });

test('完整解码：像素头正确但缺帧、坏视频、空文件和纯音频不能通过', async t => {
  const f = fixture(t);
  const png = f.deliver('image.png', null, true);
  const gen = media('color=red:s=32x32', ['-frames:v', '1'], png.target);
  if (gen.error?.code === 'ENOENT') return t.skip('FFmpeg unavailable');
  assert.equal(gen.status, 0);
  const broken = f.deliver('broken.png', fs.readFileSync(png.target).subarray(0, 33), true);
  const video = f.deliver('video.mp4', null);
  assert.equal(media('color=blue:s=32x32', ['-c:v', 'mpeg4'], video.target).status, 0);
  const audio = f.deliver('audio.mp4', null);
  assert.equal(media('sine=frequency=330', ['-c:a', 'aac'], audio.target).status, 0);
  const empty = f.deliver('empty.mp4', '');
  const corrupt = f.deliver('bad.mp4', fs.readFileSync(video.target).subarray(0, 70));
  const digest = broken.get().digest;
  broken.review('pass');
  const result = await runEvolutionCycle(f);
  assert.equal(broken.get().objective.status, 'FAIL');
  assert.equal(broken.get().digest, digest);
  assert.equal(broken.get().acceptance, 'pass');
  assert.equal(result.eligibleEpisodes, 0);
  for (const row of [empty, audio, corrupt]) assert.equal(row.get().objective.status, 'FAIL');
  for (const row of [png, video]) assert.equal(row.get().objective.status, 'PASS');
  assert.equal(result.technical.passed, 2);
  assert.equal(result.technical.failed, 4);
  const restarted = createTaskEvidence(f);
  assert.equal(restarted.episodes().length, 0);
  const offline = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { createTaskEvidence } from './engine/task-evidence.mjs';
    const service = createTaskEvidence(JSON.parse(process.argv[1]));
    const stats = await service.technical.refresh();
    console.log(JSON.stringify([stats.unverified, service.episodes().length]));
  `, JSON.stringify({ wsRoot: f.wsRoot, rootDir: f.rootDir })], {
    env: { SystemRoot: process.env.SystemRoot, TEMP: os.tmpdir(), TMP: os.tmpdir(), PATH: f.wsRoot },
    windowsHide: true, timeout: 15000, encoding: 'utf8',
  });
  assert.equal(offline.status, 0, offline.stderr);
  assert.deepEqual(JSON.parse(offline.stdout), [2, 0]);
});

test('技术观察只回放不评分，重复复核不累加，文件变化、否决、撤销立即失效', async t => {
  const f = fixture(t);
  const doc = f.deliver('a.md', '完整说明', true);
  const bad = f.deliver('bad.txt', Buffer.from([255, 0]));
  const unknown = f.deliver('a.docx', 'not supported');
  const blank = f.deliver('blank.txt', '   ');
  const other = f.deliver('b.json', '{}');
  for (let n = 0; n < 2; n++) {
    const result = await runEvolutionCycle(f);
    assert.equal(result.technical?.passed, 2);
    assert.equal(result.technical.unverified, 1);
    assert.equal(result.technical.observed, 1);
    assert.equal(result.technical.top3Overlap, 1);
    assert.equal(result.eligibleEpisodes, 0);
    assert.equal(evolutionStatus(f.wsRoot, f).progress.qualified, 0);
  }
  assert.equal(doc.get().acceptance, 'pending');
  assert.equal(doc.get().objective.status, 'PASS');
  assert.equal(other.get().eligible, false);
  for (const row of [bad, blank]) assert.equal(row.get().objective.status, 'FAIL');
  assert.equal(unknown.get().objective.status, 'UNVERIFIED');
  fs.writeFileSync(doc.target, '变更');
  assert.equal(doc.get().objective.status, 'UNVERIFIED');
  assert.equal((await runEvolutionCycle(f)).technical.observed, 0);
  for (const verdict of ['fail', 'pass', 'revoke']) {
    doc.review(verdict);
    const result = await runEvolutionCycle(f);
    assert.equal(result.technical.observed, 0);
    assert.equal(result.eligibleEpisodes, verdict === 'pass' ? 1 : 0);
  }
});

test('语法不等于测试：只认同次运行、同一内容的明确测试回执，绝不重跑脚本', async t => {
  const f = fixture(t);
  const code = "import test from 'node:test'; test('a', () => {});";
  const invalid = f.deliver('broken.mjs', 'export const =');
  const syntax = f.deliver('syntax.mjs', 'throw new Error("不得执行")');
  const rows = {};
  for (const mode of ['ok', 'failed', 'foreign', 'changed', 'other', 'zero', 'chain', 'uncertain', 'overlap', 'unfinished']) {
    const row = rows[mode] = f.deliver(mode + '.test.mjs', code, true);
    const args = { path: row.file, content: mode === 'changed' ? 'old' : code };
    row.event('tool', { name: 'write', id: 'w', args });
    if (mode !== 'overlap') row.event('tool_end', { name: 'write', id: 'w', isError: false });
    const command = 'node --test ' + (mode === 'other' ? '生成物/other-file.mjs' : row.file) + (mode === 'chain' ? ' || echo ok' : '');
    row.event('tool', { name: 'bash', id: 't', args: { command } });
    if (mode === 'overlap') row.event('tool_end', { name: 'write', id: 'w', isError: false });
    row.event('tool_end', { name: 'bash', id: 't', isError: mode === 'failed', uncertain: mode === 'uncertain',
      output: mode === 'zero' ? '# tests 0\n# pass 0\n# fail 0' : '# tests 1\n# pass 1\n# fail 0' },
      mode === 'foreign' ? { sessionId: 'another' } : {});
    if (mode === 'unfinished') row.event('tool', { name: 'edit', id: 'e', args: { path: row.file } });
  }
  const result = await runEvolutionCycle(f);
  assert.equal(invalid.get().objective.status, 'FAIL');
  assert.equal(syntax.get().artifacts[0].objective.scope, 'node-syntax');
  assert.equal(syntax.get().objective.status, 'UNVERIFIED');
  assert.equal(rows.ok.get().objective.status, 'PASS');
  assert.equal(rows.failed.get().objective.status, 'FAIL');
  for (const [key, row] of Object.entries(rows)) {
    if (key !== 'ok') assert.notEqual(row.get().objective.status, 'PASS', key);
  }
  assert.equal(result.technical.observed, 1);
  assert.equal(result.eligibleEpisodes, 0);
});
