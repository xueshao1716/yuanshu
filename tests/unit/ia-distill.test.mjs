// 评审 P1：词表同源、桌面主栏收口、⌘K 补房间、工作台先写下一步、主题目录合一
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'src')
const read = (...parts) => readFileSync(join(SRC, ...parts), 'utf8')

test('两端更多菜单使用相同分组，别名高亮归属页，账号只留一个入口', () => {
  const desktop = read('components', 'shell', 'DesktopMoreMenu.tsx')
  const mobile = read('components', 'shell', 'MobileMoreMenu.tsx')
  for (const menu of [desktop, mobile]) assert.ok(menu.includes('groupRoutes('))
  assert.ok(desktop.includes('railOwner(route)') && !desktop.includes('item.route === route'))
  assert.equal(mobile.split('setAccountsOpen(true)').length, 2)
})

test('路由中文名只有一份词表，知识/创作不再三套叫法', () => {
  const nav = read('nav.ts')
  assert.ok(nav.includes("apps: '知识'"), '知识必须写在 nav.ts')
  assert.ok(nav.includes("workshop: '创作'"), '创作必须写在 nav.ts')
  assert.ok(nav.includes("models: '模型'"), '模型必须写在 nav.ts')
  assert.ok(nav.includes("lingxi: '灵感'"), '灵感必须写在 nav.ts')
  const menu = read('components', 'shell', 'MobileMoreMenu.tsx')
  assert.ok(menu.includes('ROUTE_LABELS'), '手机更多必须引用词表')
  assert.ok(!menu.includes("label: '知识工具'"), '不得再叫知识工具')
  assert.ok(!menu.includes("label: '创作工坊'"), '不得再叫创作工坊')
  assert.ok(!menu.includes("label: '模型中心'"), '不得再叫模型中心')
  assert.ok(!menu.includes("label: '灵感速记'"), '不得再叫灵感速记')
  const apps = read('pages', 'Apps.tsx')
  assert.ok(apps.includes('title="知识"'), '知识页头必须叫知识')
  assert.ok(!apps.includes('title="应用中心"'), '知识页头不得再叫应用中心')
  const workshop = read('pages', 'Workshop.tsx')
  assert.ok(workshop.includes('title="创作"'), '创作页标题必须叫创作')
  const palette = read('components', 'shell', 'CommandPalette.tsx')
  assert.ok(!palette.includes('打开应用中心'), '⌘K 不得再叫应用中心')
  assert.ok(palette.includes('打开知识'), '⌘K 必须叫打开知识')
})

test('桌面主栏只留对话工作台创作资产任务，其余进更多', () => {
  const nav = read('nav.ts')
  assert.ok(nav.includes("RAIL_PRIMARY"), '必须导出桌面主栏名单')
  for (const r of ["'chat'", "'board'", "'workshop'", "'assets'", "'tasks'"]) {
    assert.ok(nav.includes(r), `主栏必须包含 ${r}`)
  }
  const layout = read('AppLayout.tsx')
  const more = read('components', 'shell', 'DesktopMoreMenu.tsx')
  assert.ok(layout.includes('RAIL_PRIMARY'), '桌面壳必须按主栏名单渲染')
  assert.ok(layout.includes('RAIL_MORE'), '桌面壳必须把长尾放进更多')
  assert.ok(more.includes("aria-label={moreActive ?") && more.includes(": '更多'}"), '桌面必须有可访问的更多按钮')
})

test('⌘K 能打开工作台、创作、主题、灵感、能力、会话库、系统', () => {
  const palette = read('components', 'shell', 'CommandPalette.tsx')
  for (const label of ['打开工作台', '打开创作', '打开主题', '打开灵感', '打开能力', '打开会话库', '打开系统', '打开知识']) {
    assert.ok(palette.includes(label), `⌘K 缺少 ${label}`)
  }
})

test('工作台突出最近会话，快捷入口与已有导航去重，空交付指向创作', () => {
  const board = read('pages', 'Board.tsx') + read('components', 'board', 'BoardWelcome.tsx') + read('components', 'board', 'BoardFocus.tsx')
  assert.ok(board.includes('data-slot="board-next"'), '工作台必须有下一步区块')
  const shortcuts = board.slice(board.indexOf('export function BoardShortcuts'), board.indexOf('</nav>', board.indexOf('export function BoardShortcuts')))
  // 2026-12-18（2.245.0）：模型配置归设置，不再作为首页快捷入口；留创作/任务/天团三个直达。
  for (const action of ['#/workshop', '#/tasks', 'onClick={onTeam}']) assert.ok(shortcuts.includes(action))
  assert.ok(!shortcuts.includes('#/models'), '模型配置不属于首页快捷入口')
  assert.ok(!shortcuts.includes('<small>'))
  assert.ok(board.split('\n').some(line => line.includes('id="board-welcome-title"') && line.includes('sessionTitle(session)')))
  assert.ok(!board.includes('交付/ 目录还是空的'), '空态不得再暴露目录名')
  assert.ok(board.includes('去创作'), '空交付必须指向创作')
})

test('侧栏直达主题页，主题页使用统一 THEME_CATALOG', () => {
  const palettes = read('theme', 'palettes.ts')
  const switcher = read('components', 'shell', 'ThemeSwitcher.tsx')
  const themes = read('pages', 'Themes.tsx')
  assert.ok(palettes.includes('export const THEME_CATALOG'), '色板必须导出 THEME_CATALOG')
  assert.ok(switcher.includes('主题外观') && switcher.includes('onClick={onOpenTheme}'))
  assert.ok(!switcher.includes('THEME_CATALOG'), '侧栏不得重复陈列配色目录')
  assert.ok(themes.includes('THEME_CATALOG'), '主题页必须读目录')
  assert.ok(!themes.includes('const THEME_META'), '主题页不得再手写一份 META')
  // 2026-11-17：褐纱/苔原/远岚已并入曜石（主题收成 5 个）
  for (const id of ['sepia', 'moss', 'azure']) assert.ok(!palettes.includes(`id: '${id}'`), `${id} 已并入曜石`)
  assert.ok(!palettes.includes("id: 'highLum'"), '银灰不得再单独出现在切换器目录')
  assert.ok(!palettes.includes("id: 'deep'"), '深空蓝不得再单独出现在切换器目录')
})
