import { useEffect, useState } from 'react'
import { ThemeApi, ColorApi } from '../api'
import { restoreThemePreferences } from '../theme/apply'
import { restoreScene, sceneVersion } from '../theme/scene'
import { autoVersion, resumeAuto } from '../theme/auto'
import { applyColorCardShell, currentColorCardShell, persistColorCardShell } from '../theme/colorcard-shell.mjs'

// Hydrate before either client mounts its controls; reading preferences must never save them.
// 全局创作配色卡（左/右栏的色纱）也在这条水合路径上：晚一步应用就会闪一下原来的灰。
export function useThemePreferences(authed: boolean) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!authed) { setReady(false); return }
    let alive = true
    // 先按本地缓存立刻上色：不发请求、不会闪；接口拿到之后再以服务端那份为准。
    // （网络慢/失败时也能保住色纱——只靠接口的话一次失败就整片回到灰的。）
    applyColorCardShell(currentColorCardShell())
    // 两条水合并行：主题（界面）与全局创作配色卡（壳层色纱 + 出图色调）
    const colorReady = ColorApi.get()
      .then(prefs => { if (alive && prefs) persistColorCardShell(prefs.colorCardId || '') })
      .catch(() => {})
    let request = 0
    let hydrated = false
    // Large background pairs can continue loading after the cached shell opens.
    let edited = false
    const onEdit = () => { edited = true }
    window.addEventListener('pi-theme-manual', onEdit)
    const hydrate = () => {
      const version = sceneVersion(), auto = autoVersion(), id = ++request
      return ThemeApi.get().then(preferences => {
        if (alive && preferences && request === id) {
          if (!hydrated && !edited && auto === autoVersion() && version === sceneVersion()) {
            restoreThemePreferences(preferences)
          } else resumeAuto(preferences.auto, auto)
          hydrated = true
          restoreScene(preferences.immersion, version)
        }
      })
      .catch(() => {
        if (alive && request === id && !hydrated) {
          window.dispatchEvent(new CustomEvent('pi:toast', {detail:{msg:'外观同步未完成，暂用本机设置',tone:'error'}}))
        }
      })
    }
    const themeReady = hydrate()
    const resume = () => { if (!document.hidden) void hydrate() }
    document.addEventListener('visibilitychange', resume)
    const timer = setTimeout(() => { if (alive) setReady(true) }, 2500)
    Promise.all([colorReady, themeReady]).finally(() => { clearTimeout(timer); if (alive) setReady(true) })
    return () => {
      alive = false
      clearTimeout(timer)
      window.removeEventListener('pi-theme-manual', onEdit)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [authed])
  return ready
}
