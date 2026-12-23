import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

function source(path) {
  const file = new URL('../src/' + path, import.meta.url)
  assert.ok(existsSync(file), '缺少 ' + path)
  return readFileSync(file, 'utf8')
}

test('装饰层不重复加载主图，不占用交互或逐帧执行 JS', () => {
  const component = source('components/HomeAtmosphere.tsx')
  const css = source('theme/home-atmosphere.css')
  assert.ok(component.includes('aria-hidden="true"') && component.includes('home-atmosphere.css'))
  assert.ok(css.includes('pointer-events: none'))
  for (const token of ['<img', 'url(', 'fetch(', 'setInterval(', 'requestAnimationFrame(']) {
    assert.ok(!(component + css).includes(token), token)
  }
})

test('离屏、切后台和省流量时撤销动效许可，卸载时清理监听', () => {
  const component = source('components/HomeAtmosphere.tsx')
  const gate = component.split('\n').find(line => line.includes('toggleAttribute('))
  for (const token of ['data-active', 'inView', '!document.hidden', '!connection?.saveData']) {
    assert.ok(gate?.includes(token), token)
  }
  for (const method of ['addEventListener', 'removeEventListener']) {
    assert.ok(component.includes("document." + method + "('visibilitychange'"))
    assert.ok(component.includes("connection?." + method + "?.('change'"), '网络变化通知接口可选')
  }
  assert.ok(component.includes('isIntersecting') && component.includes('disconnect()'))
})

test('所有循环仅在允许动态且非轻量模式时开启，流星仅限星海', () => {
  const css = source('theme/home-atmosphere.css')
  const media = css.indexOf('@media (prefers-reduced-motion: no-preference)')
  assert.ok(media >= 0 && !css.slice(0, media).includes('infinite'))
  const rules = css.slice(media).split('}').filter(rule => rule.includes('infinite'))
  for (const rule of rules) {
    assert.ok(rule.includes('[data-scene-motion=system]:not([data-lite])') && rule.includes('[data-active]'), rule)
    if (rule.includes('ys-meteor')) assert.ok(rule.includes('[data-scene=coast]'))
  }
  assert.ok(rules.some(rule => rule.includes('ys-meteor 17s')))
  assert.ok(rules.some(rule => rule.includes('[data-scene=reading]') && rule.includes('ys-dust')))
  assert.ok(rules.some(rule => rule.includes('[data-scene=coast]') && rule.includes('ys-twinkle')))
})

test('关闭动效仍保留时段和工作状态的环境光', () => {
  const css = source('theme/home-atmosphere.css').split('@media (prefers-reduced-motion')[0]
  for (const period of ['morning', 'day', 'dusk', 'night']) assert.ok(css.includes('[data-period=' + period + ']'))
  for (const state of ['idle', 'working', 'ready', 'decision']) assert.ok(css.includes('[data-presence=' + state + ']'))
})
