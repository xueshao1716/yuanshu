import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ executablePath: process.env.YUANSHU_CHROME_PATH || undefined })
try {
  const page = await browser.newPage({ viewport: { width:44, height:44 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    window.calls = []
    window.__TAURI__ = {
      core: { invoke: async command => { window.calls.push(command); return '' } },
      window: { getCurrentWindow: () => ({ startDragging: () => window.calls.push('drag') }) }
    }
  })
  await page.goto(new URL('../../app/dist/bubble.html', import.meta.url).href)
  const button = page.getByRole('button', { name:'返回元枢' })
  assert.equal((await button.boundingBox()).width, 36)
  await button.click()
  await page.mouse.move(22,22)
  await page.mouse.down()
  await page.mouse.move(32,32,{ steps:5 })
  await page.mouse.up()
  await button.click({button:'right'})
  await page.mouse.down()
  await button.dispatchEvent('pointercancel')
  await page.mouse.up()
  assert.deepEqual(await page.evaluate(() => window.calls), ['bubble_ready','restore_workspace','drag'])
  await page.evaluate(() => window.setPortrait(document.createElement('canvas').toDataURL()))
  await button.locator('img').evaluate(img=>img.decode())
  await page.evaluate(() => window.setPortrait(''))
  assert.equal(await button.innerText(),'语')
  assert.deepEqual(errors,[])
  console.log('Desktop bubble click, drag, cancellation and portrait fallback passed')
} finally {
  await browser.close()
}
