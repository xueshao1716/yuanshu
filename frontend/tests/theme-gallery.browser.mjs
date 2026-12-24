import assert from 'node:assert/strict'
import { presets } from '../src/theme/presets.mjs'

// Runs inside the offline theme-studio fixture after restoring the sample.
export async function checkGallery(page, width) {
  const click = name => page.getByRole('button', {name, exact:true}).first().click()
  const bg = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--pi-bg').trim().toLowerCase())
  const original = await bg()
  await click('编辑当前')
  await click('另存到我的主题')
  await page.getByText('已存到我的主题',{exact:true}).waitFor()
  await click('我的主题')
  const saved = page.locator('.ys-pack-grid article').filter({hasText:'岩脊 · 铜橙'})
  page.once('dialog', dialog => dialog.accept())
  await saved.getByRole('button',{name:'移除'}).click()
  await saved.waitFor({state:'detached'})
  assert.equal(await bg(),original)
  await page.reload()
  await page.getByRole('button',{name:'编辑当前'}).waitFor()
  assert.equal(await bg(),original)
  const gallery = page.locator('.ys-packs section').filter({hasText:'内置配色'})
  if (width > 600) await gallery.screenshot({path:'../tmp/ys-theme-gallery.png'})
  assert.equal(await gallery.locator('article').count(),6)
  for (const preset of presets) {
    const card = gallery.locator('article').filter({hasText:preset.name})
    await card.getByRole('button',{name:'应用'}).click()
    await page.getByText('已应用 · '+preset.name,{exact:true}).waitFor()
    assert.equal(await bg(),preset[preset.tone].bg)
  }
  await click('自动切换')
  await click('按时间段')
  await page.locator('input[type=time]').nth(0).fill('20:00')
  await page.locator('input[type=time]').nth(1).fill('06:00')
  await click('添加深色时段')
  await page.getByLabel('深色时段 2 起').fill('12:10')
  await page.getByLabel('深色时段 2 止').fill('13:10')
  const tones = () => page.evaluate(async () => {
    const {evaluateAuto} = await import('/src/theme/auto.ts')
    return [[23,0],[5,59],[6,0],[12,10],[13,10],[20,0]].map(([h,m]) => {
      evaluateAuto(new Date(2026,9,1,h,m))
      return document.documentElement.dataset.sceneTone
    })
  })
  assert.deepEqual(await tones(),['dark','dark','light','dark','light','dark'])
  await click('移除')
  assert.deepEqual(await tones(),['dark','dark','light','light','light','dark'])
  await click('关闭')
  assert.equal(await bg(),presets.at(-1).light.bg)
  console.log(width,'px: active favorite removal, six presets, overnight + lunch windows OK')
}
