import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createProjectStore } from '../../engine/project-workspace.mjs';
import { createProjectRoutes } from '../../engine/project-api.mjs';

// 2026-12-18（2.246.0）：项目工作空间——项目 ID 关联会话/目标/资产/版本/决定/下一步/反馈；
// 一个月前的任务可重建 brief；缺失素材明确列出；两个同名项目互不混用。

function fixture(t, { now = '2026-11-18T09:00:00Z', sessions = {}, goals = [] } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-project-'));
  t.after(() => { try { fs.rmSync(root, { recursive: true, force: true }); } catch {} });
  const sessionMap = new Map(Object.entries(sessions));
  let nowValue = now;
  const store = createProjectStore({
    wsRoot: root, now: () => new Date(nowValue),
    sessionResolver: id => sessionMap.get(id) || null,
    goalReader: () => goals,
  });
  const write = rel => { const fp = path.join(root, ...rel.split('/')); fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, 'x'); };
  return { root, store, write, setNow: v => { nowValue = v; }, sessionMap };
}

test('同名项目按 ID 隔离：各自的版本、反馈、决定互不混用；不能用名字取项目', (t) => {
  const f = fixture(t);
  const p1 = f.store.createProject({ name: '崆峒山宣传片', description: '项目一' });
  const p2 = f.store.createProject({ name: '崆峒山宣传片', description: '项目二' });
  assert.notEqual(p1.id, p2.id);
  f.store.addItem(p1.id, 'version', { label: '第一版', assetPath: '交付/片A-v1.mp4' });
  f.store.addItem(p2.id, 'version', { label: '第二版', assetPath: '交付/片B-v2.mp4' });
  f.store.addItem(p1.id, 'decision', { text: '保留项目一的版本', status: 'chosen' });
  f.store.addItem(p2.id, 'decision', { text: '保留项目二的版本', status: 'chosen' });

  const d1 = f.store.getProject(p1.id), d2 = f.store.getProject(p2.id);
  assert.equal(d1.versions.length, 1); assert.equal(d1.versions[0].assetPath, '交付/片A-v1.mp4');
  assert.equal(d2.versions.length, 1); assert.equal(d2.versions[0].assetPath, '交付/片B-v2.mp4');
  assert.equal(d1.decisions[0].text, '保留项目一的版本');
  assert.equal(d2.decisions[0].text, '保留项目二的版本');
  assert.equal(f.store.getProject('崆峒山宣传片'), null, '不能按名字取项目');
  const list = f.store.listProjects();
  assert.equal(list.length, 2);
  assert.deepEqual(new Set(list.map(x => x.id)), new Set([p1.id, p2.id]));
});

