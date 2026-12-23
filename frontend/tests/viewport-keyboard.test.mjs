import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { installVisualViewportHeight } from '../src/lib/viewport.ts'

function setup(t, { visual = true } = {}) {
  const properties = new Map()
  const classes = new Set()
  const root = {
    clientHeight: 844,
    style: {
      setProperty: (name, value) => properties.set(name, value),
      removeProperty: name => properties.delete(name),
    },
    classList: {
      toggle: (name, on) => on ? classes.add(name) : classes.delete(name),
      remove: (...names) => names.forEach(name => classes.delete(name)),
    },
  }
  const viewport = visual ? Object.assign(new EventTarget(), { height: 844, offsetTop: 0 }) : null
  const window = Object.assign(new EventTarget(), {
    innerWidth: 390, innerHeight: 844, devicePixelRatio: 3, visualViewport: viewport,
  })
  const document = Object.assign(new EventTarget(), { documentElement: root, activeElement: null })
  const globals = { window, document, HTMLInputElement: class {}, HTMLTextAreaElement: class {}, HTMLSelectElement: class {} }
  const previous = new Map(Object.keys(globals).map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
  Object.assign(globalThis, globals)
  let dispose = installVisualViewportHeight()
  t.after(() => {
    dispose()
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else delete globalThis[name]
    }
  })
  return {
    reinstall() {
      dispose()
      dispose = installVisualViewportHeight()
    },
    focus(on = true) {
      document.activeElement = on ? new HTMLTextAreaElement() : null
      document.dispatchEvent(new Event(on ? 'focusin' : 'focusout'))
    },
    resize(height, width = window.innerWidth) {
      window.innerWidth = width
      window.innerHeight = root.clientHeight = height
      if (viewport) viewport.height = height
      window.dispatchEvent(new Event('resize'))
    },
    visualResize(height) {
      viewport.height = height
      viewport.dispatchEvent(new Event('resize'))
    },
    ime(height) {
      window.dispatchEvent(new CustomEvent('yuanshu-ime', { detail: { height, visible: height > 0 } }))
    },
    check(height, open, overlay = false, native = 0) {
      assert.equal(properties.get('--pi-viewport-height'), height + 'px')
      assert.equal(properties.get('--pi-native-keyboard-inset'), native + 'px')
      assert.equal(classes.has('keyboard-open'), open)
      assert.equal(classes.has('keyboard-overlay'), overlay)
      assert.equal(classes.has('keyboard-native'), open && native > 0)
    },
  }
}

test('adjustResize 先于 IME：保留聚焦前高度，连续多帧和重复上报只避让一次', t => {
  const page = setup(t)
  page.focus()
  page.resize(710)
  page.resize(544)
  page.ime(300)
  page.check(544, true, false, 300)
  page.ime(300)
  page.check(544, true, false, 300)
  page.ime(0)
  page.check(544, false)
  page.resize(844)
  page.check(844, false)
  page.resize(564)
  page.ime(280)
  page.check(564, true, false, 280)
  page.ime(0)
})

test('无 visualViewport：原生先到按覆盖模式计算，随后布局缩短和先恢复均不重复扣减', t => {
  const page = setup(t, { visual: false })
  page.focus()
  page.ime(300)
  page.check(544, true, true, 300)
  page.resize(544)
  page.check(544, true, false, 300)
  page.resize(844)
  page.ime(0)
  page.check(844, false)
})

test('visualViewport 已避让时采用实测高度，关闭时等待可见视口恢复', t => {
  const page = setup(t)
  page.focus()
  page.visualResize(530)
  page.check(530, true)
  page.ime(300)
  page.check(530, true, false, 300)
  page.ime(0)
  page.check(530, true)
  page.visualResize(844)
  page.check(844, false)
})

test('旋转时丢弃旧方向基准，横屏与转回竖屏均能按 overlay 避让', t => {
  const page = setup(t)
  page.focus()
  page.ime(300)
  page.resize(390, 844)
  page.ime(150)
  page.check(240, true, true, 150)
  page.resize(844, 390)
  page.ime(300)
  page.check(544, true, true, 300)
  page.ime(0)
})

