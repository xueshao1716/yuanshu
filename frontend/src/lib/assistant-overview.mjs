// 助手总览（纯函数）：把模型、用量、技能、例行任务、连接与告警汇总成一处只读快照。
import { groupTasks, taskAttention, latestTaskRun } from './task-center.mjs';

const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
const ts = v => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const n = Date.parse(String(v || ''));
  return Number.isFinite(n) ? n : 0;
};

export function summarizeUsage(providers = []) {
  let input = 0, output = 0, cacheRead = 0, cost = 0, messages = 0;
  for (const p of Array.isArray(providers) ? providers : []) {
    if (!p) continue;
    input += num(p.input); output += num(p.output); cacheRead += num(p.cacheRead);
    cost += num(p.cost); messages += num(p.messages);
  }
  return { input, output, total: input + output, cacheRead, cost: Math.round(cost * 1e6) / 1e6, messages };
}

export function formatTokenCompact(n) {
  const v = num(n);
  if (v >= 1e8) return `${(v / 1e8).toFixed(1)} 亿`;
  if (v >= 1e4) return `${(v / 1e4).toFixed(1)} 万`;
  return String(Math.round(v));
}

export function assistantOverview({ tasks = [], runs = {}, skills, tools, plugins, wechat, mcp } = {}) {
  const taskList = Array.isArray(tasks) ? tasks : [];
  const groups = groupTasks(taskList);
  const attentionTasks = groups.find(g => g.key === 'attention')?.items || [];
  const recent = Array.isArray(runs?.recent) ? runs.recent : [];
  const failedRuns = recent.filter(r => r && ['failed', 'interrupted'].includes(String(r.status || '')));
  const alerts = [];
  for (const t of attentionTasks) {
    const a = taskAttention(t);
    alerts.push({ kind: 'routine', id: t.id, title: `${t.label || String(t.prompt || '').slice(0, 30) || t.id}：${a?.message || '需要处理'}`, at: latestTaskRun(t)?.startedAt || t.lastRun || '', href: '#/tasks' });
  }
  for (const r of failedRuns) {
    alerts.push({ kind: 'run', id: r.id, title: `对话运行失败：${String(r.error || r.messagePreview || r.id).slice(0, 80)}`, at: r.startedAt || r.createdAt || '', href: '#/health', sessionId: r.sessionId || '' });
  }
  alerts.sort((a, b) => ts(b.at) - ts(a.at));
  const skillList = Array.isArray(skills?.skills) ? skills.skills : Array.isArray(skills) ? skills : [];
  const toolCount = num(tools?.count ?? (Array.isArray(tools?.tools) ? tools.tools.length : 0));
  const installed = Array.isArray(plugins?.installed) ? plugins.installed : [];
  const mcpServers = Array.isArray(mcp?.servers) ? mcp.servers : [];
  const activeRuns = Array.isArray(runs?.active) ? runs.active : [];
  const health = wechat?.health?.state || '';
  return {
    routine: { total: taskList.length, attention: attentionTasks.length, running: taskList.filter(t => t?.running).length },
    runs: { active: activeRuns.length, failedRecent: failedRuns.length },
    skills: { count: skillList.length, tools: toolCount, pluginsInstalled: installed.length, pluginsEnabled: installed.filter(p => p?.enabled).length },
    connections: {
      wechat: {
        loggedIn: !!wechat?.loggedIn, running: !!wechat?.running,
        state: health || (wechat?.running ? 'ok' : wechat?.loggedIn ? 'idle' : 'off'),
        text: wechat?.health?.text || (wechat?.running ? '运行中' : wechat?.loggedIn ? '已登录，未开始收发' : '未接入'),
      },
      mcp: { total: mcpServers.length, connected: mcpServers.filter(s => s?.connected).length, tools: mcpServers.reduce((n, s) => n + num(s?.toolCount), 0) },
    },
    alerts: alerts.slice(0, 8),
    attentionCount: alerts.length,
  };
}
