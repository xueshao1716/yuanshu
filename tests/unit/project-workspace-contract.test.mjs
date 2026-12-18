import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// 2026-12-18（2.246.0）项目工作空间接线契约：后端路由、前端 API、页面、导航入口都真实存在。
const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');

test('服务端注册项目工作空间路由与真实引用解析器（会话/长期目标）', () => {
  const server = read('../../server.mjs');
  assert.ok(server.includes('createProjectRoutes'));
  assert.ok(server.includes('API_ROUTES.push(...createProjectRoutes('));
  assert.ok(server.includes('sessionResolver:'));
  assert.ok(server.includes('goalReader: () => readLoopGoals(WS_ROOT)'));
  const api = read('../../engine/project-api.mjs');
  for (const route of ["'/api/projects'", '/^\\/api\\/projects\\/([^/]+)$/', '/items$/', '/items\\/([^/]+)$/']) assert.ok(api.includes(route), route);
  assert.ok(api.includes("['DELETE'") || api.includes("'DELETE'"));
});

test('前端有项目 API 与页面：新会话续跑、缺失素材、版本切换、反馈/决定/下一步入口', () => {
  const api = read('../../frontend/src/api.ts');
  assert.ok(api.includes('export const ProjectsApi'));
  for (const method of ['list:', 'create:', 'get:', 'update:', 'addItem:', 'updateItem:', 'removeItem:']) assert.ok(api.includes(method), method);
  const page = read('../../frontend/src/pages/Projects.tsx');
  for (const text of ['在新会话继续', '缺失素材', '查看续跑 brief', '设为当前', '反馈（新的在前', '关联会话', '关联目标', '素材', '决定', '下一步', 'CHOICE_EVENT', 'withFileToken', 'ProjectsApi.addItem']) {
    assert.ok(page.includes(text), text);
  }
  assert.ok(page.includes('projectIdFromHash') && page.includes('#/projects?project='));
});

test('项目页路由与桌面/手机导航都能到达；旧链接保留', () => {
  const route = read('../../frontend/src/hooks/useHashRoute.tsx');
  assert.ok(route.includes("'projects'"));
  const nav = read('../../frontend/src/nav.ts');
  assert.ok(nav.includes("projects: '项目'"));
  assert.ok(nav.includes("'projects'"));
  const layout = read('../../frontend/src/AppLayout.tsx');
  assert.ok(layout.includes("lazy(() => import('./pages/Projects'))"));
  assert.ok(layout.includes("route: 'projects'"));
  const mobile = read('../../frontend/src/components/shell/MobileMoreMenu.tsx');
  assert.ok(mobile.includes("route: 'projects'"));
});

test('项目数据只按 ID 查找、不按名字合并；素材路径必须限制在工作空间内', () => {
  const store = read('../../engine/project-workspace.mjs');
  assert.ok(store.includes("x && x.id === want"));
  assert.ok(store.includes('cleanAssetPath'));
  assert.ok(store.includes('不能包含 ../') && store.includes('相对路径'));
  assert.ok(store.includes('缺失素材（需要伙伴补充/确认，不要编造）'));
  assert.ok(store.includes('不要与其他同名项目混用数据'));
});
