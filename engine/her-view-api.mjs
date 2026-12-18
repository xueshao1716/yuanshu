// engine/her-view-api.mjs —— 「她眼中的你」HTTP 路由（2.247.0）
import { readHerView, addHerViewItem, updateHerViewItem, deleteHerViewItem, importLegacyHerView } from './her-view.mjs';

export function createHerViewRoutes({ wsRoot, json, readBody, now = () => new Date() }) {
  const root = () => (typeof wsRoot === 'function' ? wsRoot() : wsRoot);
  const sendError = (res, e) => json(res, Number(e?.status) || 400, { error: String(e?.message || e || '操作失败').slice(0, 200) });
  const run = fn => async (res, req, url, match) => {
    try { return await fn(res, req, url, match); } catch (e) { return sendError(res, e); }
  };
  const idOf = m => { try { return decodeURIComponent(m[1]); } catch { return m[1]; } };
  return [
    ['GET', '/api/you-in-my-eyes', run(async (res) => json(res, 200, readHerView(root())))],
    ['POST', '/api/you-in-my-eyes', run(async (res, req) => {
      const body = await readBody(req, 0.2);
      return json(res, 200, addHerViewItem(root(), body || {}, { now: now() }));
    })],
    ['POST', '/api/you-in-my-eyes/import-legacy', run(async (res) => {
      const r = importLegacyHerView(root(), { now: now() });
      return json(res, 200, { ...r, ...readHerView(root()) });
    })],
    ['PATCH', /^\/api\/you-in-my-eyes\/([^/]+)$/, run(async (res, req, _url, m) => {
      const r = updateHerViewItem(root(), idOf(m), (await readBody(req, 0.2)) || {}, { now: now() });
      return json(res, 200, r);
    })],
    ['DELETE', /^\/api\/you-in-my-eyes\/([^/]+)$/, run(async (res, _req, _url, m) => {
      const r = deleteHerViewItem(root(), idOf(m), { now: now() });
      return json(res, 200, r);
    })],
  ];
}
