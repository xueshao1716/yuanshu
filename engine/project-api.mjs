// engine/project-api.mjs —— 项目工作空间 HTTP 路由（2.246.0）
// GET/POST /api/projects；GET/PATCH /api/projects/:id；
// POST /api/projects/:id/items；PATCH/DELETE /api/projects/:id/items/:itemId。
import { createProjectStore } from './project-workspace.mjs';

export function createProjectRoutes({ wsRoot, json, readBody, sessionResolver = () => null, goalReader = () => [], now = () => new Date() }) {
  const store = createProjectStore({ wsRoot, sessionResolver, goalReader, now });
  const sendError = (res, e) => json(res, Number(e?.status) || 400, { error: String(e?.message || e || '项目操作失败').slice(0, 200) });
  const run = fn => async (res, req, url, match) => {
    try { return await fn(res, req, url, match); } catch (e) { return sendError(res, e); }
  };
  const pid = (match, i = 1) => { try { return decodeURIComponent(match[i]); } catch { return match[i]; } };
  return [
    ['GET', '/api/projects', run(async (res) => json(res, 200, { projects: store.listProjects() }))],
    ['POST', '/api/projects', run(async (res, req) => {
      const body = await readBody(req, 0.2);
      return json(res, 200, { project: store.createProject(body || {}) });
    })],
    ['GET', /^\/api\/projects\/([^/]+)$/, run(async (res, _req, _url, m) => {
      const project = store.getProject(pid(m));
      if (!project) return json(res, 404, { error: '项目不存在' });
      return json(res, 200, { project });
    })],
    ['PATCH', /^\/api\/projects\/([^/]+)$/, run(async (res, req, _url, m) => {
      const body = await readBody(req, 0.3);
      return json(res, 200, { project: store.updateProject(pid(m), body || {}) });
    })],
    ['POST', /^\/api\/projects\/([^/]+)\/items$/, run(async (res, req, _url, m) => {
      const body = await readBody(req, 0.5);
      return json(res, 200, { project: store.addItem(pid(m), body?.type, body || {}) });
    })],
    ['PATCH', /^\/api\/projects\/([^/]+)\/items\/([^/]+)$/, run(async (res, req, _url, m) => {
      const body = await readBody(req, 0.5);
      return json(res, 200, { project: store.updateItem(pid(m), body?.type, pid(m, 2), body || {}) });
    })],
    ['DELETE', /^\/api\/projects\/([^/]+)\/items\/([^/]+)$/, run(async (res, req, _url, m) => {
      let body = {};
      try { body = await readBody(req, 0.2) || {}; } catch { body = {}; }
      return json(res, 200, { project: store.removeItem(pid(m), body?.type, pid(m, 2)) });
    })],
  ];
}
export { createProjectStore } from './project-workspace.mjs';
