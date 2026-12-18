// Isolated built frontend: never talks to the production API or user sessions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { createFeedbackStore } from '../../engine/feedback.mjs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dist = path.resolve(root, process.env.YUANSHU_TEST_DIST || 'frontend/dist');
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
let browser
const sandbox=fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-feedback-ui-'))
try {
  browser=await chromium.launch({executablePath:process.env.YUANSHU_CHROME_PATH, headless:true})
  const origin='http://127.0.0.1:'+server.address().port
  for (const width of [1440,390,320]) {
    const box=createFeedbackStore({wsRoot:path.join(sandbox,String(width))})
    box.add({title:'[自动上报] crash: 服务启动失败',source:'public',type:'bug',installId:'test',detail:'x'.repeat(500)})
    box.add({title:'[自动上报] crash: 本地启动',source:'local',type:'bug'})
    box.add({title:'修改快捷键',type:'idea'})
    box.add({title:'无法保存',type:'bug',source:'public'})
    const page=await browser.newPage({viewport:{width,height:850}})
    page.setDefaultTimeout(7000)
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    await page.routeWebSocket('**/*',ws=>ws.close())
    let legacy=false
    await page.route('**/*',route=>{
      const req=route.request(),u=new URL(req.url()),p=u.pathname
      if (u.origin!==origin) return route.abort()
      if (!p.startsWith('/api/')) return route.continue()
      if (p.endsWith('/stream')) return route.fulfill({contentType:'text/event-stream',body:''})
      if (p.startsWith('/api/feedback/') && req.method()==='PATCH') {
        const b=req.postDataJSON()
        const result=box.mark(p.split('/').at(-1),b.status,b)
        return route.fulfill({status:result.error?400:200,json:result})
      }
      const json=p==='/api/feedback'?{items:box.list(),health:legacy?undefined:{devMachine:true}}:
        p==='/api/feedback/triage'?{items:[]}:
        p==='/api/sessions'?{sessions:[{id:'isolated',name:'test'}]}:
        p==='/api/persona'?{definition:{name:'小语'}}:
        p==='/api/frontend-version'?{appVersion:'isolated'}:{}
      return route.fulfill({json})
    })
    await page.addInitScript(()=>localStorage.setItem('yuanshu_access_token','isolated-test'))
    await page.goto(origin+'/#/gateway')
    const card=page.locator('.feedback-inbox')
    await card.getByText('待处理 4').waitFor()
    const category=card.getByLabel('反馈分类')
    for(const [value,title] of [['local','本地启动'],['idea','修改快捷键'],['feedback','无法保存'],['external','服务启动失败']]){
      await category.selectOption(value)
      assert.equal(await card.locator('.fi-group').count(),1)
      assert.ok((await card.locator('.fi-group > summary').innerText()).includes(title))
      assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    }
    await card.getByText('待处理 1').waitFor()
    await card.locator('.fi-group > summary').click()
    await card.getByLabel('修复方案').fill('更正事件时间')
    const close=card.getByRole('button',{name:'验证通过并归档'})
    assert.ok(await close.isDisabled())
    await card.getByText('提交待验证').click()
    await card.getByText('待验证 1').waitFor()
    await card.locator('.fi-group > summary').click()
    await card.getByText('报告原文').click()
    await card.getByLabel('实际验证结果').fill('新事件回放正确')
    assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    await close.click()
    await card.getByText('历史 1').click()
    await card.locator('.fi-group > summary').click()
    await card.getByText(/验证结果.*新事件回放正确/).waitFor()
    assert.equal(box.list().find(x=>x.category==='external').status,'done')
    legacy=true
    box.add({title:'旧接口的待处理记录',type:'bug'})
    await page.reload()
    await card.getByText(/服务端待更新/).waitFor()
    await card.locator('.fi-group > summary').first().click()
    assert.equal(await card.locator('textarea').count(),0)
    assert.equal(await card.getByText(/复发 0|已识别设备 0/).count(),0)
    assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    assert.deepEqual(errors,[])
    console.log('PASS',width)
    await page.close()
  }
} finally {
  await browser?.close()
  server.close()
  fs.rmSync(sandbox,{recursive:true,force:true})
}
