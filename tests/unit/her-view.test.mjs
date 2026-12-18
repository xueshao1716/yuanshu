import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  readHerView, addHerViewItem, updateHerViewItem, deleteHerViewItem, herViewSection,
  importHerViewCandidates, importLegacyHerView, legacyHerViewCandidates,
  isHerViewSuppressed, suppressedHerViewTexts, HER_VIEW_PRIORITY_NOTICE,
} from '../../engine/her-view.mjs';
import { buildYuanshuSections } from '../../engine/yuanshu-prompt.mjs';
import { createHerViewRoutes } from '../../engine/her-view-api.mjs';

// 2026-12-18（2.247.0）「她眼中的你」：来源/纠正/停用/删除；改后下一轮用新值；
// 停用或删除后不再注入、不从旧摘要自动恢复；本轮明确指令优先。

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-herview-'));
  t.after(() => { try { fs.rmSync(root, { recursive: true, force: true }); } catch {} });
  const now = new Date('2026-12-18T10:00:00Z');
  return { root, now };
}

test('新增带来源；下一轮注入包含新值并声明本轮明确要求优先', (t) => {
  const { root } = fixture(t);
  const added = addHerViewItem(root, {
    text: '做视频时开场节奏要慢一点', category: '内容偏好',
    source: { type: 'conversation', label: '对话', sessionName: '崆峒山宣传片', sessionId: 's1', quote: '开场节奏慢', at: '2026-11-18T09:00:00Z' },
  }, { now: new Date('2026-12-18T10:00:00Z') });
  assert.equal(added.ok, true);
  const read = readHerView(root);
  assert.equal(read.items.length, 1);
  assert.equal(read.items[0].source.sessionName, '崆峒山宣传片');
  assert.equal(read.items[0].source.quote, '开场节奏慢');
  assert.equal(read.items[0].enabled, true);

  const section = herViewSection(root);
  assert.ok(section.includes('做视频时开场节奏要慢一点'));
  assert.ok(section.includes('她眼中的你'));
  assert.ok(section.includes(HER_VIEW_PRIORITY_NOTICE));
  assert.ok(HER_VIEW_PRIORITY_NOTICE.includes('本轮伙伴明确说出的要求/临时调整优先'));
  // 进入系统提示的稳定记忆段
  const sections = buildYuanshuSections({ message: '继续做崆峒山宣传片', herView: section });
  assert.ok(sections.memoryStable.includes('她眼中的你'));
  assert.ok(sections.memoryStable.includes('做视频时开场节奏要慢一点'));
  assert.ok(sections.memoryStable.includes('本轮伙伴明确说出的要求/临时调整优先'));
});

test('纠正：文本改后下一轮只注入新值，保留原来源与修订记录', (t) => {
  const { root } = fixture(t);
  const a = addHerViewItem(root, { text: '开场节奏要慢一点', category: '内容偏好', source: { type: 'conversation', label: '对话', sessionName: '崆峒山', quote: '慢点', at: '2026-11-18T09:00:00Z' } }, { now: new Date('2026-12-18T10:00:00Z') });
  const id = a.item.id;
  const before = herViewSection(root);
  const u = updateHerViewItem(root, id, { text: '开场节奏要快一点' }, { now: new Date('2026-12-18T11:00:00Z') });
  assert.equal(u.item.text, '开场节奏要快一点');
  assert.equal(u.item.source.sessionName, '崆峒山', '来源不被纠正覆盖');
  assert.equal(u.item.correctedAt, '2026-12-18T11:00:00.000Z');
  assert.equal(u.item.corrections.at(-1).from, '开场节奏要慢一点');
  const after = herViewSection(root);
  assert.ok(!after.includes('开场节奏要慢一点'), '旧值不再注入');
  assert.ok(after.includes('开场节奏要快一点'), '新值进入下一轮注入');
  assert.notEqual(before, after);
  // 旧摘要/旧对话里若仍有旧值，会被压制；自动导入也不会把旧值重新加回来
  assert.equal(isHerViewSuppressed(root, '开场节奏要慢一点'), true);
  assert.equal(isHerViewSuppressed(root, '## 内容偏好\n- 开场节奏要慢一点（2026-11-18）'), true);
  assert.equal(isHerViewSuppressed(root, '开场节奏要快一点'), false);
  const imp = importHerViewCandidates(root, [{ text: '开场节奏要慢一点', category: '内容偏好' }]);
  assert.equal(imp.added, 0);
  assert.equal(imp.skipped.suppressed, 1);
});

