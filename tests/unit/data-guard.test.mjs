import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  backupNow, restoreBackup, runMigrationDrill, dataGuardStatus, dataUsage, listSnapshots,
  setMirrorDir, readSnapshotManifest, REQUIRED_CATEGORIES,
} from '../../engine/data-guard.mjs';
import { createDataGuardRoutes } from '../../engine/data-guard-api.mjs';

// 2.250.0 数据保障：本地加密增量备份、可选网盘镜像、存储用量、迁移演练；
// 清空目录 → 恢复项目/记忆/会话/偏好/技能/公仔/任务；换机不照搬凭据、设备授权、指纹。

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-guard-'));
  t.after(() => { try { fs.rmSync(root, { recursive: true, force: true }); } catch {} });
  const workspace = path.join(root, 'workspace'), sessions = path.join(root, 'sessions'), agent = path.join(root, 'agent');
  const backupRoot = path.join(root, 'backups'), keyFile = path.join(root, 'keys', 'backup.key'), mirrorDir = path.join(root, 'mirror');
  const write = (base, rel, text) => { const fp = path.join(base, ...rel.split('/')); fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, text); return fp; };
  for (const d of [workspace, sessions, agent]) fs.mkdirSync(d, { recursive: true });
  // 项目（2）
  write(workspace, '记忆/项目.json', JSON.stringify({ projects: [{ id: 'p_demo', name: '项目一' }] }));
  write(workspace, '项目/demo/readme.md', '# 项目说明\n');
  // 记忆（4）
  write(workspace, '记忆.md', '# 固定记忆\n- 记忆一\n');
  write(workspace, '记忆/关系记忆.md', '关系记忆-原始内容');
  write(workspace, '记忆/其它.md', '其它记忆-原始内容');
  write(workspace, '记忆/其它记录.txt', '记忆记录-原始内容');
  write(workspace, '记忆/快照/old.txt', '不应备份的快照');
  write(workspace, '记忆/归档/old.md', '不应备份的归档');
  // 偏好（4）
  write(workspace, '记忆/她眼中的你.json', JSON.stringify({ items: [{ id: 'hv1', text: '偏好一' }] }));
  write(workspace, '记忆/人格定义.json', JSON.stringify({ name: '小语' }));
  write(workspace, '记忆/运行时/黄金事实.json', JSON.stringify({ facts: [] }));
  write(workspace, '宪法.json', JSON.stringify({ version: 1 }));
  // 任务（5，含 agent time-tasks.json）
  write(workspace, '记忆/承诺兑现.json', JSON.stringify({ promises: [{ id: 't1' }] }));
  write(workspace, '记忆/跟进.json', JSON.stringify({ items: [{ id: 'f1' }] }));
  write(workspace, '记忆/长期目标.json', JSON.stringify({ goals: [{ id: 'g1' }] }));
  write(workspace, '记忆/流程/demo.json', JSON.stringify({ steps: ['a'] }));
  write(agent, 'time-tasks.json', JSON.stringify({ tasks: [{ id: 'timer1', at: '09:00' }] }));
  // 技能（2）
  write(workspace, '技能/foo/SKILL.md', '# 技能一\n');
  write(workspace, 'skills/bar/SKILL.md', '# 技能二\n');
  // 公仔（3）
  write(workspace, '.yuanshu/companion.json', JSON.stringify({ dnd: false, history: [], seenAt: 1700000000000 }));
  write(workspace, '.yuanshu/portraits/index.json', JSON.stringify({ active: 'default' }));
  const portraitPng = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('PORTRAIT_BYTES_123456')]);
  write(workspace, '.yuanshu/portraits/img.png', portraitPng);
  // 会话（2）
  write(sessions, 'groupA/s1.jsonl', '{"role":"user","content":"你好 SECRET_CONVERSATION"}\n');
  write(sessions, 'groupB/s2.jsonl', '{"role":"assistant","content":"在的"}\n');
  // 不应备份的凭据/设备授权/指纹（分布在各处）
  write(workspace, '.token', 'SECRET_TOKEN_VALUE_1');
  write(workspace, 'auth.json', '{"key":"SECRET_AUTH_KEY_1"}');
  write(workspace, 'models.json', '{"key":"SECRET_MODELS_KEY_1"}');
  write(workspace, 'models-store.json', '{"key":"SECRET_STORE_KEY_1"}');
  write(workspace, '记忆/运行时/设备令牌.json', '{"devices":[{"id":"d1","tokenHash":"SECRET_DEVICE_TOKEN_HASH"}]}');
  write(workspace, '记忆/运行时/配对日志.log', 'SECRET_PAIR_LOG');
  write(workspace, '记忆/运行时/服务日志.log', 'SECRET_SERVICE_LOG');
  write(workspace, '.yuanshu/device-fingerprint.json', '{"fp":"SECRET_FINGERPRINT_1"}');
  write(agent, 'auth.json', '{"key":"SECRET_AGENT_AUTH"}');
  write(agent, 'models-store.json', '{"key":"SECRET_AGENT_MODELS"}');
  write(agent, 'models.json', '{"key":"SECRET_AGENT_MODELS2"}');
  write(agent, 'settings.json', '{"key":"SECRET_AGENT_SETTINGS"}');
  write(sessions, 'device-tokens.json', '{"devices":[{"tokenHash":"SECRET_SESSION_DEVICE_TOKEN"}]}');
  write(sessions, 'auth.json', '{"key":"SECRET_SESSION_AUTH"}');
  return { root, workspace, sessions, agent, backupRoot, keyFile, mirrorDir, write };
}
function rawContains(dir, needle) {
  const bufNeedle = Buffer.from(needle);
  const scan = d => { for (const ent of fs.readdirSync(d, { withFileTypes: true })) { const fp = path.join(d, ent.name); if (ent.isDirectory()) { if (scan(fp)) return true; } else { try { if (fs.readFileSync(fp).includes(bufNeedle)) return true; } catch {} } } return false; };
  return fs.existsSync(dir) ? scan(dir) : false;
}

