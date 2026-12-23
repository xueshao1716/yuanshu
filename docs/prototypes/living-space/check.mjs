import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ channel:'msedge' })
try {
  for (const [width,height] of [[320,568],[390,844],[768,1024],[1024,680],[1440,900]]) {
    const p = await browser.newPage({ viewport:{width,height}, hasTouch:width<900 })
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    p.on('request', r => { if (!r.url().startsWith('file:')) errors.push(r.url()) })
    await p.goto(new URL('./index.html',import.meta.url).href)
    const click = q => width < 900 ? p.tap(q) : p.click(q)
    const check = async () => {
      const bad = await p.evaluate(() => [...document.querySelectorAll('button,h1,input,nav')].filter(el => {
        const r = el.getBoundingClientRect()
        return r.width && (r.left < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1 || r.top < -1)
      }).map(el=>el.outerHTML.slice(0,75)))
      assert.deepEqual(bad, [], '屏外控件 '+width+' '+JSON.stringify(bad))
      assert(await p.evaluate(()=> document.documentElement.scrollWidth <= innerWidth))
      const offset = await p.locator('main').evaluate(el=>el.scrollHeight-el.clientHeight)
      assert(offset<=1, '首屏需滚动 '+width+' 多出 '+offset+'px')
      assert(await p.evaluate(async()=> { await document.querySelector('img').decode();return true }))
    }
    p.setDefaultTimeout(2500)
    await check()
    await p.fill('input','不要丢失这份草稿')
    for (const state of ['working','ready','decision']) {
      await click('[data-mode="'+state+'"]')
      await check()
      await click('#notice')
      assert(await p.isVisible('dialog[open]'))
      if(state==='ready') assert((await p.innerText('dialog')).includes('远景'))
      await p.keyboard.press('Escape')
    }
    await click('#place')
    await check()
    assert.equal(await p.getAttribute('#world','data-place'),'reading')
    assert.equal(await p.inputValue('input'),'不要丢失这份草稿')
    await click('#motion')
    const moving = () => p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running' && a.effect.getTiming().iterations===Infinity).length)
    assert.equal(await moving(),0)
    await click('#motion')
    assert((await moving())>0)
    await p.emulateMedia({ reducedMotion:'reduce' })
    assert.equal(await moving(),0)
    await click('[data-mode="idle"]')
    assert.equal(await p.isVisible('#notice'),false)
    await click('#send')
    assert((await p.innerText('dialog')).includes('不要丢失这份草稿'))
    await click('#close')
    if(width===1440){
      await click('#phone')
      await check()
      assert.equal(await p.locator('#world').evaluate(el=>el.clientWidth),390)
    }
    if (width===1440) await click('#phone')
    await click('[data-view=more]')
    const name = '非常非常长的自定义称呼用来检验屏幕是否会被撑开'
    await p.fill('dialog input',name)
    await click('#close')
    assert((await p.innerText('h1')).includes(name))
    assert(await p.evaluate(()=> {
      const main = document.querySelector('main')
      const rect = q=>document.querySelector(q).getBoundingClientRect()
      return main.scrollWidth<=main.clientWidth && rect('footer').top>=rect('#quick').bottom
    }), '长称呼造成遮盖 '+width)
    await click('#send')
    await click('#close')
    assert.deepEqual(errors,[])
    console.log(width+'×'+height+' OK')
    await p.close()
  }
} finally { await browser.close() }
