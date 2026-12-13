import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { listCapabilities, describeCapability, capabilitySummaryLine, formatCapabilityList, executeCapabilityInfo, CAPABILITY_INFO_TOOL } from '../../engine/capability-info.mjs';

// 2026-12-13：能力自省（借鉴 DSH 0.3.0 的"@ 引用插件"）。
// 目标：模型能查"我有什么"——技能/插件/MCP，带版本、位置、启用状态；且不依赖服务端初始化。

const deps = {
  listSkills: () => [
    { name: 'frontend-motion-defaults', description: '前端动效默认值，动画时长与缓动统一口径，避免各页面各写一套', sourceLabel: '自建 · 本地', path: 'D:/ws/技能/x/SKILL.md' },
    { name: 'office', description: 'Word/PPT/Excel', sourceLabel: '内置 · 只读', path: 'assets/office' },
  ],
  listPlugins: () => [
    { id: 'p1', name: 'timeline', version: '1.2.0', enabled: true, exists: true, description: '任务时间线' },
    { id: 'p2', name: 'old-plugin', version: '0.1.0', enabled: false, exists: true },
  ],
  loadMcpConfig: () => ({ servers: [{ name: 'earshot', url: 'http://x', connected: true }, { name: 'windows-mcp', cmd: 'uvx', connected: false }] }),
};

test('list：三类都返回，计数正确', async () => {
  const r = await listCapabilities({ wsRoot: 'D:/ws', deps });
  assert.equal(r.ok, true);
  assert.deepEqual(r.counts, { skill: 2, plugin: 2, mcp: 2 });
  assert.equal(r.items.length, 6);
});

test('description 截断到 80 字（列表不带小作文）', async () => {
  const long = 'x'.repeat(200);
  const r = await listCapabilities({ wsRoot: '', deps: { ...deps, listSkills: () => [{ name: 'a', description: long }] } });
  const item = r.items.find((i) => i.name === 'a');
  assert.ok(item.description.length <= 80, `实际 ${item.description.length}`);
  assert.match(item.description, /…$/);
});

test('超过 200 条会截断并标记 truncated', async () => {
  const many = Array.from({ length: 260 }, (_, i) => ({ name: `s${i}`, description: 'd' }));
  const r = await listCapabilities({ wsRoot: '', deps: { ...deps, listSkills: () => many } });
  assert.equal(r.truncated, true);
  assert.equal(r.items.length, 200);
});

test('数据源缺失/抛错时降级为兜底扫描，不整体报错', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-cap-'));
  try {
    fs.mkdirSync(path.join(dir, '技能', 'local-skill'), { recursive: true });
    fs.writeFileSync(path.join(dir, '技能', 'local-skill', 'SKILL.md'), '# 本地技能\n');
    const r = await listCapabilities({
      wsRoot: dir,
      deps: {
        listSkills: () => { throw new Error('未初始化'); },
        listPlugins: () => { throw new Error('坏状态'); },
        loadMcpConfig: () => { throw new Error('坏配置'); },
      },
    });
    const skill = r.items.find((i) => i.kind === 'skill' && i.name === 'local-skill');
    assert.ok(skill, '应从文件系统扫到工作区技能');
    assert.equal(skill.source, '自建 · 本地');
    // 插件/MCP 读失败只记 note，不影响技能
    assert.ok(r.notes.some((n) => n.includes('插件读取失败')));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('describe：按名字精确/部分匹配，可限定 kind', async () => {
  const hit = await describeCapability({ wsRoot: '', name: 'timeline', deps });
  assert.equal(hit.ok, true);
  assert.equal(hit.item.version, '1.2.0');

  const partial = await describeCapability({ wsRoot: '', name: 'motion', deps });
  assert.equal(partial.ok, true);
  assert.equal(partial.item.name, 'frontend-motion-defaults');

  const wrongKind = await describeCapability({ wsRoot: '', name: 'timeline', kind: 'skill', deps });
  assert.equal(wrongKind.ok, false);

  const missing = await describeCapability({ wsRoot: '', name: '不存在的能力', deps });
  assert.equal(missing.ok, false);
  assert.match(missing.error, /没有找到能力/);
});

test('list 文本按类型分组，标出未启用与版本', async () => {
  const r = await listCapabilities({ wsRoot: '', deps });
  const text = formatCapabilityList(r);
  assert.match(text, /【技能】2 项/);
  assert.match(text, /【插件】2 项/);
  assert.match(text, /timeline v1\.2\.0/);
  assert.match(text, /old-plugin v0\.1\.0（未启用）/);
  assert.match(capabilitySummaryLine(r.counts), /技能 2 · 插件 2 · MCP 2/);
});

test('执行器：list 返回清单，describe 返回详情，非法 action 报错', async () => {
  const list = await executeCapabilityInfo({ action: 'list' }, { wsRoot: '', deps });
  assert.equal(list.isError, false);
  assert.match(list.text, /【技能】/);

  const desc = await executeCapabilityInfo({ action: 'describe', name: 'timeline' }, { wsRoot: '', deps });
  assert.equal(desc.isError, false);

  const bad = await executeCapabilityInfo({ action: 'nope' }, { wsRoot: '' });
  assert.equal(bad.isError, true);
});

test('工具 schema 契约：action 必填且枚举 list/describe', () => {
  const params = CAPABILITY_INFO_TOOL.function.parameters;
  assert.deepEqual(params.required, ['action']);
  assert.deepEqual(params.properties.action.enum, ['list', 'describe']);
  const desc = CAPABILITY_INFO_TOOL.function.description;
  assert.match(desc, /先 list 或 describe/, '必须写清"不确定就先查"的纪律');
  assert.match(desc, /清单里没有不等于不能用/, '必须写清"没加载 ≠ 不存在"');
});

test('接线契约：工具进 UNIFIED_TOOLS、有执行器、有只读路由', () => {
  const src = fs.readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8');
  assert.match(src, /CAPABILITY_INFO_TOOL,/);
  assert.match(src, /capability_info: \(args\) => executeCapabilityInfo/);
  assert.match(src, /\["GET", "\/api\/capabilities"/);
});