test('停用：不再注入且旧摘要同文被压制；启用后恢复注入', (t) => {
  const { root } = fixture(t);
  const text = '晚上不要主动给我发消息';
  const a = addHerViewItem(root, { text, category: '沟通' });
  assert.ok(herViewSection(root).includes(text));
  updateHerViewItem(root, a.item.id, { enabled: false });
  assert.ok(!herViewSection(root).includes(text), '停用后不注入');
  assert.equal(isHerViewSuppressed(root, text), true);
  assert.ok(suppressedHerViewTexts(root).includes(text.toLowerCase()));
  assert.equal(readHerView(root).disabledCount, 1);
  // 旧摘要里的同样文字也被压制（不是只靠 herViewSection）
  assert.equal(isHerViewSuppressed(root, `## 沟通\n- ${text}（2026-11-01）`), true);
  updateHerViewItem(root, a.item.id, { enabled: true });
  assert.ok(herViewSection(root).includes(text), '重新启用后恢复注入');
  assert.equal(isHerViewSuppressed(root, text), false);
});

test('删除：留 tombstone，不再注入；自动/旧摘要导入不会恢复，手动重加才可以', (t) => {
  const { root } = fixture(t);
  const text = '汇报时不要用大段表格';
  const a = addHerViewItem(root, { text, category: '沟通' });
  const del = deleteHerViewItem(root, a.item.id, { now: new Date('2026-12-18T12:00:00Z') });
  assert.equal(del.ok, true);
  assert.equal(readHerView(root).items.length, 0);
  assert.equal(readHerView(root).deletedCount, 1);
  assert.equal(herViewSection(root), '');
  assert.equal(isHerViewSuppressed(root, text), true);
  // 自动导入：被 tombstone 拦住
  const imp = importHerViewCandidates(root, [
    { text, category: '沟通', source: { type: 'summary', label: '旧摘要' } },
    { text: '汇报要带一页结论', category: '沟通', source: { type: 'summary', label: '旧摘要' } },
  ]);
  assert.equal(imp.added, 1);
  assert.equal(imp.skipped.tombstoned, 1);
  const items = readHerView(root).items;
  assert.equal(items.length, 1);
  assert.equal(items[0].text, '汇报要带一页结论');
  assert.ok(!herViewSection(root).includes(text), '被删除的条目不因自动导入恢复');
  // 再次自动导入同文：重复跳过
  const again = importHerViewCandidates(root, [{ text: '汇报要带一页结论', category: '沟通' }]);
  assert.equal(again.added, 0);
  assert.equal(again.skipped.duplicate, 1);
  // 伙伴显式重新添加（手动）才允许恢复
  const manual = addHerViewItem(root, { text, category: '沟通', source: { type: 'manual', label: '我重新加上' } });
  assert.equal(manual.ok, true);
  assert.ok(herViewSection(root).includes(text));
});

test('从旧记忆摘要导入：带来源；再导入不重复；删掉后导入不恢复', (t) => {
  const { root } = fixture(t);
  fs.mkdirSync(path.join(root, '记忆'), { recursive: true });
  fs.writeFileSync(path.join(root, '记忆', '关系记忆.md'), '# 关系记忆\n\n## 称呼\n- 喜欢被叫小语（2026-11-01）\n- 做视频偏好慢开场（2026-11-18）\n\n## 雷区\n- 别催我（2026-10-09）\n');
  fs.writeFileSync(path.join(root, '记忆', '纠正记忆.md'), '# 纠正\n\n### 2026-11-20 10:00\n- 触发: 汇报\n- 纠正: 汇报先给结论，不要大段表格\n');
  const candidates = legacyHerViewCandidates(root);
  assert.equal(candidates.length, 4);
  assert.ok(candidates.some(c => c.text === '喜欢被叫小语' && c.source.file === '记忆/关系记忆.md' && c.source.label.includes('称呼')));
  assert.ok(candidates.some(c => c.text === '汇报先给结论，不要大段表格' && c.category === '纠正'));
  const first = importLegacyHerView(root, { now: new Date('2026-12-18T13:00:00Z') });
  assert.equal(first.added, 4);
  const again = importLegacyHerView(root);
  assert.equal(again.added, 0);
  assert.equal(again.skipped.duplicate, 4);
  const item = readHerView(root).items.find(x => x.text === '喜欢被叫小语');
  deleteHerViewItem(root, item.id);
  const third = importLegacyHerView(root);
  assert.equal(third.added, 0);
  assert.equal(third.skipped.tombstoned, 1);
  assert.ok(!readHerView(root).items.some(x => x.text === '喜欢被叫小语'));
});

