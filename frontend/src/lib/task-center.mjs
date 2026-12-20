// 例行任务中心分组（纯函数）：按上次运行结果分组；失败/通知未送达置顶到「需要处理」。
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