test('一个月前的项目：brief 重建任务、当前保留版本、上次反馈（含时间点）、待办、缺失素材', (t) => {
  const f = fixture(t, {
    now: '2026-11-18T09:00:00Z',
    sessions: {
      's-old': { id: 's-old', name: '崆峒山宣传片 · 第三版', updatedAt: '2026-11-18T08:30:00Z', createdAt: '2026-11-01T08:00:00Z', preview: '把开场节奏改慢，重出第四版' },
    },
    goals: [{ id: 'g1', title: '崆峒山宣传片', status: 'active', insights: [
      { id: 'i1', status: 'pending', at: '2026-11-18T07:00:00Z', problem: '开场节奏要不要再慢一点' },
      { id: 'i2', status: 'chosen', at: '2026-11-10T07:00:00Z', problem: '已处理' },
    ] }],
  });
  f.write('交付/崆峒山宣传片-v3.mp4');
  f.write('交付/崆峒山宣传片-v4.mp4');
  const p = f.store.createProject({ name: '崆峒山宣传片', description: '崆峒山文旅宣传片' });
  f.store.addItem(p.id, 'session', { id: 's-old' });
  f.store.addItem(p.id, 'goal', { id: 'g1' });
  const v3 = f.store.addItem(p.id, 'version', { label: '第三版', assetPath: '交付/崆峒山宣传片-v3.mp4', note: '当前确认版' }).versions[0];
  f.store.addItem(p.id, 'version', { label: '第四版', assetPath: '交付/崆峒山宣传片-v4.mp4', note: '待确认' });
  f.store.addItem(p.id, 'feedback', { text: '开场节奏慢', versionId: v3.id, timepoint: '00:12' });
  f.store.addItem(p.id, 'nextStep', { text: '把开场节奏改慢，重出第四版' });
  f.store.addItem(p.id, 'decision', { text: '保留第三版', status: 'chosen' });
  f.store.addItem(p.id, 'asset', { path: '生成物/参考图-缺失.png', name: '缺失参考图' });
  f.store.updateProject(p.id, { currentVersionId: v3.id });

  f.setNow('2026-12-18T09:00:00Z');
  const d = f.store.getProject(p.id);
  assert.equal(d.currentVersion.label, '第三版');
  assert.equal(d.currentVersion.exists, true);
  assert.equal(d.versions.length, 2, '第四版仍可追溯');
  assert.equal(d.versions.find(v => v.label === '第四版').exists, true);
  assert.equal(d.latestFeedback.text, '开场节奏慢');
  assert.equal(d.latestFeedback.timepoint, '00:12');
  assert.equal(d.latestFeedback.versionLabel, '第三版');
  assert.equal(d.latestSession.id, 's-old');
  assert.equal(d.brief.daysSinceUpdate, 30);
  assert.equal(d.goals[0].pendingCount, 1);
  assert.equal(d.missingAssets.length, 1);
  assert.equal(d.missingAssets[0].path, '生成物/参考图-缺失.png');

  const prompt = d.brief.resumePrompt;
  for (const needle of ['崆峒山宣传片', '第三版', '开场节奏慢', '00:12', '把开场节奏改慢，重出第四版', '保留第三版', '开场节奏要不要再慢一点', '生成物/参考图-缺失.png', '缺失素材', '约 30 天', '崆峒山宣传片 · 第三版']) {
    assert.ok(prompt.includes(needle), `brief 应包含 ${needle}`);
  }
  // 创建一个月后仍能重建同一份上下文；素材补齐后缺失项自动消失
  f.write('生成物/参考图-缺失.png');
  const after = f.store.getProject(p.id);
  assert.equal(after.missingAssets.length, 0);
  assert.ok(!after.brief.resumePrompt.includes('缺失素材（需要伙伴补充/确认，不要编造）：'));
});

test('版本可追溯：切换当前版本不清旧版；带反馈的版本不能删；删反馈后可删并清当前', (t) => {
  const f = fixture(t);
  f.write('交付/v3.mp4'); f.write('交付/v4.mp4');
  const p = f.store.createProject({ name: '宣传片' });
  const v3 = f.store.addItem(p.id, 'version', { label: '第三版', assetPath: '交付/v3.mp4' }).versions[0];
  const v4 = f.store.addItem(p.id, 'version', { label: '第四版', assetPath: '交付/v4.mp4' }).versions[0];
  const fb = f.store.addItem(p.id, 'feedback', { text: '第四版开头还是慢', versionId: v4.id, timepoint: '00:05' }).feedback[0];
  f.store.updateProject(p.id, { currentVersionId: v3.id });
  let d = f.store.getProject(p.id);
  assert.equal(d.currentVersionId, v3.id);
  assert.equal(d.versions.length, 2, '确认第三版后第四版仍保留');
  assert.throws(() => f.store.removeItem(p.id, 'version', v4.id), /反馈/);
  d = f.store.removeItem(p.id, 'feedback', fb.id);
  assert.equal(d.versions.length, 2);
  d = f.store.updateProject(p.id, { currentVersionId: v4.id });
  assert.equal(d.currentVersionId, v4.id);
  d = f.store.removeItem(p.id, 'version', v4.id);
  assert.equal(d.currentVersionId, '', '删除当前版本后清空当前标记');
  assert.equal(d.versions.length, 1);
});

