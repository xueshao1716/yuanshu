import test from 'node:test';
import assert from 'node:assert/strict';
import { compareBuild } from '../../scripts/deploy-system.mjs';

// 2026-12-09：装机副本与仓库是两份代码。此前 sync-frontend 只同步到仓库自己、
// release-restart 只重启不复制文件 → 装机副本停在 2.214.0 而仓库已到 2.241.0，
// 两份副本还抢过 8787（crash.log exit code=78）。compareBuild 就是"漂移判定"的唯一口径。

test('版本与提交都一致 → 判定一致', () => {
  const r = compareBuild({
    repoVersion: '2.241.0',
    repoCommit: 'ce2027962d5200638df08fcd24ec24ee6d206634',
    installVersion: '2.241.0',
    stamp: { version: '2.241.0', commit: 'ce2027962d5200638df08fcd24ec24ee6d206634' },
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.problems, []);
});

test('版本落后 → 漂移（这是 12-09 的真实故障）', () => {
  const r = compareBuild({
    repoVersion: '2.241.0',
    repoCommit: 'ce2027962',
    installVersion: '2.214.0',
    stamp: { version: '2.214.0', commit: 'cf502e54e' },
  });
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.includes('版本不一致')));
});

test('版本相同但盖章提交落后 → 仍算漂移', () => {
  const r = compareBuild({
    repoVersion: '2.241.0',
    repoCommit: 'ce2027962',
    installVersion: '2.241.0',
    stamp: { version: '2.241.0', commit: 'abcdef123' },
  });
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.includes('盖章提交落后')));
});

test('装机副本缺 version.json → 漂移', () => {
  const r = compareBuild({ repoVersion: '2.241.0', repoCommit: 'ce2027962', installVersion: '', stamp: { version: '2.241.0', commit: 'ce2027962' } });
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.includes('缺 version.json')));
});

test('装机副本缺盖章 → 漂移（无法证明部署过什么）', () => {
  const r = compareBuild({ repoVersion: '2.241.0', repoCommit: 'ce2027962', installVersion: '2.241.0', stamp: null });
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.includes('缺 .yuanshu-build.json')));
});

test('盖章版本与 version.json 不符 → 漂移', () => {
  const r = compareBuild({
    repoVersion: '2.241.0',
    repoCommit: 'ce2027962',
    installVersion: '2.241.0',
    stamp: { version: '2.214.0', commit: 'ce2027962' },
  });
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.includes('盖章版本与 version.json 不符')));
});
