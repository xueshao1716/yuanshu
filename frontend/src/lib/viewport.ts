function visibleViewportHeight(): number {
  return window.visualViewport?.height ?? window.innerHeight
}

function layoutViewportHeight(): number {
  return Math.max(window.innerHeight, document.documentElement.clientHeight)
}

/** 两个壳均传 CSS 像素；仅对超过完整布局高度的异常上报保留旧版物理像素兜底。 */
export function nativeImeToCss(raw: number, layoutHeight: number, dpr: number): number {
  const height = Math.max(1, layoutHeight)
  const density = Math.max(1, dpr)
  let n = Math.max(0, Number(raw) || 0)
  if (n > height) n = n / density
  return Math.min(n, height * 0.45)
}

const KEYBOARD_THRESHOLD = 80

function isTextEditorFocused(): boolean {
  const element = document.activeElement
  return element instanceof HTMLInputElement
    || element instanceof HTMLTextAreaElement
    || element instanceof HTMLSelectElement
    || element?.getAttribute('contenteditable') === 'true'
}

/**
 * Keep a pre-IME height so an Android WebView that only reports WindowInsets
 * can be shortened without requiring the layout viewport itself to resize.
 */
function installViewportController() {
  let baseLayoutHeight = layoutViewportHeight()
  let baseWidth = window.innerWidth
  let rawImeHeight = 0
  let layoutAdjusted = false

  const update = () => {
    const focused = isTextEditorFocused()
    const layoutHeight = layoutViewportHeight()
    const visualHeight = Math.min(layoutHeight, visibleViewportHeight())
    const visualInset = Math.max(0, layoutHeight - visualHeight - (window.visualViewport?.offsetTop ?? 0))
    // 聚焦后 adjustResize 可能先于原生事件且分多帧发生。只保留基准，不单凭窗口缩小判断开键盘。
    const keepBase = focused || rawImeHeight > KEYBOARD_THRESHOLD || visualInset > KEYBOARD_THRESHOLD
    const widthChange = Math.abs(window.innerWidth - baseWidth)
    if (widthChange > 0) {
      // 旋转后系统栏会让新宽略偏离旧高。仅在显著改宽且首帧已缩短时借用旧宽；
      // overlay 或普通分屏仍按新布局实测高度计算。
      const rotatedAndResized = keepBase
        && widthChange > KEYBOARD_THRESHOLD
        && Math.abs(window.innerWidth - baseLayoutHeight) <= KEYBOARD_THRESHOLD
        && baseWidth - layoutHeight > KEYBOARD_THRESHOLD
      // 系统栏可能连续小幅改宽，已避让的短布局不能反过来成为新的完整高度。
      const stillAdjusted = layoutAdjusted && widthChange <= KEYBOARD_THRESHOLD
        && baseLayoutHeight - layoutHeight > KEYBOARD_THRESHOLD
      if (!stillAdjusted) baseLayoutHeight = rotatedAndResized ? baseWidth : layoutHeight
      baseWidth = window.innerWidth
    } else if (!keepBase || layoutHeight > baseLayoutHeight) {
      baseLayoutHeight = layoutHeight
    }

    const nativeKeyboardInset = nativeImeToCss(rawImeHeight, baseLayoutHeight, window.devicePixelRatio || 1)
    const nativeOpen = nativeKeyboardInset > KEYBOARD_THRESHOLD
    // 记录上一帧是否已经缩短，不依赖可能迟到的原生事件；首次分屏改宽仍重新测量。
    layoutAdjusted = keepBase && baseLayoutHeight - layoutHeight > KEYBOARD_THRESHOLD
    const inset = Math.max(nativeKeyboardInset, visualInset)
    const keyboardOpen = focused && inset > KEYBOARD_THRESHOLD
    // 只有布局和 visualViewport 都未避让时，才用原生 inset 缩短根布局。
    const overlay = nativeOpen && visualInset <= KEYBOARD_THRESHOLD && !layoutAdjusted
    const height = overlay ? Math.min(visualHeight, baseLayoutHeight - nativeKeyboardInset) : visualHeight

    document.documentElement.style.setProperty('--pi-viewport-height', `${height}px`)
    document.documentElement.style.setProperty('--pi-keyboard-inset', `${inset}px`)
    document.documentElement.style.setProperty('--pi-native-keyboard-inset', `${nativeKeyboardInset}px`)
    document.documentElement.classList.toggle('keyboard-open', keyboardOpen)
    document.documentElement.classList.toggle('keyboard-overlay', keyboardOpen && overlay)
    document.documentElement.classList.toggle('keyboard-native', keyboardOpen && nativeOpen)
  }

  const onNativeIme = (event: Event) => {
    const detail = (event as CustomEvent<{ height?: number }>).detail
    rawImeHeight = Number(detail?.height) || 0
    update()
  }

  const viewport = window.visualViewport
  update()
  viewport?.addEventListener('resize', update)
  viewport?.addEventListener('scroll', update)
  window.addEventListener('resize', update)
  window.addEventListener('orientationchange', update)
  window.addEventListener('yuanshu-ime', onNativeIme)
  const bridge = (window as Window & { YuanshuBridge?: {
    requestInsets?: () => void; setDarkStatusIcons?: (dark: boolean) => void
  } }).YuanshuBridge
  const refreshInsets = () => bridge?.requestInsets?.()
  const root = document.documentElement
  const syncStatusIcons = () => bridge?.setDarkStatusIcons?.(
    !root.hasAttribute('data-scene') && getComputedStyle(root).colorScheme !== 'dark')
  const themes = bridge?.setDarkStatusIcons ? new MutationObserver(syncStatusIcons) : null
  themes?.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-scene'] })
  refreshInsets()
  syncStatusIcons()
  window.addEventListener('pageshow', refreshInsets)
  document.addEventListener('focusin', update)
  document.addEventListener('focusout', update)

  return () => {
    themes?.disconnect()
    window.removeEventListener('pageshow', refreshInsets)
    viewport?.removeEventListener('resize', update)
    viewport?.removeEventListener('scroll', update)
    window.removeEventListener('resize', update)
    window.removeEventListener('orientationchange', update)
    window.removeEventListener('yuanshu-ime', onNativeIme)
    document.removeEventListener('focusin', update)
    document.removeEventListener('focusout', update)
    document.documentElement.classList.remove('keyboard-open', 'keyboard-overlay', 'keyboard-native')
    document.documentElement.style.removeProperty('--pi-viewport-height')
    document.documentElement.style.removeProperty('--pi-keyboard-inset')
    document.documentElement.style.removeProperty('--pi-native-keyboard-inset')
  }
}

/** Keep the mobile app and composer aligned with the actually visible viewport. */
export function installVisualViewportHeight(): () => void {
  return installViewportController()
}
