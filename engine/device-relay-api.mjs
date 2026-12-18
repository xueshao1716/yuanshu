// engine/device-relay-api.mjs —— 多端接力 HTTP 路由（2.249.0）
import { listDevices, setDeviceCapabilities, revokeDevice, DEVICE_CAPABILITIES } from './pairing.mjs';
import { RELAY_ONLINE_MS } from './device-relay.mjs';

export function createDeviceRelayRoutes({ wsRoot, store, json, readBody, actorOf, onRevoked = () => {}, kick = () => {}, now = () => Date.now() }) {
  const root = () => (typeof wsRoot === 'function' ? wsRoot() : wsRoot);
  const sendError = (res, e) => json(res, Number(e?.status) || 400, { error: String(e?.message || e || '多端接力操作失败').slice(0, 240) });
  const run = fn => async (res, req, url, match) => {
    try { return await fn(res, req, url, match); } catch (e) { return sendError(res, e); }
  };
  const idOf = (m, i = 1) => { try { return decodeURIComponent(m[i]); } catch { return m[i]; } };
  const needActor = req => {
    const actor = actorOf?.(req);
    if (!actor) throw Object.assign(new Error('需要设备或主机令牌'), { status: 401 });
    return actor;
  };
  const selfOf = actor => {
    const a = store.resolveActor(actor);
    if (!a) throw Object.assign(new Error('设备已撤权或不存在'), { status: 403 });
    return { kind: a.kind, id: a.id, name: a.name, capabilities: a.capabilities };
  };
  const onlineOf = d => {
    if (!d?.lastSeenAt) return false;
    const at = Date.parse(d.lastSeenAt);
    return Number.isFinite(at) && (now() - at <= RELAY_ONLINE_MS);
  };

  return [
    ['GET', '/api/relay/devices', run(async (res, req) => {
      const actor = needActor(req);
      const self = selfOf(actor);
      return json(res, 200, {
        self, capabilities: [...DEVICE_CAPABILITIES],
        items: listDevices(root()).map(d => ({ ...d, online: onlineOf(d) })),
      });
    })],
    ['PATCH', /^\/api\/relay\/devices\/([^/]+)\/capabilities$/, run(async (res, req, _url, m) => {
      const actor = needActor(req);
      if (actor.kind !== 'host') throw Object.assign(new Error('只有这台电脑（主机）可以修改设备授权能力'), { status: 403 });
      const body = (await readBody(req, 0.1)) || {};
      const r = setDeviceCapabilities(root(), idOf(m), body.capabilities);
      if (!r.ok) return json(res, r.reason === 'not-found' ? 404 : 400, { error: r.reason === 'not-found' ? '设备不存在或已撤权' : '能力清单格式不对' });
      return json(res, 200, { ok: true, device: { ...r.device, online: onlineOf(r.device) } });
    })],
    ['POST', /^\/api\/relay\/devices\/([^/]+)\/revoke$/, run(async (res, req, _url, m) => {
      const actor = needActor(req);
      if (actor.kind !== 'host') throw Object.assign(new Error('只有这台电脑（主机）可以撤权设备'), { status: 403 });
      const r = revokeDevice(root(), idOf(m));
      if (!r.ok) return json(res, 404, { error: '设备不存在或已撤权' });
      onRevoked();
      kick();
      return json(res, 200, { ok: true, id: r.id });
    })],
    ['GET', '/api/relay/jobs', run(async (res, req, url) => {
      const actor = needActor(req);
      const items = store.listJobs(actor, { limit: Number(url?.searchParams?.get('limit')) || 50 });
      return json(res, 200, { items, self: selfOf(actor) });
    })],
    ['POST', '/api/relay/jobs', run(async (res, req) => {
      const actor = needActor(req);
      const body = (await readBody(req, 0.4)) || {};
      const job = store.createJob(actor, body);
      kick();
      return json(res, 200, { job });
    })],
    ['GET', /^\/api\/relay\/jobs\/([^/]+)$/, run(async (res, req, _url, m) => {
      const actor = needActor(req);
      return json(res, 200, { job: store.getJob(actor, idOf(m)) });
    })],
    ['POST', /^\/api\/relay\/jobs\/([^/]+)\/control$/, run(async (res, req, _url, m) => {
      const actor = needActor(req);
      const body = (await readBody(req, 0.1)) || {};
      const job = store.requestControl(actor, idOf(m), body.action);
      kick();
      return json(res, 200, { job });
    })],
    // 远端执行端（receive 能力）用的回执接口；host 由服务端 worker 直接驱动。
    ['POST', /^\/api\/relay\/jobs\/([^/]+)\/claim$/, run(async (res, req, _url, m) => {
      const actor = needActor(req);
      return json(res, 200, { job: store.claimJob(actor, idOf(m)) });
    })],
    ['POST', /^\/api\/relay\/jobs\/([^/]+)\/attach$/, run(async (res, req, _url, m) => {
      const actor = needActor(req);
      const body = (await readBody(req, 0.1)) || {};
      return json(res, 200, { job: store.attachRun(actor, idOf(m), body) });
    })],
    ['POST', /^\/api\/relay\/jobs\/([^/]+)\/progress$/, run(async (res, req, _url, m) => {
      const actor = needActor(req);
      const body = (await readBody(req, 0.4)) || {};
      return json(res, 200, { job: store.updateProgress(actor, idOf(m), body) });
    })],
    ['POST', /^\/api\/relay\/jobs\/([^/]+)\/ack$/, run(async (res, req, _url, m) => {
      const actor = needActor(req);
      const body = (await readBody(req, 0.1)) || {};
      return json(res, 200, { job: store.applyControlAck(actor, idOf(m), body.action) });
    })],
    ['POST', /^\/api\/relay\/jobs\/([^/]+)\/finish$/, run(async (res, req, _url, m) => {
      const actor = needActor(req);
      const body = (await readBody(req, 0.4)) || {};
      return json(res, 200, { job: store.finishJob(actor, idOf(m), body) });
    })],
  ];
}
