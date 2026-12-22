// Browser acceptance against isolated, disposable fixtures. No live sessions or model calls.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
const { chromium } = await import(process.env.YUANSHU_PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../../', import.meta.url));
const dist = path.resolve(root, process.env.YUANSHU_BOARD_DIST || 'frontend/dist');
const output = path.join(root, 'tmp/board-home');
fs.mkdirSync(output, { recursive: true });
const sessions = [
  { id: 'newer', name: '刚创建的会话', createdAt: '2026-09-22', updatedAt: '2026-09-22', preview: '较早的活动', messageCount: 1 },
  { id: 'resumed', name: '城市影像 · 秋日拍摄计划', createdAt: '2026-08-01', updatedAt: '2026-09-23', preview: '整理取景地点与分镜，下一步确认傍晚的拍摄路线。', messageCount: 20 },
];
const overview = { active: [{ id: 'running', sessionId: 'resumed', status: 'running', phase: 'executing', messagePreview: '整理拍摄计划与交付清单', toolCount: 2, memoryCount: 0, error: null }],
  recent: [{ id: 'old', sessionId: 'newer', status: 'completed', phase: 'completed', messagePreview: '历史飞天舞', toolCount: 0, memoryCount: 0, error: null }],
  health: { status: 'busy', activeCount: 1, failedCount: 0 } };
const longName = '平凉崆峒山宣传片'.repeat(10) + '.webm';
const video = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=96x54:rate=10',
  '-t', '1', '-c:v', 'libvpx', '-f', 'webm', 'pipe:1'], { windowsHide: true });
