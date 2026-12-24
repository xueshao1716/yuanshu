import { ThemeApi } from '../api'
import { bootTheme, setScenePack } from './apply'
import { validatePack } from '../../../shared/theme-schema.mjs'
import type { ThemePack } from './pack'
import { evaluateAuto } from './auto'
import { applyWallpaper, currentWallpaper } from './wallpaper.mjs'
import { applyColorCardShell, currentColorCardShell } from './colorcard-shell.mjs'

export type Scene = {
  mode: 'scene' | 'classic'
  scene: 'coast' | 'reading'
  style: 'ink' | 'photo'
  motion: 'system' | 'off'
  pack?: ThemePack | null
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
export const sceneArt = (s: Scene) => s.pack ? s.pack.desktop || s.pack.mobile || '' : assets[s.scene][s.style]
function normalize(value: unknown): Scene {
  const s = value as Partial<Scene>
  return {
    mode: s?.mode === 'classic' ? 'classic' : 'scene',
    scene: s?.scene === 'reading' ? 'reading' : 'coast',
    style: s?.style === 'photo' ? 'photo' : 'ink',
    motion: s?.motion === 'off' ? 'off' : 'system',
    ...(s?.pack ? { pack: validatePack(s.pack) } : {}),
  }
}

function display(s: Scene) {
  current = s
  const root = document.documentElement
  setScenePack(s.mode === 'scene' ? s.pack || undefined : undefined)
  delete root.dataset.sceneTone
  delete root.dataset.sceneMaterial
  delete root.dataset.packTone
  root.style.removeProperty('--scene-mobile-art')
  if (s.mode === 'classic') {
    delete root.dataset.scene
    delete root.dataset.sceneMotion
    root.style.removeProperty('--scene-art')
  } else {
    root.dataset.scene = s.pack ? 'pack' : s.scene
    if (s.pack) {
      root.dataset.sceneMaterial = s.pack.material
      root.dataset.packTone = s.pack.tone
      if (s.pack.mobile) root.style.setProperty('--scene-mobile-art', 'url(' + JSON.stringify(s.pack.mobile) + ')')
    }
    root.dataset.sceneMotion = s.motion
    root.style.setProperty('--scene-art', sceneArt(s) ? 'url(' + JSON.stringify(sceneArt(s)) + ')' : 'none')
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

const undoKey = 'yuanshu-scene-undo-v1'
let remembered: Scene | undefined
export function previousScene() {
  if (remembered) return remembered
  try {
    const raw = sessionStorage.getItem(undoKey)
    if (raw) {
      remembered = normalize(JSON.parse(raw))
      return remembered
    }
  } catch {}
}
function rememberScene(scene?: Scene) {
  remembered = scene
  try {
    sessionStorage.removeItem(undoKey)
    if (scene) sessionStorage.setItem(undoKey, JSON.stringify(scene))
  } catch {}
}
let writes = Promise.resolve()
export function saveScene(s: Scene, undo = false) {
  s = normalize(s)
  if (!undo && JSON.stringify(current) !== JSON.stringify(s)) rememberScene(current)
  const id = ++revision
  unsynced = true
  update(s)
  const result = writes.then(async () => {
    const prefs = await ThemeApi.saveScene({ ...s, pack: s.pack || null })
    if (!prefs.immersion || JSON.stringify(normalize(prefs.immersion)) !== JSON.stringify(normalize(s))) {
      throw new Error('未同步场景')
    }
    if (id === revision) {
      if (undo) {
        rememberScene()
        window.dispatchEvent(new Event(key))
      }
      unsynced = false
      revision++
    }
  })
  writes = result.catch(() => {})
  return result
}
