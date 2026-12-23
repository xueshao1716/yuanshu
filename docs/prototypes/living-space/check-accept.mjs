import assert from 'node:assert/strict'

const origin = 'http://127.0.0.1:58888/#/'
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))

async function keyboard(page,width,height) {
  await page.goto(origin+'chat')
  const editor = page.getByLabel('消息输入框',{exact:true})
  const widget = page.locator('.xiaoyu-widget')
  await widget.waitFor()
  const draft = width===769 ? '多行草稿，不发送。\n'.repeat(12) : '只保留草稿'
  await editor.fill(draft)
  const inset = Math.min(300,Math.round(height*.385))
  const resize = async height => {
    await page.setViewportSize({width,height})
    await settle(page)
  }
  const ime = height => page.evaluate(height => window.dispatchEvent(
    new CustomEvent('yuanshu-ime',{detail:{height,visible:height>0}})),height)
  const measure = async () => {
    await settle(page)
    return editor.evaluate(input => ({
      viewport:parseFloat(document.documentElement.style.getPropertyValue('--pi-viewport-height')),
      bottom:Math.round(input.getBoundingClientRect().bottom),
      tabs:!!document.querySelector('.mobile-tab-bar')?.getClientRects().length,
      focused:input===document.activeElement,
      open:document.documentElement.classList.contains('keyboard-open')
    }))
  }
  const results = []
  const composer = page.locator('.mobile-composer')
  const buttons = ['附加文件','发送消息'].map(name=>page.getByRole('button',{name,exact:true}))
  for (const order of ['overlay','ime-first','resize-first','resize-first','ime-first']) {
    // Reuse the app shell's 24px status bar fallback on the last two cycles.
    await page.evaluate(inShell=>{
      if (inShell) document.documentElement.dataset.appShell='1'
    },results.length>=3)
    if (order==='resize-first') await resize(height-inset)
    await ime(inset)
    if (order==='ime-first') await resize(height-inset)
    const shown = await measure()
    assert(!await widget.isVisible(),'companion should yield to typing')
    const area = await composer.boundingBox()
    assert(Math.abs(area.y+area.height-shown.viewport)<=1,JSON.stringify({width,area,shown}))
    for (const control of [editor,...buttons]) {
      const box = await control.boundingBox()
      assert(box && box.y>=0 && box.y+box.height<=shown.viewport+1 && box.x>=0 && box.x+box.width<=width+1,
        control+' clipped: '+JSON.stringify(box))
      const cover = await control.evaluate(el=>{
        const rect = el.getBoundingClientRect()
        let top = document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)
        if (el.contains(top)) return null
        const chain = []
        for (;top;top=top.parentElement) chain.push(top.tagName+':'+top.getAttribute('class'))
        return chain
      })
      assert(!cover,control+' occluded: '+JSON.stringify({width,order,box,cover}))
    }
    if (order==='ime-first') await resize(height)
    await ime(0)
    if (order==='resize-first') await resize(height)
    const hidden = await measure()
    results.push({order,...shown})
    assert.equal(hidden.viewport,height)
    assert(hidden.tabs && !hidden.open)
    assert(await widget.isVisible(),'companion should return after typing')
    assert.equal(await editor.inputValue(),draft)
  }
  console.log(width,'IME',results.length,'cycles, viewport/editor bottoms',results.map(r=>[r.viewport,r.bottom]))
  for (const row of results) {
    assert.equal(row.viewport,height-inset,row.order)
    assert(row.open && row.focused && !row.tabs,row.order)
    assert.equal(row.bottom,results[0].bottom,row.order)
  }
  if (width===390) {
    await ime(inset)
    await resize(height-inset)
    for (const landscape of [844,843,820]) {
      await page.setViewportSize({width:landscape,height:240})
      await settle(page)
      await ime(150)
      const state = await measure()
      assert.equal(state.viewport,240)
      assert(state.focused && !state.tabs && state.open)
      const box = await buttons[1].boundingBox()
      assert(box.y+box.height<=240)
    }
    await ime(0)
    await resize(height)
    assert.equal((await measure()).viewport,height)
    assert.equal(await editor.inputValue(),draft)
    console.log('rotation and successive system bar width changes OK')
  }
}