for (const width of [844, 843, 820]) {
  test(`旋转到 ${width}×240 时已完成 adjustResize，系统栏差值不导致重复避让`, t => {
    const page = setup(t)
    page.focus()
    page.ime(300)
    page.resize(544)
    page.resize(240, width)
    page.ime(150)
    page.check(240, true, false, 150)
    page.ime(0)
    page.resize(390)
    page.check(390, false)
  })
}

test('旋转并连续改宽后才首次上报键盘高度，不重复避让', t => {
  const page = setup(t)
  page.focus()
  for (const width of [844, 843, 820]) {
    page.resize(240, width)
    page.check(240, false)
  }
  page.ime(150)
  page.check(240, true, false, 150)
  page.resize(390)
  page.ime(0)
  page.check(390, false)
})

test('横屏已避让后连续小幅改宽保持基准，收起后可恢复和分屏', t => {
  const page = setup(t)
  page.focus()
  page.ime(300)
  page.resize(544)
  for (const width of [844, 843, 820]) {
    page.resize(240, width)
    page.ime(150)
    page.check(240, true, false, 150)
  }
  page.ime(0)
  page.resize(390)
  page.check(390, false)
  page.resize(300, 780)
  page.ime(120)
  page.check(180, true, true, 120)
})

test('宽高近似互换但布局未避让时，用真实横屏高度计算 overlay；分屏另建基准', t => {
  const page = setup(t)
  page.focus()
  page.ime(300)
  page.resize(366, 820)
  page.ime(150)
  page.check(216, true, true, 150)
  page.resize(400, 560)
  page.check(250, true, true, 150)
  page.ime(0)
  page.check(400, false)
})

test('普通窗口同宽缩放不触发键盘；重新聚焦后按新基准计算', t => {
  const page = setup(t)
  page.focus()
  page.resize(600)
  page.check(600, false)
  page.resize(844)
  page.check(844, false)
  page.focus(false)
  page.resize(690)
  page.focus()
  page.ime(240)
  page.check(450, true, true, 240)
  page.ime(0)
})

test('控制器重装后不继承上一实例的原生键盘高度', t => {
  const page = setup(t)
  page.focus()
  page.ime(300)
  page.reinstall()
  page.check(844, false)
})

test('收起底栏的样式与移动布局断点一致，覆盖 844px 横屏', () => {
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
  const rule = css.indexOf('html.keyboard-open .mobile-tab-bar')
  const media = css.slice(css.lastIndexOf('@media', rule), rule).split('\n')[0]
  assert.ok(media.includes('max-width: 899px'), media)
  assert.ok(css.slice(rule, css.indexOf('}', rule)).includes('display: none'))
})

test('横屏键盘打开时仅收紧移动聊天消息区，给安全区、标题和输入区留足高度', () => {
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
  const start = css.indexOf('html.keyboard-open .mobile-chat-root .chat-scroll-region {')
  assert.notEqual(start, -1, '需覆盖 premium.css 的 84px 底部留白')
  const rule = css.slice(start, css.indexOf('}', start))
  const padding = Number.parseFloat(rule.split('padding-block:')[1])
  // Edge 844×390：键盘 150，原生安全区 24，标题 56，输入区 123。
  assert.ok(2 * padding <= 390 - 150 - 24 - 56 - 123, rule)
  assert.ok(rule.includes('padding-block: ' + padding + 'px;'))
  assert.ok(rule.includes('scroll-padding-bottom: ' + padding + 'px;'))
})

test('移动键盘打开时网页公仔和外层不挡发送，已展开的陪伴面板仍可点击', () => {
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
  const mobile = css.split('@media (max-width: 899px) {').find(block => block.includes('html.keyboard-open .mobile-tab-bar'))
  const rules = mobile.split('\n}')[0]
  assert.ok(rules.includes('html.keyboard-open .xiaoyu-widget { visibility: hidden; }'))
  assert.ok(rules.includes('html.keyboard-open .xiaoyu-companion { pointer-events: none; }'))
  assert.ok(rules.includes('html.keyboard-open .xiaoyu-companion > :is(.xiaoyu-panel, .companion-bubble) { pointer-events: auto; }'))
})
