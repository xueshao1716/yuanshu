import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve, sep } from 'node:path'
import { existsSync } from 'node:fs'

// Only use an isolated verification build. No live server or image provider.
const dist=resolve(process.argv[2])
assert.ok(existsSync(resolve(dist,'index.html')))
const browser=await chromium.launch({channel:'msedge'})
async function check(width,height) {
  const mobile=width<500
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,
    reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'})
  page.setDefaultTimeout(6500)
  const errors=[],writes=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>localStorage.setItem('yuanshu_access_token','isolated-local-fixture'))
  const workspace='test',id='11111111-1234-4321-aaaa-123456789000'
  const created=Date.now()-32000
  const items=[{slot:0,state:'done',started:created,ended:created+1000,url:'/api/ws/file?path=sample.png'},
    {slot:1,state:'running',started:created},{slot:2,state:'queued',ahead:1}]
  const batch={workspace,id,source:'chat',position:'s1',requestId:'test',provider:'local',modelId:'image',size:'1024x1536',created,items}
  // 动态必须取回不在近期列表中的原批次，不能误开当前绘制中的同类任务。
  const history={...batch,id:'33333333-1234-4321-aaaa-123456789000',requestId:'old',
    items:[items[0],{...items[0],slot:1,url:'/api/ws/file?path=broken.png'}]}
  const row={id:'22222222-1234-4321-aaaa-123456789000',source:'image',batchId:history.id,ts:created,
    title:'鹈鹕出图完成',body:'已完成两张',read:true,unread:0,pending:false,status:'已结束'}
  let revoked=false
  await page.routeWebSocket('**/*',ws=>ws.close())
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname
    if (url.hostname!=='127.0.0.1') return route.abort()
    if (!path.startsWith('/api/')) {
      const file=resolve(dist,'.'+(path==='/'?'/index.html':path))
      if(!file.startsWith(dist+sep) || !existsSync(file)) return route.abort()
      return route.fulfill({path:file})
    }
    if (path==='/api/ws/file' && url.searchParams.get('path')==='broken.png')
      return route.fulfill({contentType:'image/png',body:'invalid png'})
    if (path==='/api/ws/file') return route.fulfill({contentType:'image/png',
      body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')})
    if(path.startsWith('/api/image-batches') && req.method()==='POST') {
      writes.push([path,req.postDataJSON()])
      items[1]={...items[1],state:'unknown',ended:Date.now(),note:'可能已计费'}
      return route.fulfill({status:202,json:batch})
    }
    if(path==='/api/image-batches' && revoked) return route.fulfill({status:403,json:{error:'设备已撤权'}})
    if(path==='/api/image-batches' && url.searchParams.has('id')) {
      if(url.searchParams.get('id')!==history.id || url.searchParams.get('workspace')!==workspace)
        return route.fulfill({status:404,json:{error:'批次不存在'}})
      return route.fulfill({json:history})
    }
    const responses={
      '/api/dynamics/count':{workspace,unread:0,through:1},
      '/api/dynamics':{workspace,unread:0,through:1,items:[{...row,members:[row]}],next:null,reset:false},
      '/api/dynamics/detail':row,
      '/api/image-batches':{workspace,enabled:true,control:true,initiate:true,now:Date.now(),batches:[batch]},
      '/api/persona':{definition:{called:'阿青'}},'/api/models':{models:[]},
      '/api/followups':{open:[],closed:[],supplies:[],muted:[]},
      '/api/sessions':{sessions:[]},'/api/agent-status':{busy:[]},'/api/goal-loop/history':{goals:[]},
    }
    return route.fulfill({json:responses[path]||{}})
  })
  try {
    await page.goto('http://127.0.0.1:58888/#/home')
    const strip=page.locator('.ink-strip')
    await strip.waitFor()
    assert.equal(await strip.count(),1)
    if(mobile) await strip.tap()
    else { await strip.focus(); await page.keyboard.press('Enter') }
    const dialog=page.locator('.ink-dialog')
    await dialog.locator('img[data-ready=true]').waitFor()
    const frames=dialog.locator('.ink-frame')
    assert.equal(await frames.count(),3)
    const boxes=await frames.evaluateAll(list=>list.map(n=>n.getBoundingClientRect().y))
    assert.equal(new Set(boxes).size,mobile?3:1)
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    const motion=await dialog.locator('.ink-orbit i').first().evaluate(el=>getComputedStyle(el).animationName)
    assert.equal(motion==='none',mobile)
    const stop=dialog.getByRole('button',{name:'停止',exact:true})
    if(mobile) await stop.tap()
    else await stop.click()
    await dialog.getByText('结果待核对').waitFor()
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
    const trigger=page.getByRole('button',{name:'动态',exact:true})
    if (mobile) await trigger.tap()
    else await trigger.click()
    const entry=page.locator('.dynamic-list button').filter({hasText:row.title})
    if (mobile) await entry.tap()
    else await entry.click()
    await page.locator('.dynamic-center img[data-ready=true]').waitFor()
    const center=page.locator('.dynamic-center')
    await center.getByText('图片无法读取，请核对资产库或授权').waitFor()
    assert.equal(await center.locator('.ink-frame').count(),2)
    revoked=true
    await page.evaluate(()=>window.dispatchEvent(new Event('yuanshu-dynamics-refresh')))
    await center.getByText('无法查看出图记录，请检查设备授权').waitFor()
    assert.equal(await center.locator('.ink-frame').count(),0)
    assert.deepEqual(writes,[['/api/image-batches/cancel',{id,slot:1,workspace}]])
    assert.deepEqual(errors,[])
    console.log(width,'passed: decoded, layout, motion, cancel, escape, history, broken image, revoked access')
  } catch(e) {
    console.error(width,errors,await page.locator('body').innerText().then(s=>s.slice(-320)))
    throw e
  } finally {await page.close()}
}
try { await check(1280,800); await check(390,844) } finally { await browser.close() }