test('校验与并发：越权路径、悬空引用、rev 冲突、重复关联、空名称都拒绝/去重', (t) => {
  const f = fixture(t, { sessions: { s1: { id: 's1', name: '会话一', updatedAt: '2026-11-18T00:00:00Z' } }, goals: [{ id: 'g1', title: '目标一', status: 'active', insights: [] }] });
  assert.throws(() => f.store.createProject({ name: '   ' }), /项目名/);
  const p = f.store.createProject({ name: '项目' });
  assert.throws(() => f.store.addItem(p.id, 'asset', { path: '../secret.txt' }), /相对路径|\.\./);
  assert.throws(() => f.store.addItem(p.id, 'asset', { path: 'C:/Windows/win.ini' }), /相对路径/);
  assert.throws(() => f.store.addItem(p.id, 'asset', { path: '/etc/passwd' }), /相对路径/);
  assert.throws(() => f.store.addItem(p.id, 'feedback', { text: 'x', versionId: 'v_nope' }), /版本不存在/);
  assert.throws(() => f.store.addItem(p.id, 'session', { id: 's-missing' }), /会话不存在/);
  assert.throws(() => f.store.addItem(p.id, 'goal', { id: 'g-missing' }), /目标不存在/);
  assert.throws(() => f.store.addItem(p.id, 'nope', {}), /不支持/);
  // 重复关联同一会话只保留一条
  const s1 = f.store.addItem(p.id, 'session', { id: 's1' });
  const s2 = f.store.addItem(p.id, 'session', { id: 's1' });
  assert.equal(s2.sessions.length, 1);
  // rev 乐观并发
  const rev = s2.rev;
  const updated = f.store.updateProject(p.id, { description: '新说明', rev });
  assert.equal(updated.description, '新说明');
  assert.throws(() => f.store.updateProject(p.id, { description: '旧客户端', rev }), err => err.status === 409);
  // 当前版本必须存在
  assert.throws(() => f.store.updateProject(p.id, { currentVersionId: 'v_nope' }), /版本不存在/);
  // 缺失引用在详情中明确列出（会话/目标被外部删除后）
  f.sessionMap.delete('s1');
  const d = f.store.getProject(p.id);
  assert.equal(d.missingRefs.sessions.includes('s1'), true);
  assert.equal(d.latestSession, null);
});

test('API 路由：创建/列表/详情/条目增改删走通，错误返回 4xx', async (t) => {
  const f = fixture(t, { sessions: { s1: { id: 's1', name: '会话一', updatedAt: '2026-11-18T00:00:00Z' } } });
  const routes = createProjectRoutes({
    wsRoot: f.root, json: (res, status, body) => { res.status = status; res.body = body; },
    readBody: async req => req.body || {},
    sessionResolver: id => f.sessionMap.get(id) || null, goalReader: () => [],
  });
  async function call(method, pathname, body = {}) {
    for (const [m, pattern, handler] of routes) {
      if (m !== method) continue;
      let match = null;
      if (typeof pattern === 'string') { if (pattern === pathname) match = []; }
      else { match = pattern.exec(pathname); }
      if (!match) continue;
      const res = {};
      await handler(res, { body }, {}, match);
      return { status: res.status, body: res.body };
    }
    throw new Error(`no route ${method} ${pathname}`);
  }
  let r = await call('POST', '/api/projects', { name: 'API 项目' });
  assert.equal(r.status, 200);
  const id = r.body.project.id;
  r = await call('GET', '/api/projects');
  assert.equal(r.body.projects.length, 1);
  r = await call('GET', `/api/projects/${id}`);
  assert.equal(r.body.project.id, id);
  r = await call('POST', `/api/projects/${id}/items`, { type: 'session', id: 's1' });
  assert.equal(r.body.project.sessions.length, 1);
  r = await call('POST', `/api/projects/${id}/items`, { type: 'nextStep', text: '下一步一' });
  const stepId = r.body.project.nextSteps[0].id;
  r = await call('PATCH', `/api/projects/${id}/items/${stepId}`, { type: 'nextStep', done: true });
  assert.equal(r.body.project.nextSteps[0].done, true);
  r = await call('DELETE', `/api/projects/${id}/items/${stepId}`, { type: 'nextStep' });
  assert.equal(r.body.project.nextSteps.length, 0);
  r = await call('PATCH', `/api/projects/${id}`, { currentVersionId: 'v_nope' });
  assert.equal(r.status, 400);
  r = await call('GET', '/api/projects/p_missing');
  assert.equal(r.status, 404);
});
