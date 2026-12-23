export const ROUTE_LABELS = {
  home: '首页',
  chat: '对话',
  board: '工作台',
  review: '改动验收',
  team: '天团协作',
  lingxi: '灵感',
  workshop: '创作',
  canvas: '对比台',
  story: '连续创作',
  models: '模型',
  assets: '资产',
  tasks: '任务',
  downloads: '下载中心',
  apps: '知识',
  engine: '能力',
  themes: '主题',
  sessiondb: '会话库',
  mcp: 'MCP',
  system: '系统',
  // 2026-11-10：后台把「机制体检 / 退化自评 / 定时审计 / 自证与旁路」做全了，前端一直没出口。
  // 不塞进系统页：系统页管配置（令牌、网络、更新），这页管观测，混在一起两头都不好找。
  health: '运行健康',
  soul: '灵魂培养',
  grants: '授权中心',
  tv: '影视',
  autopatch: '自动补丁',
  gateway: '事务台',
  plugins: '插件市场',
  agents: '协作 agent',
  goals: '目标与跟进',
  projects: '项目',
  relay: '多端接力',
  guard: '数据保障',
  autonomy: '自主工作',
  assistant: '助手',
  sop: '流程与时间线',
  followups: '跟进',
  aboutme: '关于你',
} as const

// 桌面主栏只放用户每天会找的工作入口；引擎从“更多”提升为一等入口。
// 改动验收不再是独立主栏项：它的板块与工作台重复（近期工作说明、子智能体记录），
// 已并入工作台作为页内视图；#/review 仍保留为深链别名。
// 连续创作同理：它是创作的一条产线，已并入创作作为页内视图；#/story 保留为深链别名。
// 附带修复：手机「更多」菜单里从来没有连续创作入口，并入创作后手机端才到得了。
export const STUDIO_PRIMARY = ['home', 'chat', 'board', 'workshop', 'assets', 'tasks'] as const
export const RAIL_PRIMARY = ['chat', 'board', 'workshop', 'assets', 'tasks', 'engine', 'gateway'] as const

// 2026-10 功能板块整理：相近页面并入同一板块，旧深链保留为别名（见 RAIL_OWNER）。
//   资产 ⊃ 下载记录；工作台 ⊃ 改动验收 / 天团 / 会话库；知识 ⊃ 灵感；能力 ⊃ MCP；创作 ⊃ 连续创作 / 画布。
//   沙箱 / 超维模式只在授权中心（本会话执行权限）；系统页不再重复放一份。
// 2026-11-19：协作 agent（派活给本机 Claude Code / Codex）独立成页，放在更多里
// 2026-11-19：技能商店并入能力（页内分区），#/plugins 留作深链别名
export const RAIL_MORE = ['soul', 'projects', 'relay', 'autonomy', 'goals', 'sop', 'aboutme', 'grants', 'tv', 'apps', 'agents', 'health', 'system', 'guard', 'assistant'] as const

// 别名路由 → 它所属的导航板块；导航高亮、手机「更多」激活态都按板块算。
export const RAIL_OWNER: Record<string, string> = {
  followups: 'goals',
  autopatch: 'soul',
  review: 'board', team: 'board', sessiondb: 'board',
  story: 'workshop', canvas: 'workshop',
  downloads: 'assets',
  lingxi: 'apps',
  mcp: 'engine', plugins: 'engine',
}
export const railOwner = (route: string): string => RAIL_OWNER[route] ?? route

const MORE_GROUPS = [
  { label: '工作与创作', routes: ['assets', 'projects', 'board', 'workshop', 'canvas', 'apps', 'tv'] },
  { label: '计划与协作', routes: ['tasks', 'autonomy', 'relay', 'goals', 'sop', 'agents', 'gateway'] },
  { label: '个人与偏好', routes: ['soul', 'aboutme', 'themes'] },
  { label: '能力与系统', routes: ['models', 'assistant', 'engine', 'grants', 'health', 'system', 'guard'] },
]

export function groupRoutes<T extends { route: string }>(items: readonly T[]) {
  const remaining = new Map(items.map(item => [item.route, item]))
  const groups = MORE_GROUPS.map(({ label, routes }) => ({
    label,
    items: routes.flatMap(route => {
      const item = remaining.get(route)
      remaining.delete(route)
      return item ? [item] : []
    }),
  }))
  if (remaining.size) groups.push({ label: '其他', items: [...remaining.values()] })
  return groups.filter(group => group.items.length)
}
