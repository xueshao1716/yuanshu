import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createProjectStore } from '../../engine/project-workspace.mjs';
import { backupNow, dataUsage, listSnapshots, readSnapshotManifest, restoreBackup, runMigrationDrill } from '../../engine/data-guard.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-guard-projects-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const workspaceRoot = path.join(root, 'ws');
  const cfg = { workspaceRoot, backupRoot: path.join(root, 'backups'), keyFile: path.join(root, 'backup.key') };
  const targets = { targetWorkspace: path.join(root, 'restored'), targetSessionsDir: path.join(root, 'sessions'), targetAgentDir: path.join(root, 'agent') };
  const store = createProjectStore({ wsRoot: workspaceRoot });
  const { id } = store.createProject({ name: '迁移案例' });
  const write = (rel, data = rel) => {
    const file = path.join(workspaceRoot, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
    return file;
  };
  return { root, cfg, targets, id, write, asset: file => store.addItem(id, 'asset', { path: file }),
    version: assetPath => store.addItem(id, 'version', { assetPath }) };
}

test('按项目索引精确收集所有版本和素材，不扩大目录扫描；恢复后项目引用均可打开', async t => {
  const { cfg, targets, id, write, asset, version } = fixture(t);
  const versions = ['交付/test.mp4', 'workshop-out/test.mp4', '项目/test.mp4', '作品/test.mp4'];
  for (const rel of versions) { write(rel); version(rel); }
  version(''); asset(versions[0]);
  write('生成物/封面.png'); asset('生成物/封面.png');
  write('交付/无关.mp4'); write('workshop-out/无关.mp4'); write('作品/无关.mp4');
  const result = await backupNow({ ...cfg, categories: ['projects'] });
  assert.equal(result.ok, true);
  const drill = await runMigrationDrill(cfg);
  assert.equal(drill.ok, true);
  const restored = await restoreBackup({ ...cfg, ...targets });
  assert.equal(restored.ok, true);
  const project = createProjectStore({ wsRoot: targets.targetWorkspace }).getProject(id);
  assert.deepEqual(project.missingAssets, []);
  for (const rel of [...versions, '生成物/封面.png']) assert.equal(fs.readFileSync(path.join(targets.targetWorkspace, rel), 'utf8'), rel);
  assert.equal(result.backup.categories.projects.count, 6);
  assert.equal(dataUsage(cfg).categories.find(c => c.key === 'projects').files, 6);
  assert.equal((await backupNow(cfg)).backup.reusedObjects, 6);
});

test('Windows 项目扫描与多条大小写不同的版本、素材引用只收一次，可独占写入恢复', { skip: process.platform !== 'win32' }, async t => {
  const { cfg, targets, write, asset, version, id } = fixture(t);
  write('项目/Test.mp4'); version('项目/test.mp4'); asset('项目/TEST.mp4');
  write('workshop-out/Clip.mp4'); version('WORKSHOP-OUT/clip.mp4'); asset('workshop-out/CLIP.mp4');
  const result = await backupNow(cfg);
  assert.equal((await runMigrationDrill(cfg)).ok, true);
  assert.equal(result.ok, true);
  assert.equal((await restoreBackup({ ...cfg, ...targets })).ok, true);
  assert.equal(result.backup.categories.projects.count, 3);
  assert.equal(result.backup.projectFiles.total, 2);
  assert.equal(dataUsage(cfg).categories.find(c => c.key === 'projects').files, 3);
  assert.deepEqual(fs.readdirSync(path.join(targets.targetWorkspace, '项目')), ['Test.mp4']);
  assert.deepEqual(createProjectStore({ wsRoot: targets.targetWorkspace }).getProject(id).missingAssets, []);
});

test('Linux 上大小写不同的文件必须分别保留', { skip: process.platform !== 'linux' }, async t => {
  const { cfg, targets, write, asset, version } = fixture(t);
  write('项目/Test.mp4'); version('项目/Test.mp4');
  write('项目/test.mp4'); asset('项目/test.mp4');
  const result = await backupNow(cfg);
  assert.equal(result.backup.projectFiles.total, 2);
  assert.equal((await restoreBackup({ ...cfg, ...targets })).ok, true);
  for (const rel of ['项目/Test.mp4', '项目/test.mp4']) assert.equal(fs.readFileSync(path.join(targets.targetWorkspace, rel), 'utf8'), rel);
});

test('由其他类别收录的引用可正常核对，不单独拓展项目白名单', async t => {
  const { cfg, targets, write, asset } = fixture(t);
  write('记忆/脚本.md');
  asset(process.platform === 'win32' ? '记忆/脚本.MD' : '记忆/脚本.md');
  const result = await backupNow(cfg);
  assert.equal(result.ok, true);
  assert.equal(result.backup.categories.memory.count, 1);
  assert.equal(result.backup.categories.projects.count, 1);
  assert.equal((await runMigrationDrill(cfg)).ok, true);
  assert.equal((await restoreBackup({ ...cfg, ...targets })).projectFiles.missing, 0);
  const partial = await backupNow({ ...cfg, categories: ['projects'] });
  assert.equal(partial.ok, false);
  assert.equal(partial.backup.projectFiles.missing, 1);
  assert.equal(partial.backup.fileCount, 1);
});

