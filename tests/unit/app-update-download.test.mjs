import { createServer } from 'node:http'
import { createAppReleaseRoutes } from '../../engine/app-release.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

test('更新：版本和下载内容一致，不泄露路径，查完换包则拒绝', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-update-'))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  const dirs = ['e','d'].map(k=>path.join(root,k))
  for (const dir of dirs) fs.mkdirSync(dir)
  const put = (i,v,data)=>fs.writeFileSync(path.join(dirs[i],'元枢-v'+v+'-arm64.apk'),data)
  const routes = createAppReleaseRoutes(dirs, ()=>'3.15.0', '3.18.7')
  const server = createServer((req,res)=>{
    const url = new URL(req.url,'http://localhost')
    routes.find(r=>r[1] === url.pathname)[2](res,req,url)
  })
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const get = p=>fetch('http://127.0.0.1:'+server.address().port+'/api/app/'+p)
  assert.equal((await get('apk')).status,404)
  put(1,'3.10.1','legacy')
  put(0,'3.15.0','new')
  const result = await (await get('latest')).json()
  assert.equal(result.android.version,'3.15.0')
  assert.equal(result.notify,'3.15.0')
  assert.equal(result.workbenchVersion,'3.18.7')
  assert.equal(result.android.file,undefined)
  const download = await get('apk?version=3.15.0')
  assert.equal(download.status,200)
  assert.equal(await download.text(),'new')
  put(0,'3.16.0','other')
  assert.equal((await get('apk?version=3.15.0')).status,409)
})

test('读不到更新源不能误报空目录，或用后备旧包冒充最新', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-updates-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const broken = path.join(dir, 'not-a-directory')
  fs.writeFileSync(broken, 'bad')
  const call = async (dirs, route = 0) => {
    let status, body
    const res = { writeHead(code) { status = code }, end(data) { body = JSON.parse(data) } }
    await createAppReleaseRoutes(dirs, () => '3.18.7', '3.18.8')[route][2](res)
    assert.ok(!JSON.stringify(body).includes('not-a-directory'))
    return { status, body }
  }
  const empty = await call(dir)
  assert.equal(empty.status, 200)
  assert.equal(empty.body.android, null)
  assert.equal((await call(broken)).status, 503)
  assert.equal((await call(broken, 1)).status, 503)
  fs.writeFileSync(path.join(dir, '元枢-v3.15.0-arm64.apk'), 'legacy')
  assert.equal((await call([broken, dir])).status, 503)
  assert.equal((await call([path.join(dir,'missing'), dir])).body.android.version, '3.15.0')
})
