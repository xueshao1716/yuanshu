// Isolated built frontend: never talks to the production API or user sessions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { createGallery } from '../../engine/companion-gallery.mjs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dist = path.resolve(root, process.env.YUANSHU_TEST_DIST || 'tmp/verification-dist');
const output = path.join(root, 'tmp/portrait-browser');
fs.mkdirSync(output, { recursive: true });
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = path.resolve(dist, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1)));
  if (!file.startsWith(dist + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); return res.end();
  }
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ headless: true, ...(process.env.YUANSHU_CHROME_PATH ? { executablePath: process.env.YUANSHU_CHROME_PATH } : {}) });
  const results = [];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 568 }, { width: 844, height: 390 }]) {
    const context = await browser.newContext({ viewport, acceptDownloads: true });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const temp = fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-portrait-'));
    const gallery = createGallery(temp);
    const errors = [];
    const decisions = [];
    let dnd = true;
    let noData = false;
    page.on('pageerror', error => errors.push(error.message));
    await context.route('**/*', route => new URL(route.request().url()).origin === `http://127.0.0.1:${server.address().port}` ? route.continue() : route.abort());
    await page.routeWebSocket('**/*', ws => ws.close());
    const handleApi = route => {
      const u = new URL(route.request().url());
      if (u.pathname === '/api/companion/gallery') {
        const id = u.searchParams.get('id');
        return route.fulfill({json:route.request().method()==='POST' ? gallery.change(route.request().postDataJSON()) : id ? gallery.images(id) : gallery.list()});
      }
      const p = new URL(route.request().url()).pathname;
      if (p.endsWith('/stream')) return route.fulfill({ contentType: 'text/event-stream', body: 'event: subscribed\ndata: {"key":"isolated","lastSeq":0}\n\n' });
      if (p === '/api/companion/preferences') {
        if (route.request().method() === 'POST') dnd = route.request().postDataJSON().dnd;
        return route.fulfill({ json: { dnd } });
      }
      if (p === '/api/companion/decision') {
        const input = route.request().postDataJSON(); decisions.push(input);
        return route.fulfill({ json: { status: 'ok', decision: { action: 'resting', expression: 'calm', utterance: '当前没有运行任务，可以安静休息。',
          reason: '隔离验收中的空闲状态', evidenceIds: [], durationMs: 10000, shouldInterrupt: false,
          sessionId: input.sessionId, contextEpoch: input.contextEpoch, basisRevision: 'r1', serverEpoch: 'browser-test',
          expiresAt: Date.now() + 10000, actualModel: { provider: 'fixture', id: 'browser-test' }, decisionSource: 'model' } } });
      }
      const json = p === '/api/persona' ? { definition: { name: '小语' } }
        : p === '/api/frontend-version' ? { appVersion: 'isolated-preview' }
        : p === '/api/companion/facts' ? { sessionId: 'isolated', serverEpoch: 'browser-test', revision: 'r1', known: true, currentBusy: false, otherBusy: 0, reading: false, evidenceIds: [] }
        : p === '/api/companion/emotion' && noData ? { state: null, status: 'unavailable', servedAt: Date.now(), revision: 2, serverEpoch: 'browser-test' }
        : p === '/api/companion/emotion' ? { state: { valence: .6, arousal: .3, dominance: .5, intensity: .4, primary: 'happy', tags: [] }, scope: 'global-latest', status: 'observed', sourceKind: 'dialogue', observedAt: Date.now(), servedAt: Date.now(), revision: 1, serverEpoch: 'browser-test' }
        : p === '/api/tasks' ? { tasks: [] }
        : p === '/api/sessions' ? { sessions: [{ id: 'isolated', name: '隔离验收', title: '隔离验收', model: 'fixture/test', updatedAt: Date.now() }] }
        : p.endsWith('/messages') ? { messages: [], truncated: false } : {};
      return route.fulfill({ json });
    };
    await context.route('**/api/**', handleApi);
    await page.addInitScript(() => {
      localStorage.setItem('yuanshu_access_token', 'isolated-portrait-test');
      localStorage.setItem('pi_last_session', 'isolated');

      localStorage.setItem('xiaoyu_mode', 'roam');
      if (innerWidth === 1440) window.__TAURI__ = {core:{invoke:async (name,args)=>{
        if (name === 'configure_bubble') window.desktopBubble = {...window.desktopBubble,...args}
      }}};
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/#/chat`);
    const widget = page.locator('.xiaoyu-widget');
    await widget.waitFor({ state: 'visible' });
    if (viewport.width === 390) {
      await page.evaluate(() => localStorage.setItem('pi_theme', 'obsidian'));
      await page.reload();
      await widget.waitFor();
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'obsidian');
    }
    await widget.locator('.companion-portrait img').evaluate(img => img.decode());
    const before = await page.locator('.xiaoyu-companion').boundingBox();
    assert.equal(before.width, viewport.width === 1440 ? 132 : 72);
    await page.waitForTimeout(800);
    assert.deepEqual(await page.locator('.xiaoyu-companion').boundingBox(), before, 'portrait cannot roam with stored roam preference');
    assert.equal(decisions.length, 0, 'DND suppresses automatic model calls');
    await widget.click();
    const panel = page.locator('#xiaoyu-panel');
    await panel.waitFor({ state: 'visible' });
    await panel.locator('.companion-portrait img').evaluate(img => img.decode());
    assert.equal(await panel.getByRole('button', { name: /Q版|自由活动/ }).count(), 0);
    assert.match(await panel.innerText(), /情绪潮汐/);
    assert.equal(await widget.getAttribute('data-skin'), 'portrait-tide');
    await panel.getByRole('link',{name:'形象管理'}).click();
    const library = page.locator('.pet-library');
    await library.waitFor();
    if (viewport.width === 1440) {
      const toggle = library.getByLabel('后台显示悬浮球')
      await page.waitForFunction(()=>window.desktopBubble?.portrait?.startsWith('data:image/png;'))
      await toggle.uncheck()
      await page.waitForFunction(()=>window.desktopBubble?.enabled === false)
      assert.equal(await widget.count(),1)
      await toggle.check()
    }
    assert.equal(await library.locator('.pet-pick').count(),9);
    assert.equal(await library.locator('.pet-options').count(),7);
    assert.ok(await library.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await library.getByRole('button',{name:'海盐插画',exact:true}).click();
    await page.locator('[data-skin="portrait-salt"]').first().waitFor();
    await page.screenshot({path:path.join(output,'library-'+viewport.width+'.png')});
    await page.evaluate(()=>location.hash='/chat');
    await widget.click();
    await panel.evaluate(el => { el.scrollTop = 0; });
    await panel.getByRole('button', { name: '休息一下', exact: true }).click();
    await panel.getByText('当前没有运行任务，可以安静休息。', { exact: true }).waitFor();
    assert.equal(decisions.length, 1);
    assert.equal(decisions[0].sessionId, 'isolated');
    await panel.locator('.companion-portrait img').evaluate(img => img.decode());
    assert.equal(await panel.getByText('该姿态素材待补，暂用基础立绘').count(), 0);
    const rect = await panel.boundingBox();
    assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= viewport.width + 1 && rect.y + rect.height <= viewport.height + 1, 'panel fits viewport');
    assert.equal(await panel.evaluate(el => el.scrollWidth <= el.clientWidth), true, 'no horizontal overflow');
    if (viewport.width === 1440) {
      await panel.screenshot({ path: path.join(output, 'panel.png') });
      await widget.screenshot({ path: path.join(output, 'widget.png') });
    }
    await page.screenshot({ path: path.join(output, `portrait-${viewport.width}.png`) });
    if (viewport.width <= 600) assert.ok(rect.width >= viewport.width - 1, 'mobile uses full width sheet');
    await panel.locator('.companion-settings > summary').click();
    const downloadPromise = page.waitForEvent('download');
    await panel.getByRole('link', { name: '下载当前立绘' }).click();
    const download = await downloadPromise;
    assert.equal(await download.failure(), null);
    assert.equal(await download.suggestedFilename(), 'yuanshu-salt-resting-v1.webp');
    assert.equal(await widget.getAttribute('data-skin'), 'portrait-salt');
    await panel.getByRole('button', { name: '放大立绘' }).click();
    const bigger = await widget.boundingBox();
    assert.ok(bigger.width > before.width && bigger.x + bigger.width <= viewport.width - 12);
    assert.ok(bigger.y + bigger.height <= viewport.height - (viewport.width <= 600 ? 104 : 28));
    await panel.getByRole('button', { name: '标准大小' }).click();
    await panel.getByLabel('说句话', { exact: true }).fill('隔离草稿，不应自动发送');
    await panel.getByRole('button', { name: '带到对话', exact: true }).click();
    await panel.getByText('已带到当前会话草稿，检查后由你发送。', { exact: true }).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await panel.count(), 0);
    assert.equal(await widget.evaluate(el => el === document.activeElement), true);
    const tide = page.getByRole('button', { name: '查看情绪潮汐与真人形象', exact: true });
    await tide.click();
    const mood = page.getByRole('dialog', { name: '情绪潮汐与真人形象' });
    await mood.waitFor();
    await mood.locator('img').evaluate(img => img.decode());
    assert.match(await mood.innerText(), /最近对话/);
    assert.ok(await mood.locator('time').getAttribute('datetime'));
    assert.equal(await mood.locator('.companion-portrait').getAttribute('data-action'), 'resting');
    assert.equal(await mood.locator('.tide-track i').count(), 4);
    assert.equal(await mood.locator('.tide-track i').first().evaluate(el => el.style.width), '30%');
    assert.match(await mood.innerText(), /0.60/);
    assert.equal(await mood.locator('.companion-portrait').getAttribute('data-action'), await widget.locator('.companion-portrait').getAttribute('data-action'));
    assert.equal(decisions.length, 1, 'opening tide must not duplicate the behavior model call');
    const moodRect = await mood.boundingBox();
    assert.ok(moodRect.x >= 0 && moodRect.y >= 0 && moodRect.x + moodRect.width <= viewport.width + 1 && moodRect.y + moodRect.height <= viewport.height + 1);
    assert.equal(await mood.evaluate(el => el.scrollWidth <= el.clientWidth), true, 'tide has no horizontal overflow');
    if (viewport.width === 1440) await mood.screenshot({ path: path.join(output, 'tide.png') });
    await page.screenshot({ path: path.join(output, `mood-${viewport.width}.png`) });
    await page.keyboard.press('Escape');
    assert.equal(await mood.isVisible(), false);
    assert.equal(await tide.evaluate(el => el === document.activeElement), true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await widget.locator('.companion-portrait img').evaluate(el => getComputedStyle(el).animationName), 'none');
    assert.equal(await widget.locator('.tide-water path').first().evaluate(el => getComputedStyle(el).animationName), 'none');
    const box = await widget.boundingBox();
    await page.mouse.move(box.x + 40, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(box.x - 60, box.y - 50, { steps: 8 });
    await page.mouse.up();
    assert.equal(await panel.count(), 0, 'drag must not open settings');
    assert.ok(await page.evaluate(() => !!localStorage.getItem('xiaoyu_pos')), 'drag position persists');
    await widget.click();
    await panel.getByRole('button', { name: '隐藏', exact: true }).click();
    await page.reload();
    await tide.waitFor();
    assert.equal(await page.locator('.xiaoyu-companion,.companion-restore').count(),0);
    await page.evaluate(()=>location.hash='/soul?s=pet');
    await library.getByRole('button',{name:'添加形象组'}).click();
    await library.getByPlaceholder('给这组形象取个名字').fill('松风');
    await library.getByLabel('主图',{exact:true}).setInputFiles(path.join(dist,'assets/portraits/yuanshu-tide-listening.webp'));
    await library.getByRole('button',{name:'保存并使用'}).click();
    await library.getByRole('button',{name:'松风',exact:true}).waitFor();
    assert.equal(await widget.count(),0);
    const phone = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await phone.route('**/*', route => new URL(route.request().url()).origin === new URL(page.url()).origin ? route.continue() : route.abort());
    await phone.route('**/api/**',handleApi);
    await phone.routeWebSocket('**/*',ws=>ws.close());
    const other = await phone.newPage();
    await other.addInitScript(()=>{
      localStorage.setItem('yuanshu_access_token','isolated-portrait-test');
      window.YuanshuPhone = {setPetVisible:on=>window.petVisible=on,setPortrait:data=>window.petFace=data};
    });
    await other.goto(page.url());
    await other.locator('.xiaoyu-widget[data-skin^="custom-"] img[src^="data:image"]').waitFor({timeout:6000});
    await other.waitForFunction(()=>window.petFace?.startsWith('data:image/png;'),null,{timeout:6000});
    await other.getByLabel('本机显示公仔').uncheck();
    await other.reload();
    await other.waitForFunction(()=>window.petFace?.startsWith('data:image/png;'),null,{timeout:6000});
    assert.equal(await other.locator('.xiaoyu-companion').count(),0);
    assert.equal(await other.evaluate(()=>window.petVisible),undefined);
    assert.equal(await other.evaluate(()=>localStorage.getItem('xiaoyu_pos')),null);
    assert.equal(await widget.count(),0);
    await phone.close();
    await library.getByRole('button',{name:'删除松风'}).click();
    await library.getByRole('button',{name:'确认删除'}).click();
    await library.getByRole('button',{name:'松风',exact:true}).waitFor({state:'detached'});
    await library.getByRole('button',{name:'海盐插画',exact:true}).click();
    await library.locator('.pet-pick[aria-pressed=true]').filter({hasText:'海盐插画'}).waitFor();
    await library.getByLabel('本机显示公仔').check();
    await page.evaluate(()=>location.hash='/chat');
    await widget.waitFor({ state: 'visible' });
    assert.equal(await widget.getAttribute('data-skin'), 'portrait-salt');
    assert.deepEqual(await widget.boundingBox(), await page.evaluate(() => ({
      ...JSON.parse(localStorage.getItem('xiaoyu_pos')), width: document.querySelector('.xiaoyu-widget').offsetWidth,
      height: document.querySelector('.xiaoyu-widget').offsetHeight,
    })));
    noData = true;
    await page.reload();
    await tide.click();
    await mood.getByText('暂无观测', { exact: true }).waitFor();
    assert.equal(await mood.locator('.tide-track i').count(), 0);
    assert.equal(await mood.getByText('暂无', { exact: true }).count(), 4);
    await page.keyboard.press('Escape');
    await page.route('**/assets/portraits/**', route => route.abort());
    await page.reload();
    await widget.locator('.xiaoyu-image-fallback').waitFor({ state: 'visible' });
    await widget.click();
    await panel.locator('.xiaoyu-image-fallback').waitFor({ state: 'visible' });
    assert.deepEqual(errors, []);
    results.push({ viewport, status: 'passed', errors });
    await context.close();
    fs.rmSync(temp,{recursive:true,force:true});
  }
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
