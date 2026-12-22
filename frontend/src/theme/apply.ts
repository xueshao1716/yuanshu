import { generateTheme, SEEDS, resolveThemeId } from './generate.mjs'
import { ThemeApi } from '../api'
import { persistWallpaper } from './wallpaper.mjs'
import { syncNativeTheme } from './native-sync'

// ── 主题应用单一真源（08-29 从 ThemeSwitcher 抽出，ThemesPage/ThemeSwitcher 共用）──
// 流程：seed(+accent 覆盖) → generateTheme 派生全量变量 → 写 CSS 变量 + data-theme + localStorage
// 广播 pi-theme-changed 事件 → 常驻 ThemeSwitcher 同步 state（避免双组件状态漂移）

export type ThemeSeed = { bg: string; text: string; accent: string; step: number; light?: boolean; overrides?: Record<string, string> }

// 层级密度按主题分别记（2026-11-17）：{ 主题id: step }。没记的主题用种子默认值。
// 以前密度只在主题页内存里，保存不带它，一刷新就回去了。
const DENSITY_KEY = 'pi_densities'
export function themeDensities(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(DENSITY_KEY) || '{}') || {} } catch { return {} }
}
// step <= 0 表示恢复默认；返回新对象（给 React state 用）
export function persistDensity(theme: string, step: number): Record<string, number> {
  const d = { ...themeDensities() }
  if (step > 0) d[theme] = step
  else delete d[theme]
  try { localStorage.setItem(DENSITY_KEY, JSON.stringify(d)) } catch {}
  return d
}

export function applyThemeVars(theme: string, accent: string) {
  theme = resolveThemeId(theme)
  const el = document.documentElement as any
  if (['mist', 'shuimo', 'liquid-glass', 'bridge', 'obsidian'].includes(theme)) el.dataset.theme = theme
  else delete el.dataset.theme

  const seed: ThemeSeed = (SEEDS as any)[theme] || (SEEDS as any).mist
  const c = accent || seed.accent
  const step = themeDensities()[theme]
  const scene = el.dataset.scene
  const v = scene
    ? generateTheme({ bg: scene === 'coast' ? '#0b1629' : '#211927', text: '#f5f6ff',
        accent: scene === 'coast' ? '#a7daff' : '#ffc9a4', step: 0.042 })
    : generateTheme({ ...seed, accent: c, ...(step > 0 ? { step } : {}) })
  if (scene) delete el.dataset.theme
  for (const [k, val] of Object.entries(v)) el.style.setProperty(k, val as string)
  // 2026-11-06：浏览器也要"主题覆盖状态栏"。
  // 手机浏览器的地址栏/状态栏区域由 theme-color 决定；桌面 PWA 用它决定窗口标题栏颜色。
  // 刘海/安全区靠 index.html 的 viewport-fit=cover + CSS env(safe-area-inset-*) 处理。
  try {
    const bg = (v as any)['--pi-bg1'] || (v as any)['--pi-bg'] || ''
    if (bg) {
      let meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null
      if (!meta) {
        meta = document.createElement('meta')
        meta.name = 'theme-color'
        document.head.appendChild(meta)
      }
      meta.content = String(bg).trim()
    }
  } catch {}
  syncNativeTheme()
}

export function persistTheme(theme: string, accent: string) {
  theme = resolveThemeId(theme)
  try {
    localStorage.setItem('pi_theme', theme)
    localStorage.setItem('pi_accent', accent)
  } catch {}
  ThemeApi.save(theme, accent).catch(() => {})
  try { window.dispatchEvent(new CustomEvent('pi-theme-changed', { detail: { theme, accent } })) } catch {}
}

export function applyTheme(theme: string, accent: string) {
  applyThemeVars(theme, accent)
  persistTheme(theme, accent)
  // 2026-11-17 自动深色：手动选择要能被 auto.ts 识别（自动模式下记一次「覆盖」，
  // 同时把这套主题存成对应方向——白天/夜间的代表）。这是用户点击，不是远程水合。
  try { window.dispatchEvent(new CustomEvent('pi-theme-manual', { detail: { theme, accent } })) } catch {}
}

export function restoreThemePreferences(preferences: { theme?: string; accent?: string; wallpaper?: string; densities?: Record<string, number>; auto?: unknown }) {
  // 2026-11-17：服务端可能还存着已合并的旧主题（牛皮纸/墨黑…），换成新的并回写一次
  const stored = preferences.theme || currentTheme().theme
  const theme = resolveThemeId(stored)
  const accent = typeof preferences.accent === 'string' ? preferences.accent : currentTheme().accent
  if (preferences.densities && typeof preferences.densities === 'object') {
    try { localStorage.setItem(DENSITY_KEY, JSON.stringify(preferences.densities)) } catch {}
  }
  applyThemeVars(theme, accent)
  try {
    localStorage.setItem('pi_theme', theme)
    localStorage.setItem('pi_accent', accent)
  } catch {}
  // An explicit empty wallpaper clears a choice made on another client.
  if (typeof preferences.wallpaper === 'string') persistWallpaper(preferences.wallpaper)
  if (stored !== theme) ThemeApi.save(theme, accent).catch(() => {})
  window.dispatchEvent(new CustomEvent('pi-theme-changed', { detail: { theme, accent } }))
  // 2026-11-17 自动深色：配置跨端同步（本端改了，另一端启动/水合时跟上）
  try { window.dispatchEvent(new CustomEvent('pi-theme-prefs-restored', { detail: { auto: preferences.auto } })) } catch {}
}

const DEFAULT_THEME = 'mist'

export function currentTheme(): { theme: string; accent: string } {
  try {
    const theme = localStorage.getItem('pi_theme')
    const accent = localStorage.getItem('pi_accent') || ''
    if (theme == null) return { theme: DEFAULT_THEME, accent }
    if (theme === 'deep' && !localStorage.getItem('pi_theme_migrated')) {
      localStorage.setItem('pi_theme_migrated', '1')
      return { theme: DEFAULT_THEME, accent }
    }
    return { theme: resolveThemeId(theme), accent }
  } catch { return { theme: DEFAULT_THEME, accent: '' } }
}

export function bootTheme() {
  const { theme, accent } = currentTheme()
  applyThemeVars(theme, accent)
}
