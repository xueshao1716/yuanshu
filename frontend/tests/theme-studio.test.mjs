import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validatePack } from '../../shared/theme-schema.mjs'
import { presets, extractPalette } from '../src/theme/presets.mjs'
const src = file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8')
test('横竖屏主题绘图按服务适配并保留方向',async()=>{
  const {artSize}=await import('../src/theme/presets.mjs')
  const {imageProviderSize,providerFrame}=await import('../../engine/media/provider-adapters.mjs')
  for(const vertical of [false,true]){
    const size=artSize('minimax',vertical)
    assert.equal(artSize('openrouter',vertical),vertical?'1024x1536':'1536x1024')
    assert.equal(providerFrame('minimax',size),vertical?'9:16':'16:9')
    assert.equal(providerFrame('aliyun-bailian',artSize('aliyun-bailian',vertical)),vertical?'720*1280':'1280*720')
    assert.deepEqual(providerFrame('cloudflare-ai',artSize('cloudflare-ai',vertical)),vertical?[512,896]:[896,512])
    assert.equal(imageProviderSize('volces-ark','seedream',artSize('volces-ark',vertical)),vertical?'1440x2560':'2560x1440')
  }
})
test('六套预设与图片取色都能通过跨端校验',()=>{
  assert.equal(new Set(presets.map(p=>p.name)).size,6)
  for (const p of presets) validatePack(p)
  for(const color of [[0,0,0],[255,255,255],[255,30,0],[130,140,105]]) {
    validatePack({...presets[0],...extractPalette(color)})
  }
})
test('工坊入口和预览不会把主题应用到全局，首页不叠加默认人物',()=>{
  for(const tab of ['我的主题','主题工坊','自动切换','个性调整']) assert.ok(src('pages/Themes.tsx').includes(tab))
  assert.ok(src('components/HomeArtwork.tsx').includes('!scene.pack && living && <HomeAtmosphere'))
  assert.ok(src('components/HomeArtwork.tsx').includes('src && <img'))
  assert.match(src('theme/ThemeStudio.tsx'),/\.ystheme/)
  assert.match(src('theme/ThemeStudio.tsx'),/saveScene/)
  assert.match(src('theme/scene.ts'),/validatePack/)
})