test('加密增量备份：七类都进备份，凭据/设备授权/指纹不进；重复备份只新增变化对象', async (t) => {
  const f = fixture(t);
  const r1 = await backupNow({ workspaceRoot: f.workspace, sessionsDir: f.sessions, agentDir: f.agent, backupRoot: f.backupRoot, keyFile: f.keyFile, label: '第一次', now: new Date('2026-12-20T01:00:00Z') });
  assert.equal(r1.ok, true);
  for (const k of REQUIRED_CATEGORIES) assert.ok(r1.backup.categories[k].count >= 1, `备份应包含类别 ${k}`);
  assert.equal(r1.backup.categories.projects.count, 2);
  assert.equal(r1.backup.categories.preferences.count, 4);
  assert.equal(r1.backup.categories.skills.count, 2);
  assert.equal(r1.backup.categories.companion.count, 3);
  assert.equal(r1.backup.categories.tasks.count, 5);
  assert.equal(r1.backup.categories.sessions.count, 2);
  assert.equal(r1.backup.categories.memory.count, 4);
  assert.equal(r1.backup.newObjects, r1.backup.fileCount);
  assert.equal(r1.backup.reusedObjects, 0);
  assert.equal(r1.backup.fileCount, 22);
  // 密文存储：备份目录里搜不到任何明文内容/密钥；manifest 也是加密的
  assert.equal(rawContains(f.backupRoot, 'SECRET_'), false, '备份里不得出现凭据明文');
  assert.equal(rawContains(f.backupRoot, '关系记忆-原始内容'), false, '文件内容必须加密');
  assert.equal(rawContains(f.backupRoot, '{"projects":[{"id":"p_demo"'), false, 'manifest 必须加密');
  assert.equal(fs.existsSync(path.join(f.backupRoot, 'repo.json')), true);
  const manifest = readSnapshotManifest({ backupRoot: f.backupRoot, keyFile: f.keyFile });
  const paths = manifest.entries.map(e => `${e.scope}:${e.path}`);
  for (const expected of ['workspace:记忆/项目.json', '项目/demo/readme.md', 'workspace:记忆.md', 'workspace:记忆/关系记忆.md', 'workspace:记忆/她眼中的你.json', 'workspace:记忆.md', 'sessions:groupA/s1.jsonl', 'agent:time-tasks.json', 'workspace:技能/foo/SKILL.md', 'workspace:skills/bar/SKILL.md', 'workspace:.yuanshu/companion.json', 'workspace:.yuanshu/portraits/img.png', 'workspace:记忆/承诺兑现.json', 'workspace:记忆/流程/demo.json']) {
    assert.ok(paths.some(p => p === expected || p.endsWith(expected)), `manifest 缺少 ${expected}`);
  }
  for (const bad of ['.token', 'auth.json', 'models.json', 'models-store.json', '设备令牌.json', '配对日志.log', 'device-fingerprint.json', 'device-tokens.json', 'service.log', 'settings.json', '快照/old.txt', '归档/old.md', '记忆/运行时/服务日志.log']) {
    assert.equal(paths.some(p => p.includes(bad)), false, `manifest 不应包含 ${bad}`);
  }
  // 第二次没变化：不新增对象、不开新密文、复用全部对象
  const r2 = await backupNow({ workspaceRoot: f.workspace, sessionsDir: f.sessions, agentDir: f.agent, backupRoot: f.backupRoot, keyFile: f.keyFile, now: new Date('2026-12-20T01:01:00Z') });
  assert.equal(r2.backup.newObjects, 0);
  assert.equal(r2.backup.reusedObjects, r1.backup.fileCount);
  assert.equal(r2.backup.bytesAdded, 0);
  assert.equal(r2.backup.fileCount, r1.backup.fileCount);
  const objectCountAfter2 = fs.readdirSync(path.join(f.backupRoot, 'objects'), { recursive: true }).filter(n => String(n).endsWith('.bin')).length;
  // 修改一个、新增一个：只新增这 2 个对象
  f.write(f.workspace, '记忆/关系记忆.md', '关系记忆-修改后的内容');
  f.write(f.workspace, '记忆/新增.md', '新增记忆-HASH-UNIQUE');
  const r3 = await backupNow({ workspaceRoot: f.workspace, sessionsDir: f.sessions, agentDir: f.agent, backupRoot: f.backupRoot, keyFile: f.keyFile, now: new Date('2026-12-20T01:02:00Z') });
  assert.equal(r3.backup.newObjects, 2);
  assert.equal(r3.backup.reusedObjects, r1.backup.fileCount - 1);
  assert.equal(r3.backup.fileCount, r1.backup.fileCount + 1);
  const objectCountAfter3 = fs.readdirSync(path.join(f.backupRoot, 'objects'), { recursive: true }).filter(n => String(n).endsWith('.bin')).length;
  assert.equal(objectCountAfter3, objectCountAfter2 + 2);
  assert.equal(listSnapshots(f.backupRoot).length, 3);
  assert.equal(rawContains(f.backupRoot, '关系记忆-修改后的内容'), false, '新增内容仍为密文');
});

