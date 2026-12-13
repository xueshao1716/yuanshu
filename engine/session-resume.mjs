// engine/session-resume.mjs —— "哪些会话被中断了、能不能接着做"（2026-12-13）
//
// 借鉴 DSH 0.3.0 的会话续跑：重启后能发现被中断的会话并提示继续。
// 元枢其实早就有续跑能力（runStore 检查点 + /api/runs/:id/resume + recover 自动接续），
// 缺的是**一张能被用户看到的清单**——上次那条跑飞的会话，问题不是不能续，
// 而是没人在你面前说"这条断在半路，要不要接着做"。
//
// 只做只读汇总：不自动续、不改运行状态（自动续仍由 runManager.recover 管，它有批次与限流）。

const TERMINAL = new Set(["completed", "failed", "stopped", "interrupted"]);

/**
 * 列出被中断、且仍可续跑的会话（按会话聚合，取每条会话最近一次可续运行）。
 * @param {{ runStore: object, limit?: number, now?: number, staleMs?: number }} opts
 */
export function listInterruptedSessions({ runStore, limit = 20, now = Date.now(), staleMs = 60_000, maxAgeDays = 30 } = {}) {
  let runs = [];
  try { runs = runStore?.list?.({ includeInternal: true }) || []; } catch { return { ok: false, items: [], error: "运行记录读取失败" }; }

  const bySession = new Map();
  for (const r of runs) {
    if (!r || !r.sessionId) continue;
    const status = String(r.status || "").toLowerCase();
    const interrupted = status === "interrupted"
      || (TERMINAL.has(status) && r.resumeAvailable === true)
      || (!TERMINAL.has(status) && Number(r.updatedAt ? Date.parse(r.updatedAt) : 0) < now - staleMs);
    if (!interrupted) continue;
    // 2026-12-13：太老的不进清单（30 天前的中断留在清单里只会让人以为"还有活没干"）。
    // 只影响展示，不改运行记录——想找回可以按会话 id 直接查。
    { const at = Date.parse(r.updatedAt || r.startedAt || r.createdAt || 0) || 0;
      if (maxAgeDays > 0 && at && now - at > maxAgeDays * 86400_000) continue; }
    // 内部轮次（定时任务/子代理）不进用户清单：它们不是"会话"
    if (String(r.kind || "") === "internal") continue;
    const prev = bySession.get(r.sessionId);
    const at = Date.parse(r.updatedAt || r.startedAt || r.createdAt || 0) || 0;
    if (!prev || at > prev.at) {
      bySession.set(r.sessionId, {
        sessionId: r.sessionId,
        runId: r.id,
        title: String(r.title || r.messagePreview || "").slice(0, 60),
        status,
        resumeAvailable: r.resumeAvailable === true,
        hasCheckpoint: !!r.checkpoint,
        updatedAt: r.updatedAt || r.startedAt || r.createdAt || null,
        at,
      });
    }
  }

  const items = [...bySession.values()]
    .sort((a, b) => b.at - a.at)
    .slice(0, Math.max(1, Number(limit) || 20))
    .map(({ at, ...rest }) => rest);

  return {
    ok: true,
    count: items.length,
    resumable: items.filter((i) => i.resumeAvailable).length,
    items,
  };
}

/** 一行摘要，用于启动日志/面板。 */
export function resumeSummaryLine(list) {
  if (!list?.ok || !list.count) return "没有被中断的会话";
  const can = list.items.filter((i) => i.resumeAvailable).length;
  return `被中断会话 ${list.count} 条（其中 ${can} 条可续跑）`;
}
