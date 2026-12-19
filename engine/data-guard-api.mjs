// engine/data-guard-api.mjs —— 数据保障 HTTP 路由（2.250.0）
// 仅主机（主令牌）可操作：备份涉及全部会话/记忆，恢复演练会读取全量本地数据。
import { dataGuardStatus, backupNow, runMigrationDrill, setMirrorDir } from './data-guard.mjs';

export function createDataGuardRoutes({ wsRoot, sessionsDir, agentDir, backupRoot, keyFile, json, readBody, actorOf = null }) {
  const val = v => (typeof v === 'function' ? v() : v);
  const cfg = () => ({ workspaceRoot: val(wsRoot), sessionsDir: val(sessionsDir), agentDir: val(agentDir), backupRoot: val(backupRoot), keyFile: val(keyFile) });
  const sendError = (res, e) => json(res, Number(e?.status) || 400, { error: String(e?.message || e || '数据保障操作失败').slice(0, 240) });
  const run = fn => async (res, req, url, match) => {
    try {
      if (actorOf) {
        const a = actorOf(req);
        if (!a || a.kind !== 'host') throw Object.assign(new Error('数据保障仅限这台电脑（主机）操作'), { status: 403 });
      }
      return await fn(res, req, url, match);
    } catch (e) { return sendError(res, e); }
  };
  return [
    ['GET', '/api/data-guard/status', run(async (res) => json(res, 200, dataGuardStatus(cfg())))],
    ['POST', '/api/data-guard/backup', run(async (res, req) => {
      const b = (await readBody(req, 0.1)) || {};
      const r = await backupNow({
        ...cfg(), label: b.label || '', passphrase: b.passphrase || undefined,
        categories: Array.isArray(b.categories) ? b.categories : null,
      });
      return json(res, 200, r);
    })],
    ['POST', '/api/data-guard/drill', run(async (res, req) => {
      const b = (await readBody(req, 0.1)) || {};
      const drill = await runMigrationDrill({ ...cfg(), passphrase: b.passphrase || undefined, snapshotId: b.snapshotId || null });
      return json(res, 200, { drill });
    })],
    ['POST', '/api/data-guard/settings', run(async (res, req) => {
      const b = (await readBody(req, 0.1)) || {};
      const settings = setMirrorDir({ backupRoot: cfg().backupRoot, mirrorDir: b.mirrorDir || '' });
      return json(res, 200, { ok: true, settings });
    })],
  ];
}
