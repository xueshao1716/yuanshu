// engine/creative-quality-api.mjs —— 创作质检 HTTP 路由（2.248.0）
import { checkCreativeQuality, saveQualityReport, listQualityReports, runAutoFix, deckOverflowFixer } from './creative-quality.mjs';

export function createCreativeQualityRoutes({ wsRoot, json, readBody, now = () => new Date() }) {
  const root = () => (typeof wsRoot === 'function' ? wsRoot() : wsRoot);
  const sendError = (res, e) => json(res, Number(e?.status) || 400, { error: String(e?.message || e || '质检失败').slice(0, 240) });
  const run = fn => async (res, req, url, match) => {
    try { return await fn(res, req, url, match); } catch (e) { return sendError(res, e); }
  };
  return [
    ['POST', '/api/creative-quality/check', run(async (res, req) => {
      const b = (await readBody(req, 0.3)) || {};
      const report = await checkCreativeQuality({ wsRoot: root(), kind: b.kind, target: b.target });
      const saved = saveQualityReport(root(), report);
      return json(res, 200, { report: { ...report, id: saved.id } });
    })],
    ['GET', '/api/creative-quality/reports', run(async (res, _req, url) => {
      const limit = Number(url?.searchParams?.get('limit')) || 20;
      return json(res, 200, listQualityReports(root(), { limit }));
    })],
    ['POST', '/api/creative-quality/autofix', run(async (res, req) => {
      const b = (await readBody(req, 0.3)) || {};
      const kind = String(b.kind || '').toLowerCase();
      if (kind !== 'deck') return json(res, 400, { error: '目前只有演示稿溢出有内置自动修正器（最多 2 轮）；视频/图片/代码只检查不改，原版与报告会保留' });
      const report = await runAutoFix({
        wsRoot: root(), kind, target: b.target, fixer: deckOverflowFixer,
        maxRounds: b.maxRounds, budgetMs: b.budgetMs,
        now: () => now().getTime(),
      });
      return json(res, 200, { report });
    })],
  ];
}
