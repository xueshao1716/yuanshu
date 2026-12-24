/** Run from frontend/: node tests/theme-studio.browser.mjs. Isolated browser, no live service. */
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { validatePack } from '../../shared/theme-schema.mjs'
import { checkGallery } from './theme-gallery.browser.mjs'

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
        import {useThemePreferences} from '/src/hooks/useThemePreferences.ts'
        bootScene();bootTheme();startThemeAuto()
        function Slow(){
          return useThemePreferences(true)?'已打开':'加载中'
        }
        createRoot(document.getElementById('root')).render(React.createElement(AppProvider,null,React.createElement(location.search==='?slow'?Slow:Themes)))
      </script>`))
    })
  },
}]})
let browser
try {
  await vite.listen()
  const origin=vite.resolvedUrls.local[0]
  browser=await chromium.launch({channel:existsSync(chromium.executablePath())?'chromium':'msedge'})
  const slow=await browser.newPage()
  const pack=validatePack(JSON.parse(readFileSync(new URL('../../docs/examples/ridgeline.ystheme',import.meta.url))))
  let resume
  const held=new Promise(resolve=>{resume=resolve})
  await slow.route('**/*',async route=>{
    const url=route.request().url()
    if(!url.startsWith(origin))return route.abort()
    if(!url.includes('/api/'))return route.continue()
    if(url.endsWith('/api/theme-prefs')){
      await held
      return route.fulfill({json:{immersion:{mode:'scene',pack}}})
    }
    return route.fulfill({json:{}})
  })
  await slow.goto(origin+'fixture?slow',{waitUntil:'domcontentloaded'})
  try {
    await slow.getByText('已打开').waitFor({timeout:7000})
    assert.equal(await slow.locator('html').getAttribute('data-scene'),'coast')
  } finally {resume()}
  await slow.waitForSelector('html[data-scene=pack]',{timeout:3500})
  await slow.close()
  console.log('Delayed theme: cached shell first, late background applied')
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
      if(data.action==='delete'){
        const index=packs.findIndex(p=>p.name===data.name)
        if(index!==-1)packs.splice(index,1)
      }
      return route.fulfill({json:{packs,immersion,auto:data.auto}})
    })
    page.setDefaultTimeout(12000)
    await page.goto(origin+'fixture')
    const click=name=>page.getByRole('button',{name,exact:true}).first().click()
    const network=await page.evaluate(async()=>{
      const {api,MediaApi,ThemeApi,getApiBase,setApiBase}=await import('/src/api.ts')
      const original=window.fetch, base=getApiBase(), calls=[]
      // Simulate a lost acknowledgement, without issuing any request.
      window.YuanshuPush={directBase:()=>location.origin+'/direct'}
      window.fetch=async url=>{calls.push(new URL(url).pathname);throw new TypeError('offline')}
      try {
        setApiBase(location.origin)
        await MediaApi.image({provider:'fixture',modelId:'test',prompt:'test'}).catch(()=>{})
        await api('/api/theme-packs',{method:'POST',body:{action:'design',brief:'test'}}).catch(()=>{})
        await ThemeApi.get().catch(()=>{})
      } finally {
        window.fetch=original;setApiBase(base);delete window.YuanshuPush
      }
      return calls
    })
    assert.equal(network.filter(url=>url.endsWith('/api/image')).length,1)
    assert.equal(network.filter(url=>url.endsWith('/api/theme-packs')).length,1)
    assert.equal(network.filter(url=>url.endsWith('/api/theme-prefs')).length,2)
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
    const picker=page.locator('input[accept^=".ystheme"]')
    const example=readFileSync(new URL('../../docs/examples/ridgeline.ystheme',import.meta.url))
    const sample=validatePack(JSON.parse(example))
    const input=buffer=>picker.setInputFiles({name:'example.ystheme',mimeType:'application/json',buffer})
    await input(example)
    await page.waitForFunction(name=>document.querySelector('[aria-label="主题名"]')?.value===name,sample.name)
    const [download]=await Promise.all([page.waitForEvent('download'),click('导出')])
    assert.equal(download.suggestedFilename(),sample.name+'.ystheme')
    const exported=readFileSync(await download.path())
    assert.deepEqual(JSON.parse(exported),sample)
    await page.getByLabel('主题名').fill('不保存的临时草稿')
    await input(exported)
    await page.waitForFunction(name=>document.querySelector('[aria-label="主题名"]')?.value===name,sample.name)
    await input(Buffer.from(JSON.stringify({...sample,misc:'未知字段'})))
    await page.getByText('主题包含不支持的字段').waitFor()
    assert.equal(immersion.pack,null)
    assert.equal(await page.getByLabel('主题名').inputValue(),sample.name)
    for (const [label,tone] of [['浅色','light'],['深色','dark']]){
      await click(label)
      await click('应用主题')
      await page.waitForSelector('html[data-scene=pack][data-scene-tone='+tone+']')
      await page.getByText('已应用 · '+sample.name).waitFor()
      assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--pi-bg').trim().toLowerCase()),sample[tone].bg)
      await page.evaluate(()=>document.querySelector('.ys-packs').scrollIntoView({block:'start'}))
      await page.screenshot({path:'../tmp/ridgeline-'+tone+'-'+width+'.png'})
    }
    const metrics=await page.locator('.ys-pack-editor').evaluate(el=>({
      layout:getComputedStyle(el).gridTemplateColumns,
      gap:getComputedStyle(el).gap,
      target:Math.min(...Array.from(el.querySelectorAll('button,.ys-import,summary'),b=>b.offsetHeight).filter(Boolean)),
      width:el.offsetWidth,overflow:el.scrollWidth-el.clientWidth
    }))
    console.log(width,metrics)
    assert.ok(metrics.target>=44 && metrics.overflow<=1)
    await click('我的主题')
    await click('窗边晚读')
    await page.locator('.scene-picker').getByRole('button',{name:'应用',exact:true}).click()
    await page.getByText('已同步',{exact:true}).waitFor()
    await click('恢复上次外观')
    await page.getByText('已恢复上次外观').waitFor()
    assert.equal(immersion.pack?.name,sample.name)
    assert.equal(immersion.pack?.tone,'dark')
    await fits()
    await checkGallery(page,width)
    assert.deepEqual(errors,[])
    console.log(width,'px: appearance, media, sampling, save, apply, rollback, import, export and rejected file OK')
    await page.close()
  }
} finally {
  await browser?.close()
  await vite.close()
}
