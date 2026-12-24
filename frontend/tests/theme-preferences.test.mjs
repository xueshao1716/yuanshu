import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { generateTheme, SEEDS, resolveThemeId } from '../src/theme/generate.mjs'
import * as wallpaper from '../src/theme/wallpaper.mjs'
import * as shell from '../src/theme/colorcard-shell.mjs'
import { COLOR_CARDS } from '../src/theme/colorcards.mjs'

test('离开外观页只提交尚未同步的用户编辑，水合及手动同步都重置标记', () => {
  const page = readFileSync(new URL('../src/pages/Themes.tsx', import.meta.url), 'utf8')
  const sync = page.slice(page.indexOf('const pending ='), page.indexOf('const setDensity ='))
  assert.ok(sync.includes('if (pending.current !== undefined) void saveAll(false)'))
  assert.ok(sync.slice(0, sync.indexOf('const saveAll')).includes('pending.current = undefined'))
  assert.ok(sync.slice(sync.indexOf('const saveAll')).includes('pending.current = undefined'))
})

test('自动配色下改主色不更换手动主题或触发手动覆盖', () => {
  const page = readFileSync(new URL('../src/pages/Themes.tsx', import.meta.url), 'utf8')
  const edit = page.slice(page.indexOf('const selectAccent ='), page.indexOf('const onExt ='))
  assert.ok(edit.includes('persistTheme(currentTheme().theme, next)'))
  assert.ok(edit.includes('evaluateAuto()') && !edit.includes('applyTheme('))
})

function fixture() {
  const saved = new Map([['pi_theme', 'mist'], ['pi_theme_migrated_20260910', '1']])
  const exports = {}
  const script = ts.transpileModule(readFileSync(new URL('../src/theme/apply.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
  const localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) }
  const tokens = {}
  const document = { documentElement: { dataset: {}, style: { setProperty(k, v) { tokens[k] = v } } } }
  let nativeUpdates = 0, writes = 0
  vm.runInNewContext(script, { exports, localStorage, document, window: { dispatchEvent() {} }, CustomEvent: class {}, require: name => {
    if (name.includes('native-sync')) return { syncNativeTheme() { nativeUpdates++ } }
    if (name.includes('generate')) return { generateTheme, SEEDS, resolveThemeId }
    if (name.includes('wallpaper')) return { persistWallpaper() {} }
    return { ThemeApi: { save: async () => { writes++ } } }
  } })
  return { exports, saved, nativeUpdates: () => nativeUpdates, writes: () => writes, tokens, dataset: document.documentElement.dataset }
}
test('light scenes use dark ink and keep their illustration', () => {
  const { exports, tokens, dataset } = fixture()
  for (const scene of ['coast','reading']) {
    Object.assign(dataset,{scene,sceneTone:'light'})
    exports.bootTheme()
    assert.match(tokens['--pi-bg'],/^#f/i)
    assert.match(tokens['--pi-text'],/^#[123]/i)
    assert.equal(dataset.scene,scene)
  }
})
test('both immersive palettes survive hydration and classic edits; classic restores density and accent', () => {
  const { exports, tokens, dataset } = fixture()
  for (const scene of ['coast','reading']) {
    dataset.scene = scene
    exports.bootTheme()
    const expected = { ...tokens }
    exports.restoreThemePreferences({theme:'mist', accent:'#0B8A54', densities:{mist:0.074}})
    exports.applyThemeVars('obsidian', '#ffddee')
    assert.equal(dataset.theme, undefined)
    assert.deepEqual(tokens, expected)
  }
  delete dataset.scene
  exports.bootTheme()
  assert.equal(dataset.theme, 'mist')
  assert.deepEqual(tokens, generateTheme({...SEEDS.mist,accent:'#0B8A54',step:0.074}))
})
test('a remote explicit wood choice wins over a locally migrated default without saving remotely', () => {
  const { exports, saved, nativeUpdates, writes } = fixture()
  exports.restoreThemePreferences({ theme: 'wood', accent: '#0B8A54' })
  assert.equal(writes(), 0)
  assert.equal(nativeUpdates(), 1)
  assert.equal(exports.currentTheme().theme, 'shuimo')
  assert.equal(saved.get('pi_theme'), 'shuimo')
})
test('legacy local wood is an explicit choice, not a trigger for a silent theme rewrite', () => {
  const { exports, saved } = fixture()
  saved.set('pi_theme', 'wood')
  saved.delete('pi_theme_migrated_20260910')
  assert.equal(exports.currentTheme().theme, 'shuimo')
})

test('legacy local palette does not opt into classic; switching restores wallpaper and shell tint without erasing them', () => {
  const saved = new Map([['pi_theme','mist'],['pi_wallpaper','wall.webp'],['pi_color_card',COLOR_CARDS[0].id]])
  const classes = new Set()
  const root = { dataset: {}, style: { setProperty() {}, removeProperty() {} } }
  const document = { documentElement: root, getElementById: () => null,
    body: { classList: { add: k => classes.add(k), remove: k => classes.delete(k), toggle: (k,on) => on ? classes.add(k) : classes.delete(k) } } }
  const localStorage = { getItem: k => saved.get(k), setItem: (k,v) => saved.set(k,v) }
  const exports = {}
  const source = readFileSync(new URL('../src/theme/scene.ts', import.meta.url),'utf8').replaceAll('import.meta.url', JSON.stringify(import.meta.url))
  const code = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText
  const deps = {'./apply':{bootTheme(){}}, './auto':{evaluateAuto:()=>null},'./wallpaper.mjs':wallpaper,'./colorcard-shell.mjs':shell}
  const prev = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:localStorage})
  globalThis.document = document
  try {
    deps['./apply'].setScenePack = () => {}
    vm.runInNewContext(code, {exports,require:k=>deps[k],localStorage,document,URL,Event,window:{dispatchEvent(){}}})
    exports.bootScene()
    assert.equal(root.dataset.scene,'coast')
    wallpaper.applyWallpaper(wallpaper.currentWallpaper())
    shell.applyColorCardShell(shell.currentColorCardShell())
    assert.equal(classes.size,0)
    exports.restoreScene({mode:'classic'},0)
    assert.ok(classes.has('has-wallpaper') && classes.has('has-color-card'))
    exports.bootScene()
    assert.equal(root.dataset.scene,undefined)
    exports.restoreScene({mode:'scene',scene:'reading'},0)
    assert.equal(classes.size,0)
    assert.equal(saved.get('pi_wallpaper'),'wall.webp')
    assert.equal(saved.get('pi_color_card'),COLOR_CARDS[0].id)
  } finally {
    delete globalThis.document
    if (prev) Object.defineProperty(globalThis,'localStorage',prev)
    else delete globalThis.localStorage
  }
})
