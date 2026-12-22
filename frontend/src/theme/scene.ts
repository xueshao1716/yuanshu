import { ThemeApi } from '../api'
import { bootTheme } from './apply'
import { evaluateAuto } from './auto'
import { applyWallpaper, currentWallpaper } from './wallpaper.mjs'
import { applyColorCardShell, currentColorCardShell } from './colorcard-shell.mjs'

export type Scene = {
  mode: 'scene' | 'classic'
  scene: 'coast' | 'reading'
  style: 'ink' | 'photo'
  motion: 'system' | 'off'
}
const cacheKey = 'yuanshu-scene-v1'
const key = 'yuanshu-scene-change'
const initial: Scene = { mode: 'scene', scene: 'coast', style: 'ink', motion: 'system' }
let current = initial
let revision = 0
let unsynced = false
export const sceneVersion = () => revision
export const currentScene = () => current
export const observeScene = (fn: () => void) => {
  window.addEventListener(key, fn)
  return () => window.removeEventListener(key, fn)
}

const assets = {
  coast: {
    ink: new URL('./scenes/star-tide.webp', import.meta.url).href,
    photo: new URL('./scenes/coast-photo.webp', import.meta.url).href,
  },
  reading: {
    ink: new URL('./scenes/window-reading.webp', import.meta.url).href,
    photo: new URL('./scenes/reading-photo.webp', import.meta.url).href,
  },
}
export const sceneArt = (s: Scene) => assets[s.scene][s.style]
function normalize(value: unknown): Scene {
  const s = value as Partial<Scene>
  return {
    mode: s?.mode === 'classic' ? 'classic' : 'scene',
    scene: s?.scene === 'reading' ? 'reading' : 'coast',
    style: s?.style === 'photo' ? 'photo' : 'ink',
    motion: s?.motion === 'off' ? 'off' : 'system',
  }
}

function display(s: Scene) {
  current = s
  const root = document.documentElement
  if (s.mode === 'classic') {
    delete root.dataset.scene
    delete root.dataset.sceneMotion
    root.style.removeProperty('--scene-art')
  } else {
    root.dataset.scene = s.scene
    root.dataset.sceneMotion = s.motion
    root.style.setProperty('--scene-art', 'url(' + JSON.stringify(sceneArt(s)) + ')')
  }
}

export function bootScene() {
  try {
    const saved = localStorage.getItem(cacheKey)
    if (saved) return display(normalize(JSON.parse(saved)))
    display(initial)
  } catch { display(initial) }
  try { localStorage.setItem(cacheKey, JSON.stringify(current)) } catch {}
}
function update(s: Scene) {
  display(s)
  applyWallpaper(currentWallpaper())
  applyColorCardShell(currentColorCardShell())
  try { localStorage.setItem(cacheKey, JSON.stringify(s)) } catch {}
  if (!evaluateAuto()) bootTheme()
  window.dispatchEvent(new Event(key))
}
export function restoreScene(value: unknown, version: number) {
  if (!value || version !== revision || unsynced) return
  const next = normalize(value)
  if (JSON.stringify(current) !== JSON.stringify(next)) update(next)
}

let writes = Promise.resolve()
export function saveScene(s: Scene) {
  const id = ++revision
  unsynced = true
  update(s)
  const result = writes.then(async () => {
    const prefs = await ThemeApi.saveScene(s)
    if (!prefs.immersion || JSON.stringify(normalize(prefs.immersion)) !== JSON.stringify(normalize(s))) {
      throw new Error('未同步场景')
    }
    if (id === revision) { unsynced = false; revision++ }
  })
  writes = result.catch(() => {})
  return result
}
