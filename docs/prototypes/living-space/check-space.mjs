import assert from 'node:assert/strict'
import {resolve} from 'node:path'

const emotionPath='/api/companion/emotion'
export function spaceFixture(mode) {
  let revision=0, created=false, attempts=0, conflict=false
  const run={runId:'sample',sessionId:'fresh',status:'running',lastSeq:0}
  return {
    conflict(){ conflict=true },
    respond(path,method) {
      if (path==='/api/agent-status' && mode==='space-working') return {json:{busy:[{id:'allowed'}]}}
      if (path===emotionPath && mode==='space-empty') return {json:{
        status:'unavailable',state:null,revision:0,servedAt:Date.now(),serverEpoch:'test'
      }}
      if (path===emotionPath) return {json:{
        status:'observed',sourceKind:'dialogue',observedAt:Date.now(),servedAt:Date.now(),
        scope:'global-latest',revision:++revision,serverEpoch:'test',
        state:{valence:.8,arousal:.65,dominance:.5,intensity:.6,
          primary:conflict?'neutral':'happy',tags:conflict?['task_accomplish']:[]}
      }}
      if (path==='/api/companion/preferences') return {json:{dnd:true}}
      if (mode==='space-chat' || mode==='space-classic') {
        if (path==='/api/sessions') {
          if (method==='POST') {created=true;return {json:{id:'fresh'}}}
          return {json:{sessions:created?[{id:'fresh',name:'新对话'}]:[]}}
        }
        if (path==='/api/run/overview') return {json:{active:[],recent:[]}}
        if (path==='/api/runs' && method==='POST') {
          if (++attempts===1) return {status:409,json:{error:'模拟失败'}}
          return {json:run}
        }
        if (path==='/api/runs/sample/state') return {json:run}
        if (path==='/api/runs/sample/stop') return {json:{...run,status:'stopping'}}
      }
    }
  }
}

async function visible(target,width,height) {
  await target.waitFor()
  const box=await target.boundingBox()
  assert(box && box.x>=-1 && box.y>=-1 && box.x+box.width<=width+1 && box.y+box.height<=height+1,
    target+' off-screen: '+JSON.stringify(box))
  await target.click({trial:true})
}

