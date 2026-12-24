/** From frontend/: node tests/theme-resize.browser.mjs. Real app shell, isolated APIs. */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const vite = await createServer({server:{host:'127.0.0.1',port:0,open:false,proxy:null}})
let browser
try {
  await vite.listen()
  const origin = vite.resolvedUrls.local[0]
  browser = await chromium.launch({channel:existsSync(chromium.executablePath())?'chromium':'msedge'})
  const page = await browser.newPage({viewport:{width:1366,height:844},serviceWorkers:'block'})
  const errors = [], writes = []
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>localStorage.setItem('yuanshu_access_token','fixture'))
  let finishDesign
  const design = new Promise(resolve=>{ finishDesign=resolve })
  await page.route('**/*',async route=>{
    const req = route.request(), url = new URL(req.url())
    if(url.origin !== new URL(origin).origin) return route.abort()
    if(url.pathname.startsWith('/api/')){
      if(url.pathname==='/api/theme-packs' && req.method()==='POST' && req.postDataJSON().action==='design'){
        writes.push('design')
        await design
        const pack = JSON.parse(readFileSync(new URL('../../docs/examples/ridgeline.ystheme',import.meta.url),'utf8'))
        return route.fulfill({json:{pack}})
      }
      if(req.method()!=='GET' && url.pathname.startsWith('/api/theme')) writes.push(url.pathname)
      return route.fulfill({json:{needsSetup:false,packs:[],models:[],sessions:[]}})
    }
    if(url.pathname.startsWith('/static/') || req.method()!=='GET') return route.abort()
    return route.continue()
  })
  await page.goto(origin+'#/themes',{waitUntil:'domcontentloaded'})
  const button = name=>page.getByRole('button',{name,exact:true})
  await button('黑曜机能').click()
  const name = page.getByLabel('主题名'), brief = page.getByLabel('设计描述')
  const sample = page.getByLabel('从新背景提取配色')
  await sample.uncheck()
  await button('浅色').click()
  await page.getByLabel('主色',{exact:true}).fill('#145478')
  const image = page.locator('.ys-proof-frame img')
  async function upload(){
    const buffer = await page.screenshot({type:'jpeg'})
    await page.locator('input[accept^="image/png"]').setInputFiles({name:'test.jpg',mimeType:'image/jpeg',buffer})
    await button('移除背景').waitFor()
    return image.getAttribute('src')
  }
  const landscape = await upload()
  await button('竖屏').click()
  const portrait = await upload()
  assert.ok(landscape && portrait && landscape!==portrait)
  await page.locator('.ys-pack-editor summary').click()
  await name.fill('窗口测试未保存')
  await brief.fill('雾蓝海岸')
  await brief.evaluate(el=>el.setSelectionRange(1,3))
  for(const width of [900,899,390,1024,390,1366]){
    await page.setViewportSize({width,height:844})
    await page.locator('.mobile-tab-bar').waitFor({state:width<900?'visible':'detached'})
    assert.equal(await button('主题工坊').getAttribute('aria-pressed'),'true',width+'px: 工坊被关闭')
    assert.equal(await name.inputValue(),'窗口测试未保存')
    assert.equal(await brief.inputValue(),'雾蓝海岸')
    assert.ok(await brief.evaluate(el=>document.activeElement===el && el.selectionStart===1 && el.selectionEnd===3))
    assert.equal(await page.getByLabel('主色',{exact:true}).inputValue(),'#145478')
    assert.equal(await sample.isChecked(),false)
    assert.equal(await button('竖屏').getAttribute('aria-pressed'),'true')
    assert.equal(await button('浅色').getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('.ys-pack-editor details[open]').count(),1)
    assert.ok(await image.getAttribute('src')===portrait)
    assert.ok(await page.locator('.ys-pack-editor').evaluate(el=>el.clientWidth>0 && el.scrollWidth<=el.clientWidth+1))
    console.log(width,'px: unsaved draft retained')
  }
  await button('横屏').click()
  assert.ok(await image.getAttribute('src')===landscape)
  assert.deepEqual(writes,[])
  // Hold the response across a layout change: no retry and no abandoned result.
  await button('让元枢配色').click()
  await page.getByText('处理中…',{exact:true}).waitFor()
  try {
    await page.setViewportSize({width:390,height:844})
    await page.locator('.mobile-tab-bar').waitFor()
    assert.ok(await name.isDisabled())
  } finally { finishDesign() }
  await page.getByText('配色已生成，尚未应用').waitFor()
  assert.equal(await name.inputValue(),'岩脊 · 铜橙')
  assert.ok(await image.getAttribute('src')===landscape)
  assert.deepEqual(writes,['design'])
  console.log('In-flight palette returned once, without saving or applying')
  assert.deepEqual(errors,[])
} finally {
  await browser?.close()
  await vite.close()
}
