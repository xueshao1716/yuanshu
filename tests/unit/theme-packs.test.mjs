import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { validatePack } from '../../shared/theme-schema.mjs'
import { themeLibrary, designPack } from '../../engine/theme-packs.mjs'
import { initThemePrefs, saveThemePrefs, loadThemePrefs } from '../../engine/theme-prefs.mjs'

const pack = {version:1, name:'航海', light:{bg:'#f5f7fa',text:'#162534',accent:'#125488'},
  dark:{bg:'#132539',text:'#f5f7fa',accent:'#8ccbed'}, step:0.045, tone:'dark', motion:'off', material:'paper'}
function setup(t) {
  const dir = mkdtempSync(join(tmpdir(),'ystheme-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  initThemePrefs(join(dir,'prefs.json'))
  return themeLibrary(join(dir,'library.json'))
}
test('主题包仅允许声明字段、受限图片和可读配色',()=>{
  assert.deepEqual(validatePack(pack),pack)
  for(const extra of [{version:2},{css:'test'},{name:''},{step:1},{motion:'on'},
    {desktop:'https://example.com'},{mobile:'data:image/svg+xml;base64,AA=='},
    {desktop:'data:image/webp;base64,AAAA'},{desktop:'x'.repeat(810000)},
    {light:{...pack.light,bg:'var(--bg)'}},{dark:{...pack.dark,accent:'#142539'}},
    {light:{...pack.light,text:'#f0f0f0'}},{light:pack.dark},{dark:{...pack.dark,script:''}}]) {
    assert.throws(()=>validatePack({...pack,...extra}))
  }
})
test('预览不落盘、保存不自动应用、同名不覆盖、删除不影响在用快照',t=>{
  const lib=setup(t)
  assert.deepEqual(lib({action:'preview',pack}).pack,pack)
  assert.deepEqual(lib().packs,[])
  assert.equal(lib({action:'save',pack}).packs.length,1)
  assert.throws(()=>lib({action:'save',pack}))
  assert.equal(loadThemePrefs().immersion.pack,undefined)
  saveThemePrefs({immersion:{pack},auto:{mode:'time',windows:[{from:'12:00',to:'14:00',x:1},{from:'99:00',to:'11:11'}]}})
  saveThemePrefs({theme:'mist'})
  assert.deepEqual(loadThemePrefs().auto.windows,[{from:'12:00',to:'14:00'}])
  saveThemePrefs({auto:{mode:'system'}})
  assert.deepEqual(loadThemePrefs().auto.windows,[{from:'12:00',to:'14:00'}])
  saveThemePrefs({auto:{mode:'time',windows:[]}})
  assert.equal(loadThemePrefs().auto.windows,undefined)
  assert.deepEqual(lib({action:'delete',name:pack.name}).packs,[])
  assert.deepEqual(loadThemePrefs().immersion.pack,pack)
  assert.throws(()=>saveThemePrefs({immersion:{pack:{...pack,script:'x'}}}))
  saveThemePrefs({immersion:{pack:null}})
  assert.equal(loadThemePrefs().immersion.pack,undefined)
})
test('自然语言设计只返回验证通过的草稿，不直接应用',async t=>{
  setup(t)
  const draft=await designPack('海边',async prompt=>{assert.match(prompt,/海边/);return JSON.stringify(pack)})
  assert.deepEqual(draft.pack,pack)
  assert.equal(loadThemePrefs().immersion.pack,undefined)
  await assert.rejects(designPack('海边',async()=>JSON.stringify({...pack,css:'x'})))
})
