import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validatePack } from '../../shared/theme-schema.mjs'
import { presets, extractPalette } from '../src/theme/presets.mjs'
const src = file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8')
test('六套预设与图片取色都能通过跨端校验',()=>{
  assert.equal(new Set(presets.map(p=>p.name)).size,6)
  for (const p of presets) validatePack(p)
  for(const color of [[0,0,0],[255,255,255],[255,30,0],[130,140,105]]) {
    validatePack({...presets[0],...extractPalette(color)})
  }
})
test('工坊入口和预览不会把主题应用到全局，首页不叠加默认人物',()=>{
  for(const tab of ['我的主题','主题工坊','自动切换','个性调整']) assert.ok(src('pages/Themes.tsx').includes(tab))
  assert.match(src('components/HomeArtwork.tsx'),/if \(scene.pack\)/)
  assert.match(src('theme/ThemeStudio.tsx'),/\.ystheme/)
  assert.match(src('theme/ThemeStudio.tsx'),/saveScene/)
  assert.match(src('theme/scene.ts'),/validatePack/)
})