test('缺失、禁止、未授权目录、目录链接都不可当作完整项目；排除项目类别时不误报', async t => {
  const { root, cfg, targets, write, asset, version } = fixture(t);
  version('交付/missing.mp4');
  for (const rel of ['交付/auth.json', '交付/.env', '未知/离线.png', '记忆/运行时/日志.txt', '交付/tmp/demo.txt']) {
    write(rel); asset(rel);
  }
  const outside = path.join(root, 'outside');
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside, 'outside.png'), 'outside');
  for (const dir of ['项目', 'workshop-out']) {
    fs.symlinkSync(outside, path.join(cfg.workspaceRoot, dir), 'junction');
    asset(dir + '/outside.png');
  }
  const result = await backupNow(cfg);
  assert.equal(result.ok, false);
  assert.ok(result.warnings.some(w => w.includes('missing.mp4')));
  assert.deepEqual(readSnapshotManifest(cfg).entries.map(e => e.path), ['记忆/项目.json']);
  assert.equal(listSnapshots(cfg.backupRoot)[0].complete, false);
  // 即使源文件之后补齐，快照的恢复和演练仍须根据还原出的项目索引独立判断。
  write('交付/missing.mp4');
  const restored = await restoreBackup({ ...cfg, ...targets });
  assert.equal(restored.ok, false);
  const drill = await runMigrationDrill(cfg);
  assert.equal(drill.countsMatch, true);
  assert.equal(drill.ok, false);
  assert.equal(drill.projectFiles.missing, 8);
  assert.equal(fs.readFileSync(path.join(cfg.backupRoot, 'config.json'), 'utf8').includes('missing.mp4'), false);
  assert.equal((await backupNow({ ...cfg, categories: ['memory'] })).ok, true);
  assert.equal((await runMigrationDrill(cfg)).ok, true);
});

test('索引损坏不能显示完整备份或演练通过', async t => {
  const { cfg, write } = fixture(t);
  write('记忆/项目.json', '{');
  assert.equal((await backupNow(cfg)).ok, false);
  const drill = await runMigrationDrill(cfg);
  assert.equal(drill.ok, false);
  assert.equal(drill.projectFiles.invalidIndex, true);
});

test('版本条目必须是记录，嵌套数组不能当作无文件的版本', async t => {
  const { cfg, write } = fixture(t);
  write('记忆/项目.json', JSON.stringify({ projects: [{ versions: [[]] }] }));
  assert.equal((await backupNow(cfg)).ok, false);
  assert.equal((await runMigrationDrill(cfg)).projectFiles.invalidIndex, true);
});

test('作品仅收允许的项目引用，不收敏感文件和缓存', async t => {
  const { cfg, write, asset } = fixture(t);
  for (const rel of ['作品/.env', '作品/auth.json', '作品/.ssh/文件', '作品/tmp/临时.png', '作品/备份/旧版.mp4']) {
    write(rel); asset(rel);
  }
  const result = await backupNow(cfg);
  assert.equal(result.backup.projectFiles.missing, 5);
  assert.deepEqual(readSnapshotManifest(cfg).entries.map(e => e.path), ['记忆/项目.json']);
});

test('超限文件保留跳过计数，备份和迁移演练都报告缺件', async t => {
  const { cfg, write, version } = fixture(t);
  const file = write('项目/大视频.mp4');
  version('项目/大视频.mp4');
  // 只替换该文件的大小，不在磁盘上制造超限测试文件。
  for (const method of ['statSync', 'lstatSync']) {
    const original = fs[method];
    t.mock.method(fs, method, (fp, ...args) => {
      const stat = original(fp, ...args);
      if (fp === file) stat.size = 101 * 1024 * 1024;
      return stat;
    });
  }
  const result = await backupNow(cfg);
  assert.equal(result.backup.skippedLarge, 1);
  assert.equal(result.ok, false);
  const drill = await runMigrationDrill(cfg);
  assert.equal(drill.ok, false);
  assert.equal(drill.projectFiles.missing, 1);
  assert.equal(drill.skippedLarge, 1);
});

test('已列出的项目文件读取失败时，保留其他数据并报告不完整', async t => {
  const { cfg, write, asset } = fixture(t);
  const file = write('交付/读取失败.pdf');
  asset('交付/读取失败.pdf');
  const read = fs.readFileSync;
  t.mock.method(fs, 'readFileSync', (fp, ...args) => {
    if (fp === file) throw Object.assign(new Error('file unavailable'), { code: 'ENOENT' });
    return read(fp, ...args);
  });
  const result = await backupNow(cfg);
  assert.equal(result.ok, false);
  assert.equal(result.backup.fileCount, 1);
  assert.equal((await runMigrationDrill(cfg)).ok, false);
});

test('数据保障页面展示备份不完整和项目缺件', () => {
  const lines = fs.readFileSync(new URL('../../frontend/src/pages/Guard.tsx', import.meta.url), 'utf8').split('\n');
  assert.ok(lines.some(line => line.includes('!r.ok') && line.includes('备份不完整')));
  assert.ok(lines.some(line => line.includes('s.complete === false') && line.includes('不完整')));
  assert.ok(lines.some(line => line.includes('projectFiles.missing') && line.includes('缺失')));
});
