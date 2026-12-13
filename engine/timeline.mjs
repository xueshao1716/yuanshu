// engine/timeline.mjs —— "现在卡在哪"的一屏汇总（2026-12-13）
//
// 借鉴 DSH 0.3.0 的时间线插件：任务树、阻塞事项、进展。
// 元枢这边数据都有，但散在七八个地方——这里只做**只读聚合**，不改任何状态。
//
// 三路来源：运行（runStore）、团队看板（team-board）、人工挂起（handoff-sweep）。
// 每条都带"来源"，出问题能顺着找到原文件。

const TERMINAL = new Set(["completed", "failed", "stopped", "interrupted"]);

const iso = (v) => {
  const t = typeof v === "number" ? v : Date.parse(v || "");
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
};
const agoMin = (isoStr, now) => {
  const t = Date.parse(isoStr || "");
  return Number.isFinite(t) ? Math.max(0, Math.round((now - t) / 60000)) : null;
};

/**
 * 汇总时间线。
 * @param {{ runStore, wsRoot, listBoards?, listHandoffs?, now?, limit? }} opts
 */
export function buildTimeline({ runStore, wsRoot = "", listBoards = null, listHandoffs = null, now = Date.now(), limit = 40, blockedMaxAgeDays = 7 } = {}) {
  const lanes = { running: [], blocked: [], recent: [] };

  // ① 运行
  let runs = [];
  try { runs = runStore?.list?.() || []; } catch { runs = []; }
  for (const r of runs) {
    if (!r?.id) continue;
    const status = String(r.status || "").toLowerCase();
    const updatedAt = iso(r.updatedAt || r.startedAt || r.createdAt);
    const item = {
      kind: "run",
      id: r.id,
      title: String(r.title || r.messagePreview || "").slice(0, 60),
      status,
      sessionId: r.sessionId || null,
      updatedAt,
      idleMin: agoMin(updatedAt, now),
      resumeAvailable: r.resumeAvailable === true,
    };
    if (!TERMINAL.has(status)) lanes.running.push(item);
    else if (r.resumeAvailable === true || status === "interrupted") {
      // 2026-12-13：只收最近 N 天的可续运行。历史上一堆"可续"会把这个区刷成 100+ 条，
      // 时间线的意义是"现在卡在哪"，不是"过去卡过多少"。
      const at = Date.parse(updatedAt || "") || 0;
      if (!at || now - at <= blockedMaxAgeDays * 86400_000) {
        lanes.blocked.push({ ...item, blockedReason: status === "interrupted" ? "被中断，可续跑" : "失败但可续跑" });
      } else {
        lanes.recent.push(item);
      }
    }
    else lanes.recent.push(item);
  }

  // ② 团队看板：有未完成的就是"进行中"，写作用域冲突的是"阻塞"
  if (typeof listBoards === "function") {
    try {
      for (const b of listBoards({ wsRoot }) || []) {
        const pending = Number(b.pending || 0);
        const inProgress = Number(b.inProgress || 0);
        if (!pending && !inProgress) continue;
        const item = {
          kind: "board",
          id: String(b.teamId || b.id || ""),
          title: `团队看板：${inProgress} 进行中 / ${pending} 待领`,
          status: "running",
          updatedAt: iso(b.updatedAt),
          idleMin: agoMin(iso(b.updatedAt), now),
          conflicts: Number(b.conflicts || 0),
        };
        if (item.conflicts > 0) lanes.blocked.push({ ...item, blockedReason: `${item.conflicts} 处写作用域重叠` });
        else lanes.running.push(item);
      }
    } catch { /* 看板读不到不影响其它来源 */ }
  }

  // ③ 人工挂起：等人回的就是阻塞
  if (typeof listHandoffs === "function") {
    try {
      for (const h of listHandoffs({ wsRoot, status: "pending" }) || []) {
        const updatedAt = iso(h.at || h.createdAt);
        lanes.blocked.push({
          kind: "handoff",
          id: String(h.id || ""),
          title: `等人处理：${String(h.reason || h.title || "人工节点").slice(0, 50)}`,
          status: "pending",
          updatedAt,
          idleMin: agoMin(updatedAt, now),
          expiresAt: iso(h.expiresAt),
          blockedReason: "人工节点等待回填",
        });
      }
    } catch { /* 同上 */ }
  }

  const byIdle = (a, b) => (a.idleMin ?? 1e9) - (b.idleMin ?? 1e9);
  lanes.running.sort(byIdle);
  lanes.blocked.sort(byIdle);
  lanes.recent.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));

  const cap = Math.max(1, Number(limit) || 40);
  return {
    ok: true,
    at: new Date(now).toISOString(),
    counts: { running: lanes.running.length, blocked: lanes.blocked.length, recent: lanes.recent.length },
    running: lanes.running.slice(0, cap),
    blocked: lanes.blocked.slice(0, cap),
    recent: lanes.recent.slice(0, cap),
  };
}

/** 一行摘要（面板标题/日志用）。 */
export function timelineSummary(t) {
  if (!t?.ok) return "时间线不可用";
  return `在跑 ${t.counts.running} · 卡住 ${t.counts.blocked} · 最近结束 ${t.counts.recent}`;
}
