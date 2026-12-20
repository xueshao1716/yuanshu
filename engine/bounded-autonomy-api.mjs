// engine/bounded-autonomy-api.mjs —— 有边界的自主工作 HTTP 路由（3.0）
import { AUTONOMY_DATA_SCOPES, AUTONOMY_NORMAL_ACTIONS, AUTONOMY_HIGH_RISK_ACTIONS } from './bounded-autonomy.mjs';

export function createBoundedAutonomyRoutes({ store, json, readBody, actorOf = () => ({ kind: 'host', id: 'host', name: '这台电脑' }), kick = () => {} }) {
  const sendError = (res, e) => json(res, Number(e?.status) || 400, { error: String(e?.message || e || '自主工作操作失败').slice(0, 260) });
  const run = fn => async (res, req, url, match) => {
    try { return await fn(res, req, url, match); } catch (e) { return sendError(res, e); }
  };
  const idOf = m => { try { return decodeURIComponent(m[1]); } catch { return m[1]; } };
  const actor = req => actorOf?.(req) || null;
  return [
    ['GET', '/api/autonomy/runs', run(async (res, req, url) => {
      const limit = Number(url?.searchParams?.get('limit')) || 30;
      return json(res, 200, {
        items: store.listRuns({ limit }),
        limits: { dataScopes: [...AUTONOMY_DATA_SCOPES], normalActions: [...AUTONOMY_NORMAL_ACTIONS], highRiskActions: [...AUTONOMY_HIGH_RISK_ACTIONS] },
      });
    })],
    ['POST', '/api/autonomy/runs', run(async (res, req) => {
      const body = (await readBody(req, 0.5)) || {};
      const job = store.createRun(body, { actor: actor(req) });
      kick();
      return json(res, 200, { run: job });
    })],
    ['GET', /^\/api\/autonomy\/runs\/([^/]+)$/, run(async (res, _req, _url, m) => json(res, 200, { run: store.getRun(idOf(m)) }))],
    ['POST', /^\/api\/autonomy\/runs\/([^/]+)\/control$/, run(async (res, req, _url, m) => {
      const body = (await readBody(req, 0.1)) || {};
      const job = store.controlRun(idOf(m), body.action, { actor: actor(req) });
      kick();
      return json(res, 200, { run: job });
    })],
    ['POST', /^\/api\/autonomy\/runs\/([^/]+)\/partner$/, run(async (res, req, _url, m) => {
      const body = (await readBody(req, 0.2)) || {};
      const job = store.partnerDecision(idOf(m), body, { actor: actor(req) });
      kick();
      return json(res, 200, { run: job });
    })],
  ];
}
