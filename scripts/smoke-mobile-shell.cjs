const { chromium } = require('playwright'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
// Run after building the frontend. No network requests leave the browser fixture.
// node scripts/smoke-mobile-shell.cjs [workbench-dist] [packaged-app-dist]
const web = path.resolve(process.argv[2] || 'frontend/dist')
const app = process.argv[3] && path.resolve(process.argv[3])
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const screenshots = process.env.YUANSHU_SMOKE_SHOTS

async function main() {
  const browser = await chromium.launch({ executablePath: fs.existsSync(chrome) ? chrome : undefined, headless: true })
  const p = await browser.newPage({ viewport: { width: 390, height: 820 }, serviceWorkers: 'block' })
  p.setDefaultTimeout(8000)
  const errors = []
  p.on('pageerror', e => { errors.push(e.message); console.log('ERROR', e.stack.slice(0, 540)) })
  const workspace = 'b'.repeat(24), id = i => 'aaaaaaaa-aaaa-aaaa-aaaa-' + String(i).padStart(12, '0')
  const now = new Date().setHours(14, 0, 0, 0)
  const rows = Array.from({ length: 102 }, (_, i) => ({ id: id(i), ts: now - i * 3600000, seq: 102 - i, read: false, source: ['watchdog', 'task', 'image', 'companion'][i % 4], pending: !(i % 3), title: '消息' + i + '：后台任务没有按计划完成，请查看记录并核对原因'.repeat(2), body: '这是专用测试数据，无实际任务。'.repeat(5), status: '已记录' }))
  const photo = { path:'生成物/图片/2026-12-29/【示例】.png', caption:'演示模型 · 实际 832×1248 · 目标 1024×1536', exact:false }
  Object.assign(rows[1], { source:'run', status:'已结束', title:'检查图片通道 · 已结束', durationMs:72688,
    body:'已出图：演示模型 · 实际 832×1248 · 目标 1024×1536\n另一个模型：HTTP 403，没有访问权限。\n\n已切换模型，图片尺寸仍需调整。',
    images:[photo], summaryOnly:false })
  const counts = () => ({ workspace, through: rows[0].seq, unread: rows.filter(r => !r.read).length })
  const origin = 'https://test.invalid'
  let shell = false

  await p.routeWebSocket('**/*', ws => ws.close())
  await p.route('**/*', async r => {
    const u = new URL(r.request().url()), q = u.searchParams, f = u.pathname
    if (u.origin !== origin) return r.abort()
    if (f.startsWith('/api/')) {

      let json = { ok: true, batches: [], models: [], sessions: [], items: [], tasks: [], list: [], data: [], needsSetup: false }
      if (f === '/api/run/overview') json = { active: [], recent: [] }
      if (f === '/api/ticket') json = { ticket:'mock-media', exp:Date.now()+60000 }
      if (f === '/api/ws/file' && q.get('path') === photo.path && q.get('ticket') === 'mock-media' && !q.has('token')) {
        return r.fulfill({ contentType:'image/png', body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64') })
      }
      if (f === '/api/dynamics/count') json = counts()
      if (f === '/api/dynamics') json = { ...counts(), items: rows.filter(x => (!q.get('source') || x.source === q.get('source')) && (q.get('unread') !== '1' || !x.read) && (q.get('pending') !== '1' || x.pending)).map(x => ({ ...x, unread: +!x.read, members: [x] })) }
      if (f === '/api/dynamics/detail') json = rows.find(x => x.id === q.get('id'))
      if (f === '/api/dynamics/read') {
        const change = r.request().postDataJSON()
        if (change.through) rows.unshift({ ...rows[0], seq: 103, id: id(103), read: false, title: '并发到达' })
        for (const row of rows) if (row.seq <= change.through || row.id === change.id) row.read = change.read ?? true
      }
      return r.fulfill({ json })
    }
    const root = shell ? app || (f.startsWith('/branding/') ? web : path.resolve('app/startup')) : web
    const file = path.join(root, f === '/' ? 'index.html' : f)
    if (!file.startsWith(root + path.sep)) return r.abort()
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return r.fulfill({ status: 404, body: '' })
    return r.fulfill({ path: file, ...(/\.m?js$/.test(file) ? { contentType: 'text/javascript' } : {}) })
  })

  await p.addInitScript(() => {
    localStorage.yuanshu_access_token = 'mock-only'
    window.YuanshuBridge = { setDarkStatusIcons: b => window.icons = b, requestInsets: () => document.documentElement.style.setProperty('--pi-native-top', '48px'), peekDynamic: () => window.pending, ackDynamic: s => { if (window.pending === s) window.pending = null } }
  })
  const go = () => p.goto(origin + '/#/home', { waitUntil: 'domcontentloaded' })
  const loc = s => p.locator(s), click = s => loc(s).first().click(), txt = s => p.getByText(s, { exact: true }).first().click()

  try {

    await go()
    await loc('.mobile-tab-button').first().waitFor()
    assert.equal(await loc('.mobile-tab-button').count(), 4)
    await loc('.mobile-tab-icon .dynamic-badge').filter({ hasText: '99+' }).waitFor()
    await loc('.ys-sky').first().waitFor()
    await p.waitForFunction(() => document.querySelector('.ys-sky')?.getBoundingClientRect().top === 0)
    assert.ok((await loc('.ys-wordmark').first().boundingBox()).y >= 48)
    if (screenshots) await p.screenshot({ path: path.join(screenshots, 'home.png') })
    await loc('.mobile-tab-button').nth(1).click()
    await loc('.chat-topbar').waitFor()
    await p.waitForFunction(() => document.querySelector('.chat-topbar')?.getBoundingClientRect().top === 48)
    // The scene must start behind the status bar, not restart below the safe inset.
    const checkSurface = async (selector, header) => {
      await loc(header).first().waitFor()
      const surface = await loc(selector).evaluate(el => {
        const shell = el.closest('.mobile-app-root'), page = getComputedStyle(el)
        return [shell.getBoundingClientRect().top, getComputedStyle(shell).backgroundImage,
          page.backgroundImage, page.backgroundColor]
      })
      assert.equal(surface[0], 0)
      assert.notEqual(surface[1], 'none', selector + ': missing scene behind status bar')
      assert.deepEqual(surface.slice(2), ['none', 'rgba(0, 0, 0, 0)'])
      assert.ok((await loc(header).first().boundingBox()).y >= 48)
    }
    await checkSurface('[data-chat-content]', '.chat-topbar')
    assert.equal(await loc('.chat-topbar').evaluate(el => getComputedStyle(el).backdropFilter), 'none')
    if (screenshots) await p.screenshot({ path: path.join(screenshots, 'chat.png') })
    await loc('.mobile-tab-button').nth(2).click()
    await checkSurface('[data-workspace=board]', '[data-workspace=board] .page-header h1')
    await loc('.mobile-tab-button').nth(1).click()
    await checkSurface('[data-chat-content]', '.chat-topbar')
    await click('.mobile-tab-button:last-child')
    await click('.dynamic-entry')
    await loc('.dynamic-row').first().waitFor()
    const back = () => click('.dynamic-back')
    const menu = () => click('.mobile-tab-button:last-child')
    const check = async (width, top, dark) => {
      await p.setViewportSize({ width, height: 760 })
      await p.evaluate(([px, dark]) => {
        const root = document.documentElement
        root.style.setProperty('--pi-native-top', px + 'px')
        if (dark) root.dataset.theme = 'obsidian'
        else { delete root.dataset.scene; root.dataset.theme = 'mist' }
      }, [top, dark])
      const box = await loc('.dynamic-back').boundingBox()
      assert.ok(box.y >= top && box.width >= 44 && box.height >= 44)
      assert.equal(await loc('.dynamic-center').evaluate(el => el.scrollWidth - el.clientWidth), 0)
      assert.equal(await loc('.dynamic-filters').evaluate(el => el.scrollWidth - el.clientWidth), 0)
      assert.equal(await loc('.dynamic-list').evaluate(el => el.scrollWidth - el.clientWidth), 0)
      if (screenshots) await p.screenshot({ path: path.join(screenshots, 'dyn' + width + '.png') })
      console.log(width, top, box.y)
    }
    for (const [w, t, d] of [[390, 48, true], [320, 24, false], [430, 0, false], [360, 48, false]]) await check(w, t, d)

    await loc('.dynamic-filters select').selectOption('run')
    await loc('.dynamic-row > button').filter({hasText:'检查图片通道'}).click()
    await loc('.dynamic-center article small').filter({hasText:'用时 73 秒'}).waitFor()
    assert.doesNotMatch(await loc('.dynamic-center article').innerText(), /仅保存摘要/)
    await click('.dynamic-images button[aria-label^="放大查看"]')
    await p.waitForFunction(()=>document.querySelector('.dynamic-photo img')?.naturalWidth>0)
    assert.ok((await loc('[aria-label="关闭大图"]').boundingBox()).y>=48)
    await click('[aria-label="关闭大图"]')
    await loc('.dynamic-center article h2').waitFor()
    assert.equal(await loc('.dynamic-center article').evaluate(el=>el.scrollWidth-el.clientWidth),0)
    if (screenshots) await p.screenshot({ path:path.join(screenshots,'report.png') })
    await back()
    await txt('待处理')
    await loc('.dynamic-filters select').selectOption('task')
    await loc('.dynamic-row').first().waitFor()
    await loc('.dynamic-row').nth(5).scrollIntoViewIfNeeded()
    const scroll = () => loc('.dynamic-list').evaluate(el => el.scrollTop)
    const pos = await scroll()
    assert.ok(pos > 0)
    await loc('.dynamic-row > button').nth(5).click()
    await loc('.dynamic-center article h2').waitFor()
    if (screenshots) await p.screenshot({ path: path.join(screenshots, 'detail.png') })
    await back()
    assert.equal(await loc('.dynamic-filters select').inputValue(), 'task')
    assert.equal(await scroll(), pos)
    await back()
    await loc('.dynamic-entry').waitFor()
    await click('.mobile-more-sheet header button')

    const notify = async id => p.evaluate(target => { window.pending = target; window.dispatchEvent(new Event('yuanshu-dynamic-pending')) }, workspace + ':' + id)
    await notify(id(2))
    await loc('article h2').filter({ hasText: '消息2：' }).waitFor()
    await notify(id(3))
    await loc('article h2').filter({ hasText: '消息3：' }).waitFor()
    await back()
    await back()
    assert.equal(await loc('.mobile-more-sheet').count(), 0)
    await menu()
    await click('.dynamic-entry')
    await txt('全部')
    await loc('.dynamic-filters select').selectOption('')
    await txt('全部已读')
    await loc('.dynamic-center header span').filter({ hasText: '1 条未读' }).waitFor()
    await txt('未读')
    await loc('.dynamic-row').filter({ hasText: '并发到达' }).waitFor()
    assert.equal(await loc('.dynamic-row').count(), 1)
    await back()
    await loc('.dynamic-entry .dynamic-badge').filter({ hasText: '1' }).waitFor()
    console.log('menu detail scroll native bulk passed')

    await p.setViewportSize({ width: 1440, height: 900 })
    await click('.dynamic-trigger')
    await loc('.dynamic-center[data-mobile=false]').waitFor()
    await click('[aria-label="关闭动态"]')
    console.log('desktop passed')

    shell = true
    await p.setViewportSize({ width: 360, height: 780 })
    await p.goto(origin + '/connect.html')
    await loc('#setup').waitFor()
    await loc('#workspace-url').fill('https://app.invalid')
    await p.context().setOffline(true)
    await click('#connect-form button')
    await loc('#status').filter({ hasText: '网络已断开' }).waitFor()
    await click('#change')
    await loc('#setup').waitFor()
    await p.context().setOffline(false)
    assert.equal(await loc('#workspace-url').inputValue(), 'https://app.invalid')
    await p.route('https://app.invalid/**', r => r.fulfill({ body: 'ok' }))
    await p.reload({ waitUntil: 'commit' })
    await p.waitForURL('https://app.invalid/')
    await p.goBack()
    await loc('#change').waitFor()
    console.log('startup passed')
    assert.deepEqual(errors, [])
  } catch (e) { console.log((await loc('body').innerText()).slice(0, 250)); throw e }
  finally { await browser.close() }
}

main().catch(e => { console.error(e); process.exitCode = 1 })