test('校验与 API 路由：空文本/重复/未知 id 报错；路由增改删跑通', async (t) => {
  const { root } = fixture(t);
  assert.throws(() => addHerViewItem(root, { text: ' ' }), /至少 2 个字/);
  const a = addHerViewItem(root, { text: '说话简洁一点', category: '沟通' });
  assert.throws(() => addHerViewItem(root, { text: '说话简洁一点' }), err => err.status === 409);
  assert.throws(() => updateHerViewItem(root, 'hv_missing', { text: 'x1' }), err => err.status === 404);
  assert.throws(() => deleteHerViewItem(root, 'hv_missing'), err => err.status === 404);

  const routes = createHerViewRoutes({
    wsRoot: root, json: (res, status, body) => { res.status = status; res.body = body; },
    readBody: async req => req.body || {}, now: () => new Date('2026-12-18T14:00:00Z'),
  });
  async function call(method, pathname, body = {}) {
    for (const [m, pattern, handler] of routes) {
      if (m !== method) continue;
      const match = typeof pattern === 'string' ? (pattern === pathname ? [] : null) : pattern.exec(pathname);
      if (!match) continue;
      const res = {};
      await handler(res, { body }, {}, match);
      return { status: res.status, body: res.body };
    }
    throw new Error(`no route ${method} ${pathname}`);
  }
  let r = await call('GET', '/api/you-in-my-eyes');
  assert.equal(r.status, 200);
  r = await call('POST', '/api/you-in-my-eyes', { text: '写文档用中文', category: '内容偏好', source: '对话测试' });
  assert.equal(r.status, 200);
  const id = r.body.item.id;
  r = await call('PATCH', `/api/you-in-my-eyes/${id}`, { enabled: false });
  assert.equal(r.body.item.enabled, false);
  r = await call('PATCH', `/api/you-in-my-eyes/${id}`, { text: '写文档用中文，少用英文缩写' });
  assert.equal(r.body.item.text, '写文档用中文，少用英文缩写');
  r = await call('DELETE', `/api/you-in-my-eyes/${id}`);
  assert.equal(r.status, 200);
  r = await call('GET', '/api/you-in-my-eyes');
  assert.equal(r.body.items.some(x => x.id === id), false);
  assert.equal(r.body.deletedCount >= 1, true);
});

test('接线契约：服务端/前端/提示词/记忆过滤都接上「她眼中的你」', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const server = read('../../server.mjs');
  assert.ok(server.includes('createHerViewRoutes') && server.includes('API_ROUTES.push(...createHerViewRoutes('));
  const api = read('../../engine/her-view-api.mjs');
  for (const p of ['/api/you-in-my-eyes', 'import-legacy']) assert.ok(api.includes(p), p);
  const seam = read('../../engine/yuanshu-seams.mjs');
  assert.ok(seam.includes('herViewSection') && seam.includes('herView'));
  const prompt = read('../../engine/yuanshu-prompt.mjs');
  assert.ok(prompt.includes('herView = ""') && prompt.includes('if (her) memParts.push(her)'));
  const loader = read('../../engine/context-loader.mjs');
  assert.ok(loader.includes('herViewSection') && loader.includes('suppressedHerViewTexts'));
  const front = read('../../frontend/src/soul/HerView.tsx');
  for (const t of ['来源：', '纠正', '停用', '启用', '删除', '从旧记忆摘要导入', '本轮你明确说出的要求优先']) assert.ok(front.includes(t), t);
  const soul = read('../../frontend/src/pages/Soul.tsx');
  assert.ok(soul.includes('HerView') && soul.includes("id==='herview'?<HerView/>"));
  const overview = read('../../frontend/src/soul/Overview.tsx');
  assert.ok(overview.includes("['herview','她眼中的你'"));
  const client = read('../../frontend/src/api.ts');
  assert.ok(client.includes('export const HerViewApi') && client.includes('/api/you-in-my-eyes'));
});