export async function checkSpace({page,fixture,mode,requests,width,height,repo}) {
  const classic=mode==='space-classic', chat=mode==='space-chat' || classic, mobile=width<900
  const btn=name=>page.getByRole('button',{name,exact:true})
  const snap=()=>page.screenshot({path:resolve(repo,'tmp',mode+'-'+width+'.png'),animations:'disabled'})
  const check=locator=>visible(locator,width,height)
  const start=new Date(2026,11,23,19,30)
  if (!chat) await page.clock.setFixedTime(start)
  if (mode==='space-tide') await page.addInitScript(mobile=>{
    const bridge=window.bridgeProbe={portraits:0, toggles:[]}
    if (mobile) window.YuanshuPhone={
      setPortrait:image=>{if (image.startsWith('data:image/png')) bridge.portraits++},
      setBubble:on=>bridge.toggles.push(on)
    }
    else window.__TAURI__={core:{invoke:async (cmd,args)=>{
      if (cmd!=='configure_bubble') return
      bridge.toggles.push(args.enabled)
      if (args.portrait?.startsWith('data:image/png')) bridge.portraits++
    }}}
  },mobile)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('http://127.0.0.1:58888/#/'+(chat?'chat':'home'))
  await page.waitForLoadState('networkidle')
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if (chat) {
    const input=page.getByLabel('消息输入框',{exact:true})
    await check(input)
    await snap()
    const redundant=await page.locator('.workstart-hero,.workstart-actions,.chat-workstart h1').count()
    if (classic) {
      await page.locator('.workstart-hero h1').waitFor()
      await page.locator('.workstart-command-grid button').first().waitFor()
      await btn('开始新对话').click({trial:true})
      await btn('搜索命令').click({trial:true})
      assert.equal(await page.locator('.scene-chat-actions').count(),0)
      console.log('classic',width,'original welcome and actions OK')
      return
    }
    const newChat=btn(mobile?'新建对话':'新建会话')
    const workspace=btn(mobile?'打开工作区':'切换右栏')
    for (const target of [newChat,workspace,btn('搜索命令')]) await check(target)
    await newChat.click()
    await page.waitForFunction(()=>localStorage.getItem('pi_last_session')==='fresh')
    await input.fill('未发出的草稿')
    await btn('搜索命令').click()
    await page.getByRole('dialog',{name:'命令面板'}).waitFor()
    await page.keyboard.press('Escape')
    if (mobile) {
      await btn('打开会话列表').click()
      await page.getByLabel('搜索会话',{exact:true}).waitFor()
      await btn('收起会话栏').click()
      await btn('对话').click()
      await btn('收起会话栏').click()
    } else {
      await btn('收起会话栏').click()
      await check(newChat)
      await check(btn('搜索命令'))
      await btn('展开会话栏').click()
      await page.getByLabel('搜索会话',{exact:true}).waitFor()
    }
    if (await workspace.getAttribute('aria-pressed')==='true') await btn('关闭辅助工具面板').click()
    await workspace.click()
    await btn('关闭辅助工具面板').waitFor()
    if (!mobile) {
      await check(newChat)
      await check(btn('搜索命令'))
    }
    await btn('关闭辅助工具面板').click()
    await btn('更多').click()
    const menu=page.locator(mobile?'.mobile-more-sheet':'.ys-directory')
    for (const name of ['登录管理','模型管理']) await menu.getByText(name,{exact:true}).click({trial:true})
    if (!mobile) {
      await menu.getByLabel('固定模型管理',{exact:true}).click()
      await menu.getByLabel('取消固定模型管理',{exact:true}).waitFor()
    }
    await page.keyboard.press('Escape')
    if (width>=1100) await check(btn('模型管理'))
    assert.equal(await input.inputValue(),'未发出的草稿')
    const sends=[]
    page.on('request',req=>{
      if (req.url().endsWith('/api/runs') && req.method()==='POST') sends.push(req.postDataJSON().message)
    })
    await btn('发送消息').click()
    await btn('重试这一条').waitFor()
    if (!mobile) await check(btn('搜索命令'))
    await btn('重试这一条').click()
    const stop=page.waitForRequest(r=>r.url().endsWith('/api/runs/sample/stop') && r.method()==='POST')
    await btn('停止生成').click()
    await stop
    assert.deepEqual(sends,['未发出的草稿','未发出的草稿'])
    assert.equal(redundant,0)
    console.log('chat',width,'navigation, draft, retry and stop OK')
    return
  }
  const tide=page.locator('.ys-mood')
  const atmosphere=page.locator('.ys-atmosphere')
  const doll=page.locator('.xiaoyu-widget .companion-portrait.is-compact')
  const wave=()=>tide.locator('span i').evaluateAll(bars=>bars.map(i=>i.style.height))
  const light=()=>atmosphere.evaluate(el=>getComputedStyle(el,'::before').backgroundImage)
  async function synced(tone) {
    const colors=[]
    for (const item of [tide,atmosphere,doll]) {
      await item.waitFor({state:'attached'})
      assert.equal(await item.getAttribute('data-tide'),tone)
      colors.push(await item.evaluate(el=>getComputedStyle(el).getPropertyValue('--sea').trim()))
    }
    assert(colors[0] && new Set(colors).size===1,JSON.stringify(colors))
  }
  if (mode==='space-empty') {
    await synced('neutral')
    await tide.click()
    const label=page.locator('.tide-scene[data-status=unavailable] .mood-current')
    await label.waitFor()
    await page.context().setOffline(true)
    await page.clock.setFixedTime(new Date(+start+62000))
    await page.waitForFunction(()=>!navigator.onLine)
    assert.equal(await label.textContent(),'暂无观测')
    await synced('neutral')
    console.log('empty',width,'offline without history remains unavailable')
    return
  }
  const task=mode==='space-working'?'working':mode==='space-decision'?'decision':null
  const presence=page.locator('.ys-landing[data-presence="'+task+'"]')
  if (task) await presence.waitFor()
  await synced('warm')
  const bars=await wave(), glow=await light()
  assert.equal(bars.length,7)
  assert.equal(requests.filter(p=>p===emotionPath).length,1)
  if (task) {
    fixture.conflict()
    await page.reload()
    await presence.waitFor()
    await page.waitForLoadState('networkidle')
    await synced('neutral')
    assert.equal(await light(),glow)
    async function assertChatNeutral() {
      await page.evaluate(()=>{ location.hash='/chat' })
      const orb=btn('查看情绪潮汐与真人形象')
      await orb.waitFor()
      const copy=await orb.evaluate(el=>[el.textContent,el.title,...Array.from(el.querySelectorAll('[aria-label]'),e=>e.ariaLabel)])
      assert(!copy.join(' ').includes('交付达成'),JSON.stringify(copy))
      assert.equal(copy[0],'潮汐')
      assert.equal(copy[2],'情绪潮汐')
    }
    // ChatArea polls its own status. Only the decision page must skip the lookup.
    if (task==='decision') assert(!requests.includes('/api/agent-status'))
    await assertChatNeutral()
    await page.goBack()
    await presence.waitFor()
    const sinceReturn=requests.length
    await tide.click()
    const panel=page.locator('.tide-scene')
    await panel.waitFor()
    assert(!(await panel.innerText()).includes('交付达成'))
    await page.context().setOffline(true)
    await page.clock.setFixedTime(new Date(+start+2000))
    await panel.locator('time').waitFor()
    await page.locator('.tide-scene[data-status=stale]').waitFor()
    assert(!(await panel.innerText()).includes('交付达成'))
    if (task==='decision') assert(!requests.slice(sinceReturn).includes('/api/agent-status'))
    await btn('关闭形象面板').click()
    await assertChatNeutral()
    console.log(task,width,'task light retained, no false completion when disconnected')
    return
  }
  await snap()
  await tide.click()
  await btn('关闭形象面板').click()
  await page.clock.setFixedTime(new Date(+start+62000))
  await page.locator('.ys-mood[data-tide=neutral]').waitFor()
  await synced('neutral')
  assert.notDeepEqual(await wave(),bars)
  assert.notEqual(await light(),glow)
  await page.waitForFunction(()=>window.bridgeProbe.portraits>0)
  await page.locator('.xiaoyu-widget').click()
  await btn('隐藏').click()
  await doll.waitFor({state:'detached'})
  await check(tide)
  assert(!(await page.evaluate(()=>window.bridgeProbe.toggles)).includes(false))
  await check(page.getByLabel('输入消息',{exact:true}))
  await page.reload()
  await page.locator('.ys-mood[data-tide=warm]').waitFor()
  await page.locator('.ys-atmosphere[data-tide=warm]').waitFor({state:'attached'})
  assert.equal(await doll.count(),0)
  await page.waitForFunction(()=>window.bridgeProbe.portraits>0)
  const toggles=await page.evaluate(()=>window.bridgeProbe.toggles)
  if (mobile) assert.deepEqual(toggles,[])
  else assert.equal(toggles.at(-1),true)
  console.log('tide',width,'same observation, expiry, panel and hide OK')
}
