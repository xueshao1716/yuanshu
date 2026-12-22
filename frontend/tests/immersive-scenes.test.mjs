import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { initThemePrefs, loadThemePrefs, saveThemePrefs } from '../../engine/theme-prefs.mjs'
const src = f => readFileSync(new URL('../src/'+f, import.meta.url), 'utf8')
test('fresh install gets coast illustration; a saved classic theme stays classic', () => {
 const dir = mkdtempSync(join(tmpdir(), 'yuanshu-scenes-'))
 try {
  initThemePrefs(join(dir,'prefs.json'))
  const initial = {mode:'scene',scene:'coast',style:'ink',motion:'system'}
  assert.deepEqual(loadThemePrefs().immersion, initial)
  saveThemePrefs({immersion:{style:'photo',scene:'reading'},wallpaper:'classic'})
  saveThemePrefs({theme:'mist',auto:{mode:'system'}})
  saveThemePrefs({immersion:{motion:'off',scene:'https://invalid',extra:1}})
  assert.deepEqual(loadThemePrefs().immersion,{...initial,scene:'reading',style:'photo',motion:'off'})
  assert.equal(loadThemePrefs().wallpaper,'classic')
  assert.equal(loadThemePrefs().auto.mode,'system')
  saveThemePrefs({immersion:{mode:'classic'}})
  assert.equal(loadThemePrefs().immersion.mode,'classic')
  writeFileSync(join(dir,'prefs.json'),JSON.stringify({theme:'wood',wallpaper:'existing'}))
  assert.equal(loadThemePrefs().immersion.mode,'classic')
 } finally {rmSync(dir,{recursive:true,force:true})}
})
test('failed scene persistence cannot be reported as synchronized', () => {
 const dir = mkdtempSync(join(tmpdir(), 'yuanshu-scene-error-'))
 try {
  const file = join(dir, 'blocked')
  writeFileSync(file, 'not a directory')
  initThemePrefs(join(file, 'prefs.json'))
  assert.throws(() => saveThemePrefs({immersion:{scene:'reading'}}))
 } finally {initThemePrefs(null); rmSync(dir,{recursive:true,force:true})}
})
test('desktop and mobile both expose login and model management with real controls',()=>{
 for(const name of ['AppLayout.tsx','components/shell/MobileMoreMenu.tsx']){
  const s=src(name)
  for(const title of ['登录管理','模型管理'])assert.ok(s.includes(title),name+' / '+title)
  assert.ok(s.includes("nav('models')")||s.includes("openRoute('models')"))
 }
 const profile=src('components/onboarding/ProfileManager.tsx')
 assert.ok(profile.includes('aria-label="登录管理"'))
 assert.ok(profile.includes('<PairLoginCard'))
 assert.ok(profile.includes('访问令牌'))
})
test('scene picker, boot and remote hydration use the same scene setting',()=>{
 assert.ok(src('pages/Themes.tsx').includes('<ScenePicker'))
 assert.ok(src('main.tsx').includes('bootScene()'))
 assert.ok(src('hooks/useThemePreferences.ts').includes('restoreScene('))
})
