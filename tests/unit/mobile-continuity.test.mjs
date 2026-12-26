import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { latestApk } from '../../engine/app-release.mjs'
const read = p => fs.readFileSync(path.resolve(import.meta.dirname, '../..', p), 'utf8')
const android = 'app/src-tauri/gen/android/app/src/main/'
test('Android 发布壳保留两代原生接口及控制授权', () => {
  const main = read(android+'java/com/yuanshu/app/MainActivity.kt')
  const manifest = read(android+'AndroidManifest.xml')
  for (const name of ['Phone','Update','Push','Downloads','Bridge','Display','Flash'])
    assert.ok(main.includes('"Yuanshu'+name+'"'), name)
  for (const name of ['YuanshuAccess','YuanshuNotifs','ConfirmActivity','REQUEST_INSTALL_PACKAGES','AssistActivity','YuanshuWidgetProvider'])
    assert.ok(manifest.includes(name), name)
  assert.ok(main.includes('startOptionalService'))
  assert.ok(main.includes('yuanshu-phone-state'))
})
test('授权只在手机确认后生效，换账号和退出时收回', () => {
  const folder = android+'java/com/yuanshu/app/'
  const main = read(folder+'MainActivity.kt')
  assert.match(main, /addJavascriptInterface\(PhoneConsent\(/)
  const consent = read(folder+'PhoneConsent.kt')
  for (const key of ['setPositiveButton','hasWindowFocus','activeOrigin(page.url)','session() == original','setCap','setMoneyOnly','setBubble'])
    assert.ok(consent.includes(key), key)
  const push = read(folder+'YuanshuPush.kt')
  assert.match(push, /PhoneControl.setSwitch\(ctx, it, false\)/)
  assert.match(push, /fun clear\(\)[^]*?revoke\(\)/)
})
test('更多菜单常驻检查，区分最新、无包和失败', () => {
  const menu = read('frontend/src/components/shell/MobileMoreMenu.tsx')
  const notice = read('frontend/src/components/shell/AppUpdateNotice.tsx')
  assert.ok(menu.includes('检查更新'))
  for(const message of ['已是最新','暂无安装包','检查失败']) assert.ok(notice.includes(message), message)
})
test('新版在 E 盘，旧目录保留兼容，不读临时文件或子目录', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-apks-'))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  const dirs = ['e','d'].map(k=>path.join(root,k))
  fs.mkdirSync(dirs[1])
  const put=(i,v,data='x')=>fs.writeFileSync(path.join(dirs[i],'元枢-v'+v+'-arm64.apk'),data)
  put(1,'3.10.1')
  assert.equal(latestApk(dirs)?.version,'3.10.1')
  fs.mkdirSync(dirs[0])
  put(0,'3.14.0')
  put(0,'4.0.0','')
  fs.mkdirSync(path.join(dirs[0],'元枢-v8.0.0-arm64.apk'))
  assert.equal(latestApk(dirs)?.version,'3.14.0')
  put(1,'3.15.0')
  assert.equal(latestApk(dirs)?.version,'3.15.0')
  assert.ok(read('server.mjs').includes('YUANSHU_APK_DIR'))
})
test('打包与发布均必须检查最终 APK',()=>{
  assert.ok(read('app/run-android-build.ps1').includes('verify-android-apk'))
  assert.ok(read('scripts/publish-release.mjs').includes('verify-android-apk'))
})