const deliveries = { deliveries: [
  { name: longName, type: 'file', wsPath: '交付/' + longName, mtime: '2026-09-24T11:00:00' },
  { name: '封面.png', type: 'file', wsPath: '交付/封面.png', mtime: '2026-09-24T10:30:00' },
  { name: '秋日拍摄计划.md', type: 'file', wsPath: '交付/秋日拍摄计划.md', mtime: '2026-09-23T10:30:00' },
  { name: '分镜参考', type: 'dir', wsPath: '交付/分镜参考', mtime: '2026-09-22T09:00:00' },
] };
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(dist, pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1)));
  if (!file.startsWith(dist + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' })[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({ headless: true, ...(process.env.YUANSHU_CHROME_PATH ? { executablePath: process.env.YUANSHU_CHROME_PATH } : {}) });
  const matrix = [360, 390, 768, 1440].flatMap(w => ['many', 'decision', 'empty', 'cached-error'].map(m => [m, w]));
  for (const [mode, width] of [...matrix, ['error', 390], ['loading', 390], ['narrow', 320], ['phone', 390], ['desktop', 1440]]) {
    const context = await browser.newContext({ viewport: { width, height: width === 360 ? 740 : width === 390 ? 844 : 900 } });
    const page = await context.newPage(), errors = [], requests = [];
    page.setDefaultTimeout(6000);
    const ins = { id: 'i', status: 'pending', problem: '选择一个片头', at: new Date().toISOString(), options: [], confidence: 'medium' };
    const goal = { id: 'g', title: '测试项目', status: 'active', createdAt: ins.at, insights: [ins], pending: [ins], log: [] };
    let failRefresh = false, videoMissing = false;
    if (mode === 'cached-error') await page.clock.install();
    page.on('pageerror', e => errors.push(e.message));
    await page.routeWebSocket('**/*', ws => ws.close());
    await page.route('**/*', async route => {
      const req = route.request(), url = new URL(req.url()), p = url.pathname;
      if (url.origin !== base) return route.abort();
      if (!p.startsWith('/api/')) return route.continue();
      requests.push(p);
      if (p === '/api/goal-loop/g/insights/i' && req.method() === 'POST') {
        ins.status = 'skipped';
        goal.pending = [];
        return route.fulfill({ json: { ok: true, goal, prompt: '' } });
      }
      if (p === '/api/ws/file') {
        if (!videoMissing && url.searchParams.get('path') === '交付/' + longName) {
          return route.fulfill({ contentType: 'video/webm', headers: { 'Cache-Control': 'no-store' }, body: video });
        }
        if (url.searchParams.get('path') !== '交付/封面.png') return route.fulfill({ status: 404 });
        return route.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64') });
      }
      if (req.method() !== 'GET') return route.fulfill({ status: 405, json: { error: 'read-only fixture' } });
      const json = data => route.fulfill({ json: data });
      if (p === '/api/followups') return json({ open: [], closed: [], muted: [], supplies: [] });
      if (p === '/api/goal-loop/history') return json({ goals: mode === 'decision' ? [goal] : [], maxActive: 5 });
      const boardData = p === '/api/board/bootstrap' || p === '/api/run/overview' || p === '/api/ws/deliveries' || p === '/api/time/tasks' || p.includes('subagent');
      if (mode === 'loading' && boardData) return new Promise(resolve => page.once('close', resolve));
      if ((mode === 'error' || failRefresh) && boardData) return route.fulfill({ status: 503, json: { error: 'isolated unavailable' } });
      const empty = mode === 'empty';
      const current = empty ? { active: [], recent: [], health: { status: 'idle', activeCount: 0, failedCount: 0 } } : mode === 'many'
        ? { ...overview, active: Array.from({ length: 8 }, (_, i) => ({ ...overview.active[0], id: 'r' + i, sessionId: 's' + i, messagePreview: i ? '任务 ' + i : overview.active[0].messagePreview })) }
        : overview;
      if (p === '/api/sessions') return json({ sessions: empty ? [] : sessions });
      if (p === '/api/board/bootstrap') return json({ sessions: empty ? [] : sessions, overview: current,
        providers: { providers: [] }, deliveries: empty ? { deliveries: [] } : deliveries, daily: { days: [] }, subagent: { runs: [] } });
      if (p === '/api/run/overview') return json(current);
      if (p === '/api/ws/deliveries') return json(empty ? { deliveries: [] } : deliveries);
      if (p === '/api/time/tasks') return json({ tasks: [] });
      if (p.endsWith('/messages')) return json({ messages: [], truncated: false });
      if (p.endsWith('/stream')) return route.fulfill({ contentType: 'text/event-stream', body: 'event: subscribed\ndata: {}\n\n' });
      return json({});
    });
    await page.addInitScript(() => {
      localStorage.setItem('yuanshu_access_token', 'board-isolated-test');
      localStorage.setItem('pi_last_session', 'newer');
    });
    await page.goto(base + '/#/board', { waitUntil: 'domcontentloaded' });
    await page.locator('.board-home').waitFor();
    const focus = page.locator('.board-focus-grid');
    assert.equal(await focus.locator('.board-focus').evaluateAll(items => items.every(el => getComputedStyle(el).boxShadow === 'none' && getComputedStyle(el).borderLeftWidth === '0px')), true, 'flat status sections');
    if (mode === 'error') {
      await focus.getByText('部分运行状态无法更新', { exact: false }).waitFor();
      assert.ok(!(await focus.innerText()).includes('当前没有正在执行'));
      assert.ok(!(await page.locator('body').innerText()).includes('状态正常'));
    } else if (mode === 'loading') {
      await focus.getByText('正在读取运行状态…').waitFor();
      assert.ok(!(await focus.innerText()).includes('当前没有正在执行'));
    } else if (mode === 'empty') {
      await page.getByRole('button', { name: '开始对话' }).waitFor();
      await page.locator('.board-shortcuts').getByText('去创作').waitFor();
      assert.equal(await focus.count(), 0);
      assert.equal(await page.getByRole('button', { name: '继续会话', exact: true }).count(), 0);
    } else {
      await focus.getByText('整理拍摄计划与交付清单', { exact: true }).waitFor();
      assert.ok(!(await focus.innerText()).includes('历史飞天舞'));
      await page.getByRole('heading', { name: '城市影像 · 秋日拍摄计划', exact: true, level: 2 }).waitFor();
      const file = focus.getByRole('link', { name: /秋日拍摄计划.md/ });
      assert.equal(new URL(await file.getAttribute('href'), base).searchParams.get('path'), '交付/秋日拍摄计划.md');
      assert.equal(await focus.getByRole('link', { name: /分镜参考/ }).getAttribute('href'), '#/assets');
    }
    if (!['loading', 'error'].includes(mode)) {
      assert.equal(await page.locator('.board-shortcuts a, .board-shortcuts button').count(), mode === 'empty' ? 1 : 3);
    }
    if (mode === 'many') {
      const delivery = focus.locator('[aria-labelledby="board-delivery-title"] .board-row').first();
      const bottom = await delivery.evaluate(el => el.getBoundingClientRect().bottom);
      console.log({ width, bottom });
      assert.ok(bottom <= page.viewportSize().height - 56, 'first work above bottom navigation');
      const toggle = focus.getByRole('button', { name: /展开全部 8 项/ });
      await toggle.click();
      assert.equal(await focus.locator('[aria-labelledby="board-running-title"] .board-row:visible').count(), 8);
      await focus.getByRole('button', { name: '收起任务' }).click();
      await delivery.click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('video').evaluate(el => { el.muted = true; return el.play(); });
      await page.waitForFunction(() => document.querySelector('dialog video')?.currentTime > 0);
      await dialog.getByRole('button', { name: '关闭预览' }).click();
      await dialog.waitFor({ state: 'detached' });
      videoMissing = true;
      await delivery.click();
      await dialog.getByRole('alert').waitFor();
      assert.equal(await dialog.getByRole('link', { name: '打开原文件' }).count(), 0);
      await dialog.getByRole('link', { name: '去作品页查找' }).waitFor();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'detached' });
      await focus.getByRole('button', { name: /封面.png/ }).click();
      await page.waitForFunction(() => document.querySelector('dialog img')?.naturalWidth === 1);
      await dialog.getByRole('button', { name: '关闭预览' }).click();
      await dialog.waitFor({ state: 'detached' });
    }
    if (mode === 'decision') {
      await page.locator('.board-decision-link').click();
      await page.waitForFunction(() => document.activeElement?.dataset?.insightId === 'i');
      await page.locator('[data-insight-id=i] button').last().click();
      await page.locator('[data-insight-id=i] button').waitFor({ state: 'detached' });
      await page.goBack();
      await focus.waitFor();
      assert.equal(ins.status, 'skipped');
      assert.equal(await page.locator('.board-decision-link').count(), 0);
    }
    if (mode === 'cached-error') {
      failRefresh = true;
      await page.clock.fastForward(125_000);
      await focus.getByText('部分运行状态无法更新，以下为上次读取的状态。', { exact: true }).waitFor();
      await focus.getByText('整理拍摄计划与交付清单', { exact: true }).waitFor();
      await focus.getByText('交付记录无法更新，以下为上次读取的记录。', { exact: true }).waitFor();
    }
    if (width <= 640 && mode !== 'empty') assert.equal(await page.evaluate(() => document.querySelector('.board-shortcuts').getBoundingClientRect().top >= document.querySelector('.board-focus-grid').getBoundingClientRect().bottom), true, `${mode}: primary work before secondary shortcuts`);
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.board-home, .board-home *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).length), 0, `${mode}: no horizontal overflow`);
    // During route transitions Chrome can report 43.999985 for a 44px box.
    const smallTargets = await page.locator('.board-home button, .board-home a').evaluateAll(els => els
      .filter(e => e.getClientRects().length && e.getBoundingClientRect().height + 0.001 < 44)
      .map(e => [e.className, e.getBoundingClientRect().height, e.offsetHeight, getComputedStyle(e).transform]));
    assert.deepEqual(smallTargets, [], `${mode} ${width}: touch targets`);
    await page.screenshot({ path: path.join(output, `${mode}-${width}.png`), fullPage: false });
    if (['desktop', 'phone', 'narrow'].includes(mode)) {
      await page.getByRole('button', { name: '继续会话', exact: true }).click();
      await page.waitForURL('**/#/chat');
      await page.waitForFunction(() => localStorage.getItem('pi_last_session') === 'resumed');
      await page.goto(base + '/#/board');
      await page.getByRole('button', { name: '新建对话', exact: true }).click();
      await page.waitForURL('**/#/chat');
      await page.locator('button[title="请先选择会话"]').waitFor();
      await page.locator('.workstart-command').first().waitFor();
      const actions = page.locator('.chat-workstart .workstart-cta button, .chat-workstart .workstart-command');
      assert.equal(await actions.count(), 7, `${mode}: welcome actions`);
      assert.ok(await actions.evaluateAll(nodes => nodes.every(node => {
        const { left, right, height } = node.getBoundingClientRect();
        return left >= 0 && right <= innerWidth && height + 0.001 >= 44 && node.scrollWidth <= node.clientWidth + 1;
      })), `${mode}: welcome actions fit the screen and are easy to tap`);
      assert.equal(await page.locator('button[title="请先选择会话"]').isEnabled(), false, 'new conversation clears current selection');
    }
    assert.deepEqual(errors, [], `${mode}: no runtime exceptions`);
    console.log(JSON.stringify({ mode, width, result: 'passed', pageErrors: errors.length }));
    await context.close();
  }
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
