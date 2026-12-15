import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL(`../../frontend/src/${f}`, import.meta.url), 'utf8');

test('流程保留独立入口，自动补丁归属灵魂培养并兼容原命令和深链', () => {
  const desktop = read('nav.ts').match(/RAIL_MORE\s*=\s*\[([^\]]*)\]/)[1];
  const mobile = read('components/shell/MobileMoreMenu.tsx');
  assert.ok(desktop.includes("'sop'") && mobile.includes("route: 'sop'"));
  assert.ok(!desktop.includes("'autopatch'") && !mobile.includes("route: 'autopatch'"));
  assert.ok(read('nav.ts').includes("autopatch: 'soul'"));
  const alias = read('AppLayout.tsx').split('\n').find(line => line.includes("route: 'autopatch'"));
  assert.ok(alias?.includes('Page: SoulPage') && alias.includes('nav: false'));
  for (const route of ['sop', 'autopatch']) assert.ok(read('components/shell/CommandPalette.tsx').includes(`page('${route}',`), route);
});

test('补丁只在记录与协作中审批，总览和事务台不再常驻审批卡', () => {
  const overview = read('soul/Overview.tsx');
  const soul = read('pages/Soul.tsx');
  assert.ok(overview.split('\n').some(line => line.includes("'records'") && line.includes("'autopatch'")));
  assert.ok(!overview.includes('AutoPatchCard') && !read('pages/Gateway.tsx').includes('AutoPatchCard'));
  assert.ok(soul.includes('<AutoPatchCard') && soul.includes("open('autopatch')"));
  assert.ok(soul.includes('pending > 0') && soul.includes("section !== 'autopatch'"));
  for (const menu of ['DesktopMoreMenu', 'MobileMoreMenu']) assert.ok(read('components/shell/' + menu + '.tsx').includes('<PatchBadge'));
  const card = read('soul/AutoPatchCard.tsx');
  assert.ok(card.includes('role="alert"') && card.includes('暂无待审补丁'));
  for (const action of ['diff', 'approve', 'merge', 'discard']) assert.ok(card.includes('PatchApi.' + action + '('));
});

test('相近页面并入同一板块：旧路由保留为深链别名并归属所在板块', () => {
  const nav = read('nav.ts');
  const more = nav.match(/RAIL_MORE\s*=\s*\[([^\]]*)\]/)[1];
  for (const gone of ['lingxi', 'sessiondb', 'downloads', 'mcp']) assert.ok(!more.includes(`'${gone}'`), `${gone} 不应再单列在更多`);
  for (const [alias, owner] of [['sessiondb', 'board'], ['downloads', 'assets'], ['lingxi', 'apps'], ['mcp', 'engine']]) {
    assert.ok(nav.includes(`${alias}: '${owner}'`), `${alias} 必须归属 ${owner}`);
  }
  const layout = read('AppLayout.tsx');
  for (const page of ['BoardSessionsPage', 'AssetsDownloadsPage', 'AppsLingxiPage', 'EngineMcpPage']) assert.ok(layout.includes(page), `缺少别名组件 ${page}`);
  assert.ok(layout.includes('railOwner(route)'), '导航高亮必须按所属板块计算');
});

test('MCP/沙箱/超维各只在一处：MCP 在能力页，沙箱与超维在授权中心', () => {
  // 2026-11-29：MCP 面板 11-20 随「技能与工具」改版从 Engine.tsx 下沉到 CapabilityBoard，能力页仍承载它，只是多了一层子组件。
  assert.ok(read('pages/Engine.tsx').includes('<CapabilityBoard'), '能力页必须承载 CapabilityBoard');
  assert.ok(read('components/engine/CapabilityBoard.tsx').includes('<McpPanel'), '能力页必须承载 MCP');
  assert.ok(!read('pages/System.tsx').includes('<McpPanel'), '系统页不得再放 MCP');
  assert.ok(!fs.existsSync(new URL('../../frontend/src/pages/McpPage.tsx', import.meta.url)), '独立 MCP 页已删除');
  const grants = read('pages/Grants.tsx');
  assert.ok(grants.includes('<SandboxModePanel') && grants.includes('<MaintenanceModePanel'));
});
