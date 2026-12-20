// engine/task-center.mjs —— 例行任务中心分组（3.1.0，Hermes 1.0 启发的呈现）
// 纯函数：按「上次运行结果」把任务分成 需要处理 / 已计划 / 已暂停 / 已结束。
// 失败（error/missed/interrupted）或结果通知失败/未确认 的任务进「需要处理」并置顶；
// 一旦有了更新的成功运行，就自动回到原状态分组。
const ATTENTION_RUN = new Set(['error', 'missed', 'interrupted']);
const ts = v => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const n = Date.parse(String(v || ''));
  return Number.isFinite(n) ? n : 0;
};

export function latestTaskRun(task) {
  const hist = Array.isArray(task?.history) ? task.history.filter(Boolean).slice() : [];
  hist.sort((a, b) => (ts(b.startedAt) - ts(a.startedAt)) || String(b.queueId || '').localeCompare(String(a.queueId || '')));
  return hist[0] || null;
}

export function taskAttention(task) {
  if (!task || task.running) return null;
  const h = latestTaskRun(task);
  if (!h) return null;
  if (ATTENTION_RUN.has(h.status)) {
    return {
      kind: 'run', status: h.status, run: h,
      message: String(h.result || '').trim() || (h.status === 'error' ? '上次执行失败' : h.status === 'missed' ? '上次到点未执行' : '上次执行被中断'),
    };
  }
  if (h.status === 'ok' && h.delivery && ['failed', 'unconfirmed'].includes(h.delivery.status)) {
    return { kind: 'delivery', status: h.delivery.status, run: h, message: h.delivery.status === 'failed' ? '上次结果通知发送失败' : '上次结果通知未确认' };
  }
  return null;
}

export function taskGroup(task) {
  if (taskAttention(task)) return 'attention';
  const st = task?.state || 'active';
  if (st === 'paused') return 'paused';
  if (st === 'done' || st === 'archived') return 'ended';
  return 'planned';
}

export const TASK_GROUPS = Object.freeze([
  { key: 'attention', label: '需要处理' },
  { key: 'planned', label: '已计划' },
  { key: 'paused', label: '已暂停' },
  { key: 'ended', label: '已结束' },
]);

export function groupTasks(tasks = []) {
  const groups = Object.fromEntries(TASK_GROUPS.map(g => [g.key, { ...g, items: [] }]));
  for (const t of Array.isArray(tasks) ? tasks : []) groups[taskGroup(t)].items.push(t);
  return TASK_GROUPS.map(g => groups[g.key]);
}

/** 给「待你处理」收件箱的例行任务失败/未送达条目（最多 10 条，新的在前）。 */
export function routineInboxItems(tasks = [], { limit = 10 } = {}) {
  const out = [];
  for (const t of Array.isArray(tasks) ? tasks : []) {
    const a = taskAttention(t);
    if (!a) continue;
    const title = `${t.label || String(t.prompt || '').slice(0, 30)}：${a.message}`.slice(0, 60);
    out.push({ id: t.id, title, at: a.run.startedAt || t.lastRun || t.created || '' });
  }
  out.sort((a, b) => ts(b.at) - ts(a.at));
  return out.slice(0, limit);
}
