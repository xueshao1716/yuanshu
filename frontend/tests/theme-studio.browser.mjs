/** Run from frontend/: node tests/theme-studio.browser.mjs. Isolated browser, no live service. */
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { validatePack } from '../../shared/theme-schema.mjs'

const vite=await createServer({server:{host:'127.0.0.1',port:0,open:false,proxy:null},plugins:[{
  name:'theme-fixture',
  configureServer(server){
    server.middlewares.use('/fixture',async(_,res)=>{
      res.setHeader('Content-Type','text/html')
      res.end(await server.transformIndexHtml('/index.html',`<!doctype html><meta charset="UTF-8"><div id="root"></div>
      <script type="module">
        import React from 'react'
        import { createRoot } from 'react-dom/client'
        import 'virtual:uno.css'
        import '/src/styles.css'
        import '/src/premium.css'
        import '/src/theme/scene.css'
        import { AppProvider } from '/src/store.tsx'
        import Themes from '/src/pages/Themes.tsx'
        import {bootScene} from '/src/theme/scene.ts'
        import {bootTheme} from '/src/theme/apply.ts'
        import {startThemeAuto} from '/src/theme/auto.ts'
        bootScene();bootTheme();startThemeAuto()
        createRoot(document.getElementById('root')).render(React.createElement(AppProvider,null,React.createElement(Themes)))
      </script>`))
    })
  },
}]})
let browser
try {
  await vite.listen()
  const origin=vite.resolvedUrls.local[0]
  browser=await chromium.launch({channel:existsSync(chromium.executablePath())?'chromium':'msedge'})
  for(const width of [1366,390]){
    const page=await browser.newPage({viewport:{width,height:844},colorScheme:'light'})
    const errors=[], packs=[]
    let immersion, rejectNext=false
    page.on('pageerror',e=>{errors.push(e.message); console.error(e.message)})
    await page.route('**/*',route=>{
      const request=route.request(), url=request.url()
      if(!url.startsWith(origin))return route.abort()
      const path=new URL(url).pathname
      if(!path.startsWith('/api/'))return route.continue()
      const data=request.postDataJSON() || {}
      if(data.immersion && rejectNext){
        rejectNext=false
        return route.fulfill({json:{immersion}})
      }
      if(data.immersion)immersion=data.immersion
      if(data.action==='save')packs.push(validatePack(data.pack))
      return route.fulfill({json:{packs,immersion,auto:data.auto}})
    })
    page.setDefaultTimeout(12000)
    await page.goto(origin+'fixture')
    const click=name=>page.getByRole('button',{name,exact:true}).first().click()
    const fits=async()=>assert.equal(await page.evaluate(()=>Array.from(document.querySelectorAll('#root *')).filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+3 && getComputedStyle(e).overflowX==='auto').map(e=>e.className).join()),'')
    await click('自动切换')
    await click('跟随系统')
    await page.waitForSelector('html[data-scene-tone=light]')
    await page.emulateMedia({colorScheme:'dark'})
    await page.waitForSelector('html[data-scene-tone=dark]')
    await click('我的主题')
    await fits()
    await click('基于当前场景新建')
    await page.locator('.ys-proof-frame img').waitFor()
    await click('竖屏')
    await page.getByRole('button',{name:'移除背景'}).waitFor()
    await page.screenshot({path:'../tmp/ys-theme-workshop-'+width+'.png'})
    await click('我的主题')
    await click('窗边晚读')
    await click('黑曜机能')
    await fits()
    await page.getByLabel('主题名').fill('黑曜实测')
    const file=await page.screenshot({type:'jpeg'})
    await page.locator('input[accept^="image/png"]').setInputFiles({name:'test.jpg',mimeType:'image/jpeg',buffer:file})
    await page.getByRole('button',{name:'移除背景'}).waitFor()
    await click('另存到我的主题')
    const warning=await page.getByRole('alert').allTextContents()
    if(warning.length) {
      const src=await page.locator('.ys-proof-frame img').getAttribute('src')
      console.log(warning,Buffer.from(src.split(',')[1],'base64').subarray(0,36))
      throw new Error('无法保存预览')
    }
    await page.getByText('已存到我的主题',{exact:true}).waitFor()
    assert.ok(packs[0]?.desktop.startsWith('data:image/webp'))
    await click('竖屏')
    await page.locator('input[accept^="image/png"]').setInputFiles({name:'phone.jpg',mimeType:'image/jpeg',buffer:await page.screenshot({type:'jpeg'})})
    await page.getByRole('button',{name:'移除背景'}).waitFor()
    await click('纸面')
    await click('浅色')
    rejectNext=true
    await click('应用主题')
    await page.getByText(/仅本机生效/).waitFor()
    await click('应用主题')
    await page.getByText('已应用 · 黑曜实测').waitFor()
    await page.waitForSelector('html[data-scene=pack][data-scene-tone=dark]')
    await click('我的主题')
    await page.locator('.scene-preview span').filter({hasText:'黑曜实测'}).waitFor()
    const actual=await page.evaluate(()=>{
      const style=getComputedStyle(document.documentElement)
      const css=k=>style.getPropertyValue('--'+k).trim()
      return {paper:css('scene-paper')===css('pi-bg1'),glow:css('scene-glow').includes('color-mix'),art:css('scene-surface-art')||css('scene-art')}
    })
    assert.ok(actual.paper && actual.glow)
    assert.ok(actual.art.includes(width<600?immersion.pack.mobile:immersion.pack.desktop))
    await click('自动切换')
    await click('关闭')
    await page.waitForSelector('html[data-scene-tone=light]')
    await page.reload()
    await page.waitForSelector('html[data-scene-tone=light]')
    await click('我的主题')
    await click('恢复上次外观')
    await page.waitForSelector('html[data-scene=coast]')
    await page.locator('input[accept^=".ystheme"]').setInputFiles({name:'trial.ystheme',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...packs[0],name:'试读'}))})
    await page.waitForFunction(()=>document.querySelector('[aria-label="主题名"]')?.value==='试读')
    assert.equal(immersion.pack,null)
    await fits()
    assert.deepEqual(errors,[])
    console.log(width,'px: appearance, media, sampling, save, apply, rollback, import OK')
    await page.close()
  }
} finally {
  await browser?.close()
  await vite.close()
}
