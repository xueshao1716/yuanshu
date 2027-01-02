import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { parseHTML } from 'linkedom'

// 用真实 React 挂载手机提示，只替换原生桥、登录态和网络边界。
const file = new URL('../../frontend/src/components/shell/AppUpdateNotice.tsx', import.meta.url)
const require = createRequire(file)
const ts = require('typescript')
const { act, createElement } = require('react')
const { createRoot } = require('react-dom/client')
const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: {
  target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
} })

async function mount(t, version, initial) {
  const { window, document } = parseHTML('<html><body><main></main></body></html>')
  const store = new Map()
  Object.assign(globalThis, { window, document, CustomEvent: window.CustomEvent, IS_REACT_ACT_ENVIRONMENT: true,
    YuanshuUpdate: { version: () => version }, localStorage: { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) } })
  document.visibilityState = 'visible'
  let reply = initial
  const exports = {}
  const api = async path => {
    assert.equal(path, '/api/app/latest')
    return reply
  }
  new Function('require', 'exports', outputText)(id => {
    if (id === '../../api') return { api }
    if (id === '../../store') return { useApp: () => ({ authed: true }) }
    return require(id)
  }, exports)
  const el = document.querySelector('main')
  const root = createRoot(el)
  t.after(async () => { await act(async () => root.unmount()) })
  await act(async () => root.render(createElement(exports.default)))
  return {
    el, available: exports.availableApk,
    async check(data = initial, manual = true) {
      reply = data
      await act(async () => {
        if (manual) window.dispatchEvent(new window.Event(exports.APK_SHOW_EVENT))
        else document.dispatchEvent(new window.Event('visibilitychange'))
      })
      return el.textContent
    },
  }
}

const feed = (version, notify = '3.18.7') => ({ ok: true, workbenchVersion: '3.18.7', notify,
  android: version ? { version, size: 1000000, builtAt: '2026-12-26', url: '/api/app/apk' } : null })

test('手机比正式源新：显示三个版本，不误报最新或推荐降级', async t => {
  const ui = await mount(t, '3.16.0', feed('3.15.0'))
  const text = await ui.check()
  for (const part of ['3.16.0', '3.15.0', '3.18.7', '高于']) assert.ok(text.includes(part), text)
  assert.doesNotMatch(text, /已是最新|下载并安装/)
  assert.equal(ui.available(), '')
})

test('同版但工作台更高：说明尚无对应手机包；三者同步才提示最新', async t => {
  const ui = await mount(t, '3.15.0', feed('3.15.0'))
  assert.match(await ui.check(), /尚无对应/)
  assert.match(await ui.check({ ...feed('3.15.0'), workbenchVersion: '3.15.0' }), /已是最新/)
  assert.match(await ui.check(feed(null)), /暂无安装包/)
  assert.match(await ui.check(feed('unknown')), /检查失败/)
  assert.match(await ui.check({ ok: false, android: null }), /检查失败/)
})

test('自动发现正式新版会替换旧提示；忽略不影响手动检查和菜单', async t => {
  const ui = await mount(t, '3.16.0', feed('3.15.0'))
  await ui.check()
  const next = feed('3.18.7')
  assert.match(await ui.check(next, false), /下载并安装/)
  await act(async () => Array.from(ui.el.querySelectorAll('button')).find(b => b.textContent === '这版不提醒').click())
  assert.equal(await ui.check(next, false), '')
  assert.equal(ui.available(), '3.18.7')
  assert.match(await ui.check(next), /下载并安装/)
})

test('旧工作台仍能检测；小更新只标记菜单，手动可打开', async t => {
  const old = feed('3.18.6', '3.15.0')
  delete old.workbenchVersion
  const ui = await mount(t, '3.16.0', old)
  assert.equal(ui.el.textContent, '')
  assert.equal(ui.available(), '3.18.6')
  assert.match(await ui.check(), /下载并安装/)
})

test('慢速旧响应不能覆盖新一次手动检查的结果', async t => {
  const ui = await mount(t, '3.16.0', feed(null))
  const pending = Promise.withResolvers()
  await ui.check(pending.promise, false)
  await ui.check(feed('3.18.7'))
  await act(async () => pending.resolve(feed('3.15.0')))
  assert.equal(ui.available(), '3.18.7')
  assert.match(ui.el.textContent, /下载并安装/)
})

test('手动检查在途时切回前台不丢结果；异常响应清除旧安装入口', async t => {
  const ui = await mount(t, '3.16.0', feed(null))
  const pending = Promise.withResolvers()
  await ui.check(pending.promise)
  await ui.check(feed(null), false)
  await act(async () => pending.resolve(feed('3.18.7', '3.15.0')))
  assert.match(ui.el.textContent, /下载并安装/)
  assert.match(await ui.check({ ok: true, android: { version: '3.18.7', size: 0 } }), /检查失败/)
  assert.equal(ui.available(), '')
})

test('公仔的代码更新明确标注工作台，不冒充手机更新', () => {
  const panel = readFileSync(new URL('../xiaoyu/WidgetPanel.tsx', file), 'utf8')
  assert.ok(panel.includes('检查工作台更新'))
})
