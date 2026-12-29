// All API traffic stays in this fixture; no real sessions or city configuration.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'

const dist = path.resolve(process.env.YUANSHU_DIST || 'frontend/dist')
const base = 'http://127.0.0.1:29990'
const browser = await chromium.launch({executablePath: process.env.YUANSHU_CHROME_PATH})
try {
  for (const [width,height] of [[1366,850],[360,640]]) {
    const page = await browser.newPage({viewport:{width,height},serviceWorkers:'block'})
    page.setDefaultTimeout(4000)
    const errors = [], requests = []
    let place = null
    const city = {name:'杭州',region:'浙江省 · 中国',latitude:30.27,longitude:120.15}
    page.on('pageerror',e=>errors.push(e.stack))
    await page.routeWebSocket('**/*',ws=>ws.close())
    await page.route('**/*',async route=>{
      const req = route.request(), url = new URL(req.url()), p = url.pathname
      if (url.origin !== base) return route.abort()
      if (!p.startsWith('/api/')) {
        const file = path.resolve(dist,p==='/'?'index.html':decodeURIComponent(p.slice(1)))
        if (!file.startsWith(dist+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile())
          return route.fulfill({status:404})
        return route.fulfill({path:file})
      }
      requests.push(req.method()+' '+p+url.search)
      const json = data=>route.fulfill({json:data})
      if (p==='/api/sessions') return json({sessions:[]})
      if (p==='/api/agent/pending') return json({items:[]})
      if (p==='/api/image-batches') return json({batches:[]})
      if (p==='/api/degradation') return json({items:[]})
      if (p.endsWith('/messages')) return json({messages:[]})
      if (p==='/api/weather/place') {
        if (req.method()==='POST') place=req.postDataJSON().place
        return json({place})
      }
      if (p==='/api/weather/suggestions') return json({cities:[{name:'杭州',ts:Date.now()}]})
      if (p==='/api/weather/search') return json({cities:[city]})
      if (p==='/api/weather' && place) return json({...place,place:place.name,at:new Date().toISOString(),temp:0,text:'小雪',icon:'snow'})
      return json({})
    })
    await page.addInitScript(()=>localStorage.setItem('yuanshu_access_token','isolated-welcome'))
    const shot = label=>page.screenshot({path:'tmp/chat-welcome-'+width+'-'+label+'.png'})
    const button = name=>page.getByRole('button',{name,exact:typeof name==='string'})
    const welcome = page.locator('.welcome-note')
    try {
      await page.goto(base+'/#/chat')
      await welcome.waitFor()
      await shot('empty')
      const box = page.locator('.sendbox-shell textarea')
      const prompts = welcome.locator('button')
      assert.equal(await prompts.count(),4)
      for (const prompt of await prompts.all()) {
        await box.fill('')
        await prompt.press('Enter')
        assert.equal(await box.inputValue(),await prompt.innerText())
        assert.ok(await box.evaluate(el=>el===document.activeElement))
        assert.ok((await prompt.boundingBox()).height>=44)
      }
      await box.fill('原有草稿')
      await prompts.first().click()
      assert.equal(await box.inputValue(),'原有草稿')
      await box.fill('')
      assert.ok(!requests.some(p=>p.includes('/api/chat') && p.startsWith('POST')))
      assert.ok(!requests.includes('GET /api/weather?configured=1'))
      await welcome.getByText('设置天气城市').click()
      await button('从聊天中查找').waitFor()
      assert.ok(!requests.includes('POST /api/weather/suggestions'))
      await button('从聊天中查找').click()
      await button(/^杭州/).click()
      await button('查询').click()
      await button('保存为天气城市').waitFor()
      await shot('settings')
      const fits = el=>el.getBoundingClientRect().right<=innerWidth && el.getBoundingClientRect().left>=0
      assert.ok(await page.getByLabel('城市名',{exact:true}).evaluate(fits))
      assert.ok(await button('保存为天气城市').evaluate(fits))
      assert.equal(place,null)
      await button('保存为天气城市').click()
      await button('清除城市').waitFor()
      assert.equal(place.source,'chat')
      await page.goto(base+'/#/chat')
      await welcome.getByText('小雪 0°C').waitFor()
      await shot('weather')
      const group = await welcome.locator('.welcome-prompts').boundingBox()
      assert.ok(group.y+group.height+8<=(await page.locator('.sendbox-shell').boundingBox()).y,'话题和输入框留有间距')
      if(width===360){
        await page.setViewportSize({width:320,height:480})
        await prompts.last().scrollIntoViewIfNeeded()
        const last=await prompts.last().boundingBox()
        assert.ok(last.y+last.height<=(await page.locator('.sendbox-shell').boundingBox()).y,'短屏输入框不遮挡话题')
        assert.ok(await box.evaluate(fits))
        await page.setViewportSize({width,height})
      }
      assert.ok(requests.includes('GET /api/weather?configured=1'))
      assert.ok(await welcome.evaluate(el=>el.scrollWidth<=el.clientWidth))
      await welcome.locator('a').click()
      page.once('dialog',d=>d.accept())
      await button('清除城市').click()
      await page.getByText('还没设置城市').waitFor()
      assert.equal(place,null)
      await page.goto(base+'/#/chat')
      await welcome.getByText('设置天气城市').waitFor()
      await page.evaluate(()=>localStorage.setItem('yuanshu-scene-v1', JSON.stringify({mode:'classic'})))
      await page.reload()
      await page.locator('.chat-workstart').waitFor()
      assert.equal(await welcome.count(),0)
      assert.deepEqual(errors,[])
      console.log(width,'passed')
    } catch (error) {
      await shot('error')
      console.error(errors,requests.slice(-12), (await page.locator('body').innerText()).slice(0,300))
      throw error
    } finally { await page.close() }
  }
} finally { await browser.close() }