test('可选网盘镜像：只镜像密文对象/快照/索引；密钥文件不进镜像；备份仍可恢复', async (t) => {
  const f = fixture(t);
  await backupNow({ workspaceRoot: f.workspace, sessionsDir: f.sessions, agentDir: f.agent, backupRoot: f.backupRoot, keyFile: f.keyFile });
  const set = setMirrorDir({ backupRoot: f.backupRoot, mirrorDir: f.mirrorDir });
  assert.equal(set.mirrorDir, path.resolve(f.mirrorDir));
  f.write(f.workspace, '记忆/其它.md', '镜像测试-新内容');
  const r = await backupNow({ workspaceRoot: f.workspace, sessionsDir: f.sessions, agentDir: f.agent, backupRoot: f.backupRoot, keyFile: f.keyFile, now: new Date('2026-12-20T01:10:00Z') });
  assert.equal(r.mirror.ok, true);
  assert.ok(r.mirror.copiedObjects >= 1);
  for (const rel of ['repo.json', 'index.json', `snapshots/${r.backup.id}.enc`]) assert.equal(fs.existsSync(path.join(f.mirrorDir, rel)), true, `镜像缺少 ${rel}`);
  assert.equal(rawContains(f.mirrorDir, '镜像测试-新内容'), false, '镜像里不能出现明文');
  assert.equal(rawContains(f.mirrorDir, 'SECRET_'), false);
  const keyHex = fs.readFileSync(f.keyFile, 'utf8').trim();
  assert.equal(rawContains(f.mirrorDir, keyHex), false, '密钥文件/内容不得复制到网盘镜像');
  assert.equal(fs.existsSync(path.join(f.mirrorDir, 'backup.key')), false);
});