async function navigation(page,width) {
  const mobile = width<900
  const bar = page.locator(mobile?'.mobile-tab-bar':'.ys-mast nav')
  const button = name => bar.getByRole('button',{name,exact:true})
  const setHidden = hidden => page.evaluate(hidden=>{
    if (hidden) Object.defineProperty(document,'hidden',{configurable:true,value:true})
    else delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  },hidden)
  await page.goto(origin+'home')
  const active = page.locator('.ys-atmosphere[data-active]')
  await active.waitFor({state:'attached'})
  await setHidden(true)
  await active.waitFor({state:'detached'})
  await setHidden(false)
  await active.waitFor({state:'attached'})
  if (mobile) assert.equal(await bar.getByRole('button').count(),4)
  await button('对话').click()
  const editor = page.getByLabel('消息输入框',{exact:true})
  await editor.fill('后台保留')
  await setHidden(true)
  await settle(page)
  await setHidden(false)
  await settle(page)
  assert.equal(await editor.inputValue(),'后台保留')
  await button('工作台').click()
  await page.locator('[data-workspace=board]').waitFor()
  await button('更多').click()
  const menu = page.locator(mobile?'.mobile-more-sheet':'.ys-directory')
  for (const name of ['登录管理','模型管理']) await menu.getByText(name,{exact:true}).click({trial:true})
  await page.keyboard.press('Escape')
  await menu.waitFor({state:'hidden'})
  await page.goBack()
  await editor.waitFor()
  for (const [route,title] of [['review','改动验收'],['sessiondb','会话库']]) {
    await page.goto(origin+route)
    const panel = page.locator('[data-workspace='+route+']')
    const view = panel.locator(mobile?'[aria-label="选择工作台视图"]':'nav[aria-label="工作台视图"] [aria-current=page]')
    for (const reload of [false,true]) {
      if (reload) await page.reload()
      await view.waitFor()
      if (route==='sessiondb') await panel.getByText(/正常 0 \/ 偏大 0 \/ 超限 0/).first().waitFor()
      assert.equal(await page.getByText(/页面暂时无法显示/).count(),0)
      assert.equal((await view.innerText()).trim(),title)
      assert.equal(await button('工作台').getAttribute('aria-current'),'page')
      assert.equal(await page.locator('html').getAttribute('data-scene'),'coast')
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
  }
  await button('首页').click()
  await active.waitFor({state:'attached'})
  console.log(width,'background, navigation, management entries and deep links OK')
}

async function classic(page,width) {
  await page.goto(origin+'chat')
  await page.getByLabel('消息输入框',{exact:true}).waitFor()
  await page.evaluate(()=>{
    localStorage.setItem('pi_theme','shuimo')
    localStorage.setItem('yuanshu-scene-v1',JSON.stringify({mode:'classic'}))
  })
  for (const route of ['chat','home']) {
    await page.goto(origin+route)
    await page.reload()
    await page.waitForLoadState('networkidle')
    assert.equal(await page.locator('html').getAttribute('data-theme'),'shuimo')
    assert.equal(await page.locator('html').getAttribute('data-scene'),null)
    assert.equal(await page.locator('.ys-atmosphere,.ys-mast').count(),0)
    if (route==='chat') await page.locator('.workstart-hero h1').waitFor()
    else await page.locator('[data-workspace=home]').waitFor()
  }
  console.log(width,'classic theme on reload OK')
}

export async function checkAccept({page,mode,width,height}) {
  await page.emulateMedia({reducedMotion:'reduce'})
  if (mode==='accept-ime') return keyboard(page,width,height)
  if (mode==='accept-nav') return navigation(page,width)
  if (mode==='accept-classic') return classic(page,width)
  throw new Error(mode)
}
