// Run after npm run verify. Use an isolated Edge context, no real services or credentials.
import { chromium } from 'playwright'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const repo = fileURLToPath(new URL('../../../', import.meta.url))
const browser = await chromium.launch({channel:'msedge'})
async function check(width, height, mode, build=process.argv[3] || 'verification-dist', before=false, plate='star-tide') {
  const baseline = mode === 'baseline'
  const space = mode.startsWith('space-') ? await import('./check-space.mjs') : null
  const accept = mode.startsWith('accept-')
  const fixture = accept ? (await import('./check-space.mjs')).spaceFixture('space-chat') : space?.spaceFixture(mode)
  const dist = resolve(repo, 'tmp', build)
  const page = await browser.newPage({viewport:{width,height},hasTouch:accept?width<900:width<800,serviceWorkers:'block',
    deviceScaleFactor:accept && width<900 ? 2 : 1})
  page.setDefaultTimeout(6000)
  const requests = [], errors = [], staleRequests = []
  const reading = mode.startsWith('readability-')
  const called = ['long','framing-long'].includes(mode) ? '青山长风'.repeat(6) : '阿青'
  let changed = false, pending = reading || mode === 'decision' || mode === 'space-decision' || mode === 'framing-long'
  const sends = [], uploads = []
  const masks = new Set()
  page.on('response', r=>{
    if (r.ok() && r.url().includes('-depth-')) masks.add(new URL(r.url()).pathname)
  })
  page.on('requestfailed',r=>{
    if (r.url().includes('-depth-') && mode !== 'depth-mask' &&
        r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push('mask request failed')
  })
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(({mode,plate}) => {
    localStorage.setItem('yuanshu_access_token','isolated-local-fixture')
    if (mode.startsWith('framing-')) localStorage.setItem('yuanshu-scene-v1',JSON.stringify({
      scene:plate.includes('reading')?'reading':'coast', style:plate.endsWith('photo')?'photo':'ink'
    }))
    if (mode === 'classic' || mode === 'space-classic') localStorage.setItem('yuanshu-scene-v1',JSON.stringify({mode:'classic'}))
    if (mode.startsWith('depth-photo')) localStorage.setItem('yuanshu-scene-v1',JSON.stringify({style:'photo'}))
    if (mode.startsWith('readability-')) {
      const scene = mode.split('-')[1]
      localStorage.setItem('yuanshu-scene-v1',JSON.stringify(scene === 'classic' ? {mode:'classic'} : {scene}))
      localStorage.setItem('yuanshu-home-living','off')
      localStorage.setItem('pi_last_session','first')
    }
  },{mode,plate})
  await page.routeWebSocket('**/*', () => {})
  await page.route('**/*', async route => {
    const req = route.request()
    const {origin, pathname} = new URL(req.url())
    if (origin !== 'http://127.0.0.1:58888') return route.abort()
    requests.push(pathname)
    if ((['depth-fallback','depth-rotate-fail'].includes(mode) && pathname.includes('star-tide-portrait')) ||
        (mode === 'depth-photo-fallback' && pathname.includes('coast-photo-portrait')) ||
        (mode === 'depth-mask' && pathname.includes('star-depth-portrait')) ||
        (mode === 'depth-missing' && pathname.includes('star-tide'))) return route.abort()
    if (!pathname.startsWith('/api/')) {
      const path = resolve(dist, '.' + (pathname === '/' ? '/index.html' : pathname))
      if (!path.startsWith(dist+sep)) return route.abort()
      return route.fulfill({path}).catch(()=>route.abort())
    }
    if (accept && pathname === '/api/sessions/db/list') return route.fulfill({json:{sessions:[]}})
    if (accept && pathname === '/api/sessions/db/stats') return route.fulfill({json:{
      total:0,totalMB:0,health:{ok:0,large:0,oversized:0},lastRebuild:null
    }})
    const response = fixture?.respond(pathname,req.method())
    if (response) return route.fulfill(response)
    if (reading && pathname==='/api/sessions') return route.fulfill({json:{sessions:[
      {id:'first',name:'崆峒山的分镜',preview:'确认拍摄路线',updatedAt:new Date().toISOString(),pinned:true},
      {id:'second',name:'周末的旅行安排',preview:'先去看日出',updatedAt:new Date().toISOString(),pinned:true}
    ]}})
    if (changed && ['/api/models','/api/sessions','/api/goal-loop/history'].includes(pathname)
      && req.headers().authorization !== 'Bearer next-local-fixture') staleRequests.push(pathname)
    if (pathname === '/api/system/token') changed = true
    if (pathname === '/api/runs' && req.method() === 'POST') sends.push(req.postDataJSON())
    if (pathname === '/api/files/upload') uploads.push(req.postDataJSON())
    if (mode === 'decision' && pathname === '/api/goal-loop/history')
      await new Promise(resolve => setTimeout(resolve, 1100))
    const responses = {
      '/api/persona':{definition:{called}},
      '/api/models':{models:[]},
      '/api/followups':{open:[],closed:[],supplies:[],muted:[]},
      '/api/sessions':req.method() === 'POST' ? {id:'fresh'} : {sessions:[{id:'allowed',title:'会话'}]},
      '/api/files/upload':{path:'附件.txt'},
      '/api/ws/read':{content:'demo'},
      '/api/runs':{runId:'test-run',sessionId:'fresh',status:'completed',lastSeq:0},
      '/api/sessions/fresh/messages':{messages:[]},
      '/api/agent-status':{busy:mode === 'working' || mode === 'transition' ? [{id:'hidden'},{id:'allowed'}] : []},
      '/api/theme-prefs':req.method() === 'POST' ? req.postDataJSON() : {},
      '/api/goal-loop/history':{goals:pending ? [{id:'g&1',status:'active',title:'安排',log:[],
        insights:Array.from({length:reading ? 6 : 1},(_,i)=>({id:'i?'+(i+1),problem:'讨论',status:'pending',options:[]}))}] : []},
    }
    return route.fulfill({json:responses[pathname] || {}})
  })
  try {
    if (reading) {
      await (await import('./check-readability.mjs')).checkReadability({page,mode,width,repo,before})
      assert.deepEqual(errors,[])
      return
    }
    if (accept) {
      const writes = []
      page.on('request',request=>{
        const url = new URL(request.url())
        if (request.method()!=='GET' && /^\/api\/(runs|tasks|sessions|files|goal-loop)(\/|$)/.test(url.pathname))
          writes.push([request.method(),url.pathname])
        if (url.searchParams.has('token') || url.href.includes('isolated-local-fixture')) errors.push('URL exposed fixture')
      })
      await (await import('./check-accept.mjs')).checkAccept({page,mode,width,height})
      assert.deepEqual(writes,[])
      assert.deepEqual(errors,[])
      return
    }
    if (space) {
      await space.checkSpace({page,fixture,mode,requests,width,height,repo})
      assert.deepEqual(errors,[])
      return
    }
    if (mode === 'switch') {
      await page.goto('http://127.0.0.1:58888/?setup=1#/home')
      await page.getByRole('button',{name:'自定义',exact:true}).click()
      await page.getByLabel('访问令牌',{exact:true}).fill('next-local-fixture')
      const refreshed = page.waitForResponse(r=>changed && r.url().endsWith('/api/goal-loop/history'))
      await page.getByText('保存令牌，下一步').click()
      await refreshed
      await page.getByText('选择模型服务商',{exact:true}).waitFor()
      assert.deepEqual(staleRequests,[])
      console.log('setup: only new account used for revalidation')
      return
    }
    if (mode === 'before' || mode === 'after') {
      await page.clock.setFixedTime(new Date(2026,11,23,19,30))
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.goto('http://127.0.0.1:58888/#/home')
      await page.locator('.ys-landing h1').filter({hasText:'阿青'}).waitFor()
      await page.locator('.ys-sky img').evaluate(img=>img.decode())
      await page.waitForLoadState('networkidle')
      await page.screenshot({path:resolve(repo,'tmp','coast-review-'+mode+'.png'),animations:'disabled'})
      assert.deepEqual(errors,[])
      return
    }
    if (mode.startsWith('framing-')) {
      await page.clock.setFixedTime(new Date(2026,11,23,19,30))
      await page.emulateMedia({reducedMotion:'reduce'})
    }
    await page.goto('http://127.0.0.1:58888/#/home')
    const home = page.locator('.ys-landing')
    const input = home.locator('textarea')
    await input.waitFor()
    await home.locator('h1').filter({hasText:called}).waitFor()
    if (mode.startsWith('framing-')) {
      const { checkFraming } = await import('./check-framing.mjs')
      const issues = await checkFraming({page,home,called,pending,width,height,plate,requests})
      if (process.env.YUANSHU_CAPTURE_HOME && !pending && [390,844,1440].includes(width)) {
        await page.waitForLoadState('networkidle')
        await page.screenshot({path:resolve(repo,'tmp',plate+'-'+width+'.png'),animations:'disabled'})
      }
      assert.deepEqual(errors,[])
      return issues
    }
    if (mode === 'classic') {
      assert.equal(await home.locator('.ys-sky').count(),0)
      assert(!requests.includes('/api/agent-status'))
      return
    }
    if (mode.startsWith('depth')) {
      const { checkDepth } = await import('./check-depth.mjs')
      await checkDepth({page,home,mode,requests,width,height,repo,masks})
      assert.deepEqual(errors,[])
      return
    }
    await home.locator('img').evaluate(img=>img.decode())
    const initial = mode === 'transition' ? 'working' : ['long','send'].includes(mode) ? 'idle' : mode
    if (!baseline) await page.locator('[data-presence="'+initial+'"]').waitFor()
    const metrics = await home.evaluate(el => ({
      width:el.clientWidth,scroll:el.scrollWidth, height:el.clientHeight,
      input:Math.round(el.querySelector('form').getBoundingClientRect().bottom),
      footer:Math.round(el.querySelector('footer').getBoundingClientRect().bottom),
      ms:Math.round(performance.now())
    }))
    const art = requests.filter(p=>!p.includes('-depth-') && /star-tide|window-reading|coast-photo|reading-photo/.test(p))
    console.log(mode,width,height,metrics,requests.length,'requests',art.length,'scene images')
    assert.equal(metrics.width,metrics.scroll)
    assert.equal(art.length,1)
    if (baseline) return
    if (process.env.YUANSHU_CAPTURE_HOME && mode !== 'long') {
      await page.screenshot({path:resolve(repo, 'tmp', 'home-'+mode+'-'+width+'.png')})
    }
    assert(metrics.input<=metrics.height, 'send button below viewport')
    if (mode === 'long') assert((await home.locator('h1').textContent()).includes('青山长风'.repeat(6)))
    assert.equal(await home.locator('select').inputValue(),'auto/auto')
    await input.fill('周五的草稿')
    await home.locator('input[type=file]').setInputFiles({name:'附件.txt',mimeType:'text/plain',buffer:Buffer.from('demo')})
    if (mode === 'send') {
      const sent = page.waitForRequest(r=>r.url().endsWith('/api/runs') && r.method()==='POST')
      await home.getByLabel('发送到新对话').click()
      await sent
      await page.waitForURL('**/#/chat')
      await page.goBack()
      await input.waitFor()
      assert.equal(sends.length,1)
      assert.equal(sends[0].sessionId,'fresh')
      assert.equal(sends[0].message,'周五的草稿')
      assert(!('model' in sends[0]))
      assert.deepEqual(sends[0].files,[{path:'附件.txt',content:'demo'}])
      assert.equal(uploads.length,1)
      assert.equal(uploads[0].sessionId,'fresh')
      assert.equal(await input.inputValue(),'')
      assert.equal(await home.locator('.ys-file').count(),0)
      console.log('mock send: one request, auto model, attachment bound to new session')
      return
    }
    const action = home.locator('.ys-presence button')
    if (mode==='transition') {
      const picture = await home.locator('img').getAttribute('src')
      await input.focus()
      for (const state of ['decision','working']) {
        pending = state === 'decision'
        await page.context().setOffline(true)
        await action.waitFor({state:'detached'})
        await page.context().setOffline(false)
        await page.locator('.ys-landing[data-presence="'+state+'"]').waitFor({timeout:12000})
        assert.equal(await home.locator('img').getAttribute('src'),picture)
        assert.equal(await input.inputValue(),'周五的草稿')
        assert(await input.evaluate(el=>el===document.activeElement))
        await home.locator('.ys-file').waitFor()
        assert.equal(await action.count(),1)
      }
      console.log('working → decision → working: focus, draft, file and image retained')
    } else if (mode==='decision') {
      assert(!requests.includes('/api/agent-status'))
      await action.click()
      await page.locator('[data-insight-id="i?1"]:focus').waitFor()
      await page.goBack()
    } else if (mode==='working') {
      await home.getByText('继续对话').click()
      await page.waitForURL('**/#/chat')
      await page.evaluate(() => window.dispatchEvent(new CustomEvent('pi-open-panel',{detail:'workspace'})))
      await page.locator('.mobile-tab-bar[inert]').waitFor({state:'attached'})
      await page.goBack()
      await action.click()
      await page.waitForURL('**/#/chat')
      await page.locator('.mobile-tab-bar:not([inert])').waitFor()
      assert.equal(await page.evaluate(()=>localStorage.getItem('pi_last_session')),'allowed')
      await page.goBack()
    } else {
      assert.equal(await action.count(),0)
      const sky = home.locator('.ys-sky')
      const animations = () => sky.evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.animationName))
      await home.locator('.ys-atmosphere[data-active]').waitFor()
      assert((await animations()).includes('ys-meteor'))
      await home.getByTitle('暂停动效').click()
      assert.deepEqual(await animations(),[])
      await home.getByTitle('切换场景').click()
      await home.getByTitle('开启动效').click()
      const reading = await animations()
      assert(reading.includes('ys-dust') && !reading.includes('ys-meteor'))
      await page.evaluate(()=>document.documentElement.setAttribute('data-lite',''))
      assert.deepEqual(await animations(),[])
      await page.evaluate(()=>document.documentElement.removeAttribute('data-lite'))
      await page.emulateMedia({reducedMotion:'reduce'})
      assert.deepEqual(await animations(),[])
      await home.getByText('切回 A 版').click()
      assert.equal(await home.locator('.ys-atmosphere').count(),0)
      assert.equal(await input.inputValue(),'周五的草稿')
      await home.locator('.ys-file').waitFor()
      if (mode === 'idle' && width === 390) {
        const count = requests.filter(path=>path==='/api/agent-status').length
        await page.reload()
        await home.getByText('共生空间').waitFor()
        assert.equal(await home.locator('.ys-atmosphere').count(),0)
        assert.equal(requests.filter(path=>path==='/api/agent-status').length,count)
        await home.getByText('共生空间').click()
        await home.locator('.ys-atmosphere').waitFor()
        await page.reload()
        await home.getByText('切回 A 版').waitFor()
        await home.locator('.ys-atmosphere').waitFor()
        assert.deepEqual(errors,[])
        console.log('mobile: A and living preferences survive reload')
        return
      }
      await home.getByText('共生空间').click()
    }
    await home.locator('.ys-file').waitFor()
    assert.equal(await input.inputValue(),'周五的草稿')
    if (mode==='working' || mode==='decision') {
      await action.waitFor()
      await page.context().setOffline(true)
      await action.waitFor({state:'detached'})
      // Let pending fetches reach the network interceptor before restoring connectivity.
      await page.waitForFunction(() => !navigator.onLine)
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
      if (mode === 'decision') assert(!requests.includes('/api/agent-status'), 'unexpected activity lookup on disconnect')
      await page.context().setOffline(false)
      await action.waitFor({timeout:12000})
      if (mode === 'decision') assert(!requests.includes('/api/agent-status'), 'unexpected activity lookup during reconnect')
    }
    assert.deepEqual(errors,[])
  } catch (e) {
    console.error(mode, errors.slice(0,3), (await page.locator('body').innerText()).slice(0,230))
    throw e
  } finally { await page.close() }
}
try {
  if (process.argv[2] === '--compare-readability') {
    assert(process.argv[3] && process.argv[4], 'supply old and new build directories under tmp')
    for (const scene of ['coast','reading']) {
      const mode='readability-'+scene
      await check(1440,900,mode,process.argv[3],true)
      await check(1440,900,mode,process.argv[4])
      await (await import('./check-readability.mjs')).compare({browser,repo,mode})
    }
  } else if (process.argv[2] === '--readability') {
    for (const scene of ['classic','coast','reading'])
      for (const size of [[1440,900],[390,844],[320,568]]) await check(...size,'readability-'+scene)
  } else if (process.argv[2] === '--accept') {
    for (const mode of process.argv.slice(4).length ? process.argv.slice(4) : ['ime','nav','classic'])
      for (const size of mode==='ime' ? [[844,390],[390,844],[320,568],[768,1024],[769,420],[899,420]] : [[390,844],[1440,900]])
        await check(...size,'accept-'+mode)
  } else if (process.argv[2] === '--space') {
    for (const mode of process.argv.slice(4).length ? process.argv.slice(4) : ['chat','classic','tide','working','decision','empty'])
      for (const size of mode==='chat' ? [[930,700],[900,700],[960,700],[961,700],[1440,900],[320,568],[390,844]] : [[320,568],[390,844],[1440,900]])
        await check(...size,'space-'+mode)
  } else if (process.argv[2] === '--compare') {
    await check(390,844,'before',process.argv[3])
    await check(390,844,'after',process.argv[4])
  } else if (process.argv[2] === '--framing') {
    const { framingSizes } = await import('./check-framing.mjs')
    const failures = []
    const plates = process.argv.slice(4)
    for (const plate of plates.length ? plates : ['star-tide','window-reading','coast-photo','reading-photo']) {
      for (const mode of ['framing-normal','framing-long']) {
        for (const [width,height] of framingSizes) {
          const issues = await check(width,height,mode,undefined,false,plate)
          if (issues.length) failures.push({plate,mode,width,height,issues})
        }
      }
      console.log(plate,framingSizes.length*2,'framing checks')
    }
    console.log('Framing failures:',failures.length)
    assert.deepEqual(failures,[])
  } else if (process.argv[2] === '--depth') {
    await check(844,390,'depth-rotate-fail')
    for (const size of [[375,420],[390,480],[390,844],[320,568],[412,915],[599,640],[600,960],[768,1024],[1440,900]])
      await check(...size,'depth')
    for (const mode of ['fallback','mask','missing','photo','photo-fallback']) await check(390,844,'depth-'+mode)
  } else {
    if (process.argv[2]) await check(390,844,'baseline',process.argv[2])
    for (const args of [[320,568,'long'],[390,844,'transition'],[390,844,'send'],[390,844,'switch'],[390,844,'idle'],
      [320,568,'decision'],[390,844,'working'],[768,1024,'long'],[1440,900,'idle'],
      [390,844,'classic']]) await check(...args)
  }
} finally { await browser.close() }
