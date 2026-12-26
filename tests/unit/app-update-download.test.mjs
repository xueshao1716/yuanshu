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
  const routes = createAppReleaseRoutes(dirs, ()=>'3.15.0')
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
  assert.equal(result.android.file,undefined)
  const download = await get('apk?version=3.15.0')
  assert.equal(download.status,200)
  assert.equal(await download.text(),'new')
  put(0,'3.16.0','other')
  assert.equal((await get('apk?version=3.15.0')).status,409)
})