test('清空目录后恢复：七类数据回来、内容一致；凭据/设备授权/指纹不照搬；错误口令与非空目标拒绝', async (t) => {
  const f = fixture(t);
  // 另做一份带口令的备份，用来验证错误口令会被拒绝
  const passRoot = path.join(f.root, 'pass-backups');
  await backupNow({ workspaceRoot: f.workspace, sessionsDir: f.sessions, agentDir: f.agent, backupRoot: passRoot, keyFile: f.keyFile, passphrase: 'correct horse battery staple', now: new Date('2026-12-20T02:00:00Z') });
  await assert.rejects(() => restoreBackup({ backupRoot: passRoot, keyFile: f.keyFile, passphrase: 'wrong', snapshotId: null, targetWorkspace: path.join(f.root, 'wrong-ws'), targetSessionsDir: path.join(f.root, 'wrong-s'), targetAgentDir: path.join(f.root, 'wrong-a') }), /口令|密钥/);

  const bak = await backupNow({ workspaceRoot: f.workspace, sessionsDir: f.sessions, agentDir: f.agent, backupRoot: f.backupRoot, keyFile: f.keyFile, label: '清空前', now: new Date('2026-12-20T02:10:00Z') });
  const saved = {
    project: fs.readFileSync(path.join(f.workspace, '记忆', '项目.json'), 'utf8'),
    memory: fs.readFileSync(path.join(f.workspace, '记忆', '关系记忆.md'), 'utf8'),
    pref: fs.readFileSync(path.join(f.workspace, '记忆', '她眼中的你.json'), 'utf8'),
    skill: fs.readFileSync(path.join(f.workspace, '技能', 'foo', 'SKILL.md'), 'utf8'),
    companion: fs.readFileSync(path.join(f.workspace, '.yuanshu', 'companion.json'), 'utf8'),
    portrait: fs.readFileSync(path.join(f.workspace, '.yuanshu', 'portraits', 'img.png')),
    tasks: fs.readFileSync(path.join(f.agent, 'time-tasks.json'), 'utf8'),
    session: fs.readFileSync(path.join(f.sessions, 'groupA', 's1.jsonl'), 'utf8'),
  };
  // 清空三个目录
  for (const d of [f.workspace, f.sessions, f.agent]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
  const res = await restoreBackup({ backupRoot: f.backupRoot, keyFile: f.keyFile, snapshotId: bak.backup.id, targetWorkspace: f.workspace, targetSessionsDir: f.sessions, targetAgentDir: f.agent });
  assert.equal(res.ok, true);
  assert.equal(res.snapshotId, bak.backup.id);
  assert.equal(res.restoredFiles, bak.backup.fileCount);
  assert.deepEqual(res.categories, Object.fromEntries(Object.entries(bak.backup.categories).map(([k, v]) => [k, v.count])));
  assert.equal(res.verifiedHashes, bak.backup.fileCount);
  assert.equal(fs.readFileSync(path.join(f.workspace, '记忆', '项目.json'), 'utf8'), saved.project);
  assert.equal(fs.readFileSync(path.join(f.workspace, '记忆', '关系记忆.md'), 'utf8'), saved.memory);
  assert.equal(fs.readFileSync(path.join(f.workspace, '记忆', '她眼中的你.json'), 'utf8'), saved.pref);
  assert.equal(fs.readFileSync(path.join(f.workspace, '技能', 'foo', 'SKILL.md'), 'utf8'), saved.skill);
  assert.equal(fs.readFileSync(path.join(f.workspace, '.yuanshu', 'companion.json'), 'utf8'), saved.companion);
  assert.deepEqual(fs.readFileSync(path.join(f.workspace, '.yuanshu', 'portraits', 'img.png')), saved.portrait);
  assert.equal(fs.readFileSync(path.join(f.agent, 'time-tasks.json'), 'utf8'), saved.tasks);
  assert.equal(fs.readFileSync(path.join(f.sessions, 'groupA', 's1.jsonl'), 'utf8'), saved.session);
  // 拒绝恢复的东西一个都没出现
  for (const rel of ['.token', 'auth.json', 'models.json', 'models-store.json', '记忆/运行时/设备令牌.json', '记忆/运行时/配对日志.log', '.yuanshu/device-fingerprint.json', '记忆/运行时/服务日志.log']) assert.equal(fs.existsSync(path.join(f.workspace, ...rel.split('/'))), false, `${rel} 不应被恢复`);
  for (const rel of ['device-tokens.json', 'auth.json']) assert.equal(fs.existsSync(path.join(f.sessions, rel)), false, `sessions/${rel} 不应被恢复`);
  for (const rel of ['auth.json', 'models.json', 'models-store.json', 'settings.json']) assert.equal(fs.existsSync(path.join(f.agent, rel)), false, `agent/${rel} 不应被恢复`);
  assert.equal(res.checks.credentialsCopied, false);
  assert.equal(res.checks.deviceAuthorizationCopied, false);
  assert.equal(res.checks.fingerprintCopied, false);
  assert.equal(res.checks.skippedForbidden, 0);
  assert.equal(res.checks.verifiedAbsent.length, 0);
  // 非空目标默认拒绝，避免覆盖现有数据
  await assert.rejects(() => restoreBackup({ backupRoot: f.backupRoot, keyFile: f.keyFile, snapshotId: bak.backup.id, targetWorkspace: f.workspace, targetSessionsDir: f.sessions, targetAgentDir: f.agent }), err => err.status === 409);
});

test('迁移演练：恢复到全新空目录，七类计数与完整性一致，换机不照搬检查通过，临时目录清理', async (t) => {
  const f = fixture(t);
  const bak = await backupNow({ workspaceRoot: f.workspace, sessionsDir: f.sessions, agentDir: f.agent, backupRoot: f.backupRoot, keyFile: f.keyFile, now: new Date('2026-12-20T03:00:00Z') });
  const drill = await runMigrationDrill({ backupRoot: f.backupRoot, keyFile: f.keyFile, snapshotId: bak.backup.id, now: new Date('2026-12-20T03:05:00Z') });
  assert.equal(drill.ok, true);
  assert.equal(drill.snapshotId, bak.backup.id);
  assert.deepEqual(drill.missingCategories, []);
  assert.equal(drill.expectedCategories.length, 7);
  assert.equal(drill.countsMatch, true);
  assert.equal(drill.integrityOk, true);
  assert.equal(drill.restoredFiles, bak.backup.fileCount);
  assert.equal(drill.verifiedHashes, bak.backup.fileCount);
  assert.deepEqual(drill.categories, Object.fromEntries(Object.entries(bak.backup.categories).map(([k, v]) => [k, v.count])));
  assert.equal(drill.checks.credentialsCopied, false);
  assert.equal(drill.checks.deviceAuthorizationCopied, false);
  assert.equal(drill.checks.fingerprintCopied, false);
  assert.equal(drill.checks.zeroForbidden, true);
  assert.equal(drill.checks.noCredentialCopied, true);
  assert.equal(drill.checks.noDeviceAuthCopied, true);
  assert.equal(drill.checks.noFingerprintCopied, true);
  assert.equal(drill.tempCleaned, true);
  // 状态里能看到最近一次演练与快照
  const st = dataGuardStatus({ workspaceRoot: f.workspace, sessionsDir: f.sessions, agentDir: f.agent, backupRoot: f.backupRoot, keyFile: f.keyFile });
  assert.equal(st.repo.exists, true);
  assert.equal(st.repo.algorithm, 'aes-256-gcm');
  assert.equal(st.repo.kdf, 'scrypt');
  assert.equal(st.snapshots.length, 1);
  assert.equal(st.lastDrill.ok, true);
  assert.equal(st.lastDrill.snapshotId, bak.backup.id);
  assert.equal(st.usage.categories.length, 7);
  const mem = st.usage.categories.find(c => c.key === 'memory');
  assert.equal(mem.files, 4);
  assert.ok(mem.bytes > 0);
  assert.ok(st.usage.backup.bytes > 0);
  assert.ok(st.paths.backupRoot.endsWith('backups'));
  assert.equal(rawContains(f.backupRoot, 'SECRET_'), false);
});

test('API 路由：仅主机可操作；状态/备份/演练/镜像设置走通', async (t) => {
  const f = fixture(t);
  const routes = createDataGuardRoutes({
    wsRoot: f.workspace, sessionsDir: f.sessions, agentDir: f.agent, backupRoot: f.backupRoot, keyFile: f.keyFile,
    json: (res, status, body) => { res.status = status; res.body = body; }, readBody: async req => req.body || {},
    actorOf: req => ({ kind: req.actor || 'host', id: req.actor === 'host' || !req.actor ? 'host' : 'd_x', name: 'x' }),
  });
  async function call(method, pathname, body = {}, actor = 'host') {
    for (const [m, pattern, handler] of routes) {
      if (m !== method) continue;
      const match = typeof pattern === 'string' ? (pattern === pathname ? [] : null) : pattern.exec(pathname);
      if (!match) continue;
      const res = {};
      await handler(res, { body, actor }, { searchParams: new URLSearchParams() }, match);
      return { status: res.status, body: res.body };
    }
    throw new Error(`no route ${method} ${pathname}`);
  }
  let r = await call('GET', '/api/data-guard/status');
  assert.equal(r.status, 200);
  assert.equal(r.body.repo.exists, false);
  assert.equal(r.body.usage.categories.find(c => c.key === 'projects').files, 2);
  r = await call('POST', '/api/data-guard/backup', { label: 'API 备份', categories: ['projects', 'preferences', 'companion', 'tasks'] });
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
  assert.ok(r.body.backup.categories.projects.count >= 1);
  assert.equal(r.body.backup.categories.memory.count, 0);
  r = await call('POST', '/api/data-guard/drill', {});
  assert.equal(r.status, 200);
  assert.equal(r.body.drill.ok, true);
  assert.equal(r.body.drill.countsMatch, true);
  r = await call('POST', '/api/data-guard/settings', { mirrorDir: f.mirrorDir });
  assert.equal(r.status, 200);
  assert.equal(r.body.settings.mirrorDir, path.resolve(f.mirrorDir));
  r = await call('GET', '/api/data-guard/status', {}, 'device');
  assert.equal(r.status, 403);
  r = await call('POST', '/api/data-guard/backup', {}, 'device');
  assert.equal(r.status, 403);
});

test('接线契约：服务端路由、数据保障页、导航入口与加密/排除标识存在', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const server = read('../../server.mjs');
  for (const s of ['createDataGuardRoutes', 'API_ROUTES.push(...createDataGuardRoutes(', 'YUANSHU_BACKUP_DIR', 'yuanshu", "backups"']) assert.ok(server.includes(s), s);
  const api = read('../../engine/data-guard-api.mjs');
  for (const s of ['/api/data-guard/status', '/api/data-guard/backup', '/api/data-guard/drill', '/api/data-guard/settings']) assert.ok(api.includes(s), s);
  const eng = read('../../engine/data-guard.mjs');
  for (const s of ['aes-256-gcm', 'scrypt', 'FORBIDDEN_NAME', '设备令牌', '指纹', 'dataUsage', 'runMigrationDrill', 'mirrorRepo']) assert.ok(eng.includes(s), s);
  const ui = read('../../frontend/src/pages/Guard.tsx');
  for (const s of ['数据保障', '立即增量备份', '迁移演练', '存储用量', '可选网盘', '凭据', '设备授权', '指纹', '空目录']) assert.ok(ui.includes(s), s);
  const nav = read('../../frontend/src/nav.ts');
  assert.ok(nav.includes("guard: '数据保障'") && nav.includes("'guard'"));
  const client = read('../../frontend/src/api.ts');
  assert.ok(client.includes('export const DataGuardApi') && client.includes('/api/data-guard'));
});
