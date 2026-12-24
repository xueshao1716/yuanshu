import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const CATALOG = [
  { id: 'mist', light: true },
  { id: 'shuimo', light: true },
  { id: 'obsidian' },
  { id: 'qiaojian' },
]

function load() {
  const saved = new Map()
  const applied = []
  const exported = {}
  const localStorage = {
    getItem: k => (saved.has(k) ? saved.get(k) : null),
    setItem: (k, v) => saved.set(k, String(v)),
    removeItem: k => saved.delete(k),
  }
  const applyThemeVars = (theme, accent) => applied.push({ theme, accent })
  const stubs = {
    './apply': { applyThemeVars, currentTheme: () => ({ theme: 'mist', accent: '#0B8A54' }) },
    './palettes': { THEME_CATALOG: CATALOG },
    '../api': { ThemeApi: { saveAuto: () => Promise.resolve() } },
  }
  const code = ts.transpileModule(readFileSync(new URL('../src/theme/auto.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText
  const noop = () => {}
  const listeners = new Map()
  const window = {
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    addEventListener: (type, fn) => { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn) },
    dispatchEvent: e => { for (const fn of listeners.get(e.type) || []) fn(e) },
  }
  const fire = (type, detail) => window.dispatchEvent({ type, detail })
  const dataset = {}
  vm.runInNewContext(code, {
    module: { exports: exported },
    exports: exported,
    localStorage,
    window,
    document: { documentElement: { dataset, style: { setProperty: noop } } },
    setInterval: () => 0,
    clearInterval: noop,
    CustomEvent: class {},
    require: name => stubs[name],
  })
  return { t: exported, saved, applied, fire, dataset }
}

const at = (h, m = 0) => new Date(2026, 10, 17, h, m, 0)

test('关闭自动后恢复主题包手选明暗，定时检查不清除', () => {
  const { t, dataset } = load()
  Object.assign(dataset,{scene:'pack',packTone:'light'})
  t.setAutoClock(() => at(22))
  t.updateAutoConfig({mode:'time'},false)
  assert.equal(dataset.sceneTone,'dark')
  t.updateAutoConfig({mode:'off'},false)
  t.evaluateAuto()
  assert.equal(dataset.sceneTone,'light')
})

test('场景跟随时段但不覆盖经典偏好；返回经典按当前时段接管', () => {
  const { t, dataset, applied, fire } = load()
  dataset.scene = 'reading'
  t.setAutoClock(() => at(22))
  t.updateAutoConfig({ mode: 'time' }, false)
  t.startThemeAuto()
  assert.equal(dataset.sceneTone, 'dark')
  assert.equal(t.evaluateAuto(at(12)).dir, 'light')
  assert.equal(dataset.sceneTone, 'light')
  assert.equal(dataset.scene, 'reading')
  assert.equal(applied.at(-1).theme, 'mist')
  delete dataset.scene
  assert.equal(t.evaluateAuto().theme, 'obsidian')
  assert.equal(dataset.sceneTone, undefined)
  applied.length = 0
  fire('pi-theme-prefs-restored', { auto: t.getAutoConfig() })
  assert.equal(applied.at(-1)?.theme, 'obsidian')
})

test('场景系统浅色、多个深色时段、关闭恢复原貌', () => {
  const { t, dataset } = load()
  dataset.scene = 'coast'
  t.updateAutoConfig({mode:'system'}, false)
  assert.equal(dataset.sceneTone, 'light')
  t.updateAutoConfig({mode:'time', windows:[{from:'12:00',to:'13:30'},{from:'09:60',to:'11:00'}]},false)
  assert.equal(t.getAutoConfig().windows.length,1)
  for (const [h,m,dir] of [[12,0,'dark'],[13,30,'light'],[23,0,'dark'],[6,59,'dark']]) {
    assert.equal(t.evaluateAuto(at(h,m)).dir,dir)
  }
  t.updateAutoConfig({mode:'off'}, false)
  assert.equal(dataset.sceneTone,undefined)
})

test('在场景里经过深色窗口也要清除过期的经典手选覆盖', () => {
  const {t,fire,dataset} = load()
  t.setAutoClock(()=>at(11))
  t.updateAutoConfig({mode:'time',windows:[{from:'12:00',to:'13:30'}]},false)
  t.startThemeAuto()
  fire('pi-theme-manual',{theme:'obsidian'})
  dataset.scene='coast'
  t.evaluateAuto(at(12))
  delete dataset.scene
  assert.equal(t.evaluateAuto(at(15)).dir,'light')
})

test('跨端删除最后一个附加时段，回前台立即同步', () => {
  const {t} = load()
  t.updateAutoConfig({mode:'time',windows:[{from:'12:00',to:'13:30'}]},false)
  t.resumeAuto({mode:'time'}, t.autoVersion())
  assert.equal(t.evaluateAuto(at(12)).dir,'light')
})
test('休眠跨过整个午休窗口仍能清除覆盖', () => {
  const {t,fire} = load()
  t.setAutoClock(()=>at(11))
  t.updateAutoConfig({mode:'time',windows:[{from:'12:00',to:'13:30'}]},false)
  t.startThemeAuto()
  fire('pi-theme-manual',{theme:'obsidian'})
  assert.equal(t.evaluateAuto(at(15)).dir,'light')
})
test('normalizeAuto 把垃圾配置收回默认值', () => {
  const { t } = load()
  assert.deepEqual({ ...t.normalizeAuto({ mode: 'nonsense', from: '25:99', to: 'ab' }) }, {
    mode: 'off', light: 'mist', dark: 'obsidian', from: '19:00', to: '07:00',
  })
})

test('经典模式关闭自动切换时立即恢复手动配色', () => {
  const { t, applied } = load()
  t.setAutoClock(() => at(22))
  t.updateAutoConfig({ mode: 'time' }, false)
  assert.equal(applied.at(-1).theme, 'obsidian')
  t.updateAutoConfig({ mode: 'off' }, false)
  assert.equal(applied.at(-1).theme, 'mist')
})

test('inDarkWindow 处理跨午夜与 from===to', () => {
  const { t } = load()
  assert.equal(t.inDarkWindow(at(23), '19:00', '07:00'), true)
  assert.equal(t.inDarkWindow(at(6, 59), '19:00', '07:00'), true)
  assert.equal(t.inDarkWindow(at(7), '19:00', '07:00'), false)
  assert.equal(t.inDarkWindow(at(12), '19:00', '07:00'), false)
  assert.equal(t.inDarkWindow(at(9), '08:00', '18:00'), true)
  assert.equal(t.inDarkWindow(at(19), '08:00', '18:00'), false)
  assert.equal(t.inDarkWindow(at(23), '12:00', '12:00'), false)
})

test('off 模式不接管，也不碰任何主题变量', () => {
  const { t, applied } = load()
  assert.equal(t.evaluateAuto(at(23)), null)
  assert.equal(applied.length, 0)
})

test('time 模式：22:00 落到深色主题，12:00 落到浅色主题', () => {
  const { t, saved, applied } = load()
  t.updateAutoConfig({ mode: 'time', from: '19:00', to: '07:00' }, false)
  assert.deepEqual(JSON.parse(saved.get('pi_theme_auto')), {
    mode: 'time', light: 'mist', dark: 'obsidian', from: '19:00', to: '07:00',
  })
  const night = t.evaluateAuto(at(22))
  assert.equal(night.dir, 'dark')
  assert.equal(night.theme, 'obsidian')
  const noon = t.evaluateAuto(at(12))
  assert.equal(noon.dir, 'light')
  assert.equal(noon.theme, 'mist')
  // 自动接管只做运行时覆盖：不改用户手动选择
  assert.equal(saved.get('pi_theme'), undefined)
  assert.deepEqual(applied.slice(-2).map(a => a.theme), ['obsidian', 'mist'])
})

test('手动选的浅色在深色时段里被保留，时段一换自动重新接管', () => {
  const { t, saved, fire } = load()
  t.updateAutoConfig({ mode: 'time' }, false) // 默认 19:00-07:00
  t.setAutoClock(() => at(22)) // 钉住"现在 22 点"：手动选择走事件回调，拿不到调用方的时间
  t.startThemeAuto()
  fire('pi-theme-manual', { theme: 'shuimo' }) // 22 点档里手动选浅色
  const ov = JSON.parse(saved.get('pi_theme_auto_override'))
  assert.deepEqual(ov, { dir: 'light', natural: 'dark', until:at(7).getTime()+86400000 })
  const state = t.evaluateAuto(at(22))
  assert.equal(state.theme, 'shuimo')
  assert.equal(state.overridden, true)
  // 手动选浅色会把浅色档位改成这套主题，白天自然方向就是它
  assert.equal(JSON.parse(saved.get('pi_theme_auto')).light, 'shuimo')
  // 走到白天，自然方向变成 light，覆盖作废
  const day = t.evaluateAuto(at(12))
  assert.equal(day.overridden, false)
  assert.equal(day.theme, 'shuimo')
  assert.equal(saved.get('pi_theme_auto_override'), undefined)
})

test('自动状态查询不产生副作用', () => {
  const { t, applied } = load()
  t.updateAutoConfig({ mode: 'time' }, false)
  applied.length = 0
  const s = t.autoState(at(23))
  assert.equal(s.theme, 'obsidian')
  assert.equal(s.mode, 'time')
  assert.equal(applied.length, 0)
})

test('system 模式：跟随 prefers-color-scheme 亮/暗切换', () => {
  // load 的 matchMedia stub 固定 matches:false（系统浅色）→ 应落浅色档位
  const ctx = load()
  ctx.t.updateAutoConfig({ mode: 'system' }, false)
  const noon = new Date(2026, 10, 17, 12, 0, 0)
  const s = ctx.t.autoState(noon)
  assert.equal(s.mode, 'system')
  assert.equal(s.dir, 'light')
  assert.equal(s.theme, 'mist')
  assert.equal(s.overridden, false)
  // evaluateAuto 按系统方向应用对应主题（浅色档位）
  const st = ctx.t.evaluateAuto(noon)
  assert.equal(st.dir, 'light')
  assert.equal(st.theme, 'mist')
  // 配置持久化为 system
  assert.equal(JSON.parse(ctx.saved.get('pi_theme_auto')).mode, 'system')
  // off 切回：evaluateAuto 不再接管（配置存为 off 默认值，而非删除）
  ctx.t.updateAutoConfig({ mode: 'off' }, false)
  assert.equal(ctx.t.evaluateAuto(noon), null)
  assert.equal(JSON.parse(ctx.saved.get('pi_theme_auto')).mode, 'off')
})
