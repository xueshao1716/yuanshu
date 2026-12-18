// The last conversation is the one most recently used, not most recently created.
export function chooseResumeSession(sessions) {
  const time = s => Date.parse(s.updatedAt) || Date.parse(s.createdAt) || 0;
  return sessions.reduce((latest, s) => !latest || time(s) > time(latest) ? s : latest, null);
}

export function summarizePendingDecisions(goals) {
  const pending = [];
  for (const goal of Array.isArray(goals) ? goals : []) {
    if (!goal || goal.status === 'done') continue;
    for (const insight of Array.isArray(goal.insights) ? goal.insights : []) {
      if (insight?.status === 'pending') pending.push({ goalId: goal.id, goalTitle: goal.title, insight });
    }
  }

  pending.sort((a, b) => (Date.parse(b.insight.at) || 0) - (Date.parse(a.insight.at) || 0));
  return { count: pending.length, first: pending[0] || null };
}

function focusIdentity(item) {
  for (const key of ['executionId', 'runId', 'queueId', 'id']) {
    const value = item?.[key];
    if (value !== undefined && value !== null && String(value).trim()) return `execution:${String(value)}`;
  }
  return null;
}

export function uniqueActiveFocusItems({ runs = [], tasks = [], agents = [] } = {}) {
  const seen = new Set();
  const unique = items => items.filter(item => {
    const identity = focusIdentity(item);
    if (identity && seen.has(identity)) return false;
    if (identity) seen.add(identity);
    return true;
  });
  const result = { runs: unique(runs), tasks: unique(tasks), agents: unique(agents) };
  result.count = result.runs.length + result.tasks.length + result.agents.length;
  return result;
}

export function isNewAccountSnapshot(snapshot = {}) {
  const sections = ['sessions', 'deliveries', 'tasks', 'runs', 'agents', 'goals'];
  return sections.every(key => Array.isArray(snapshot[key]) && snapshot[key].length === 0);
}

export function hasNightFollowup({ entry, commitments, proposals, dream } = {}) {
  if ((commitments?.pending || 0) > 0 || (commitments?.ask || 0) > 0 || (proposals?.lesson || 0) > 0) return true;
  if ((dream?.skillEligible || 0) > 0) return true;
  if ((Number(/受阻\s*(\d+)/.exec(entry?.execSummary || '')?.[1]) || 0) > 0) return true;
  return (entry?.execRows || []).some(row => ['blocked', 'failed'].includes(row?.status) && !row?.closed);
}
