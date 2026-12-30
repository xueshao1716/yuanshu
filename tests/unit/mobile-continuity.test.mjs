import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { latestApk } from '../../engine/app-release.mjs'
const read = p => fs.readFileSync(path.resolve(import.meta.dirname, '../..', p), 'utf8')
const android = 'app/src-tauri/gen/android/app/src/main/'
const tauri = android+'java/com/yuanshu/app/'
const shared = 'android/app/src/main/java/com/pixinyu/app/'
const service = read(shared+'PushService.java')

test('等待工作台登录时只断开两条流，不撤下前台通知', () => {
  const ensure = service.split('void ensureRunning() {')[1].split('ensurePhone(base, token)')[0]
  assert.ok(ensure.includes('base.isEmpty() || token.isEmpty()'))
  for (const call of ['stopListening();', 'stopPhone();', 'return;']) assert.ok(ensure.includes(call), call)
  assert.ok(!ensure.includes('stopSelf') && !ensure.includes('stopForeground'), '空配置不能停止保活')
  assert.ok(service.includes('ensureRunning();') && service.includes('return START_STICKY;'))
})

test('Tauri 每次回前台统一尝试保活，不依赖手机控制，且不在创建时重复启动', () => {
  const main = read(tauri+'MainActivity.kt')
  const resume = main.split('override fun onResume() {')[1].split('override fun onRequestPermissionsResult')[0]
  assert.ok(resume.includes('startOptionalService'), '回到前台必须能重试')
  assert.ok(resume.includes('!PushService.isStopped(this)'))
  assert.ok(!resume.includes('PhoneControl.anyOn') && !resume.includes('phone.kick()'))
  assert.equal(main.split('ContextCompat.startForegroundService(').length - 1, 1)
  assert.ok(service.includes('thread.isAlive() && signature.equals('))
  assert.ok(service.includes('phoneThread.isAlive() && phoneSignature.equals('))
})

test('手机权限结果没有触发额外 onResume 时仍同步已开启的能力并刷新页面', () => {
  const main = read(tauri+'MainActivity.kt')
  const callback = main.split('override fun onRequestPermissionsResult(')[1].split('override fun onStop()')[0]
  const result = callback.split('if (requestCode == 2001)')[1].split('}')[0]
  assert.ok(result.includes('if (PhoneControl.anyOn(this)) phone.kick()'), '权限回调必须独立上报实际能力')
  assert.ok(result.includes('refreshPhone()'))
  const kick = read(shared+'YuanshuPhone.java').split('void kick() {')[1]
  assert.ok(kick.split('ContextCompat.startForegroundService(')[0].includes('if (PushService.isStopped(activity)) return;'))
})

test('两壳注销先持久禁止自动拉起，只有有效配置才能恢复；延迟启动和权限回调也要遵守', () => {
  for (const file of [tauri+'YuanshuPush.kt', shared+'YuanshuPush.java']) {
    const bridge = read(file)
    const stop = bridge.indexOf('putBoolean(PushService.STOPPED, true)')
    assert.ok(stop >= 0 && stop < bridge.indexOf('.stopService('), file)
    assert.ok(bridge.includes('remove("baseUrl").remove("token")'))
    const configure = bridge.split('configure(baseUrl:')[1] ?? bridge.split('configure(String baseUrl')[1]
    assert.ok(configure.split('kick()')[0].includes('remove(PushService.STOPPED)'), file)
  }
  assert.ok(read(shared+'YuanshuPhone.java').includes('PushService.isStopped(activity)'))
  const command = service.split('int onStartCommand(')[1].split('ensureRunning();')[0]
  assert.ok(command.includes('isStopped(this)') && command.includes('stopSelf(startId)'))
})

test('Tauri 首次写入登录配置复用等待中的前台服务，换账号或清除时才停掉旧服务', () => {
  const push = read(tauri+'YuanshuPush.kt')
  assert.ok(push.includes('revoke(stopService = prefs.contains("baseUrl") || prefs.contains("token"))'))
  assert.ok(push.includes('revoke(stopService: Boolean = true)'))
  assert.ok(push.includes('if (stopService) ctx.stopService('))
})

test('非屏幕能力按项撤销，排队、重发和长确认不能借用新授权', () => {
  const control = read(shared+'PhoneControl.java')
  const dispatch = service.split('private void dispatch(')[1].split('private static void postResult(')[0]
  const beforeQueue = dispatch.split('workers.submit(() -> {')[0]
  assert.ok(beforeQueue.includes('PhoneControl.capTicket(this, cap)'), '入队前必须绑定原能力')
  assert.ok(dispatch.includes('new PhoneGrant.Reply(queuedGrant, encode(out), stopped)'))
  assert.ok(control.includes('switchedOn(app, cap) && permitted(app, cap)'))
  assert.ok(control.split('void setSwitch(')[1].split('boolean permitted(')[0].includes('grant.revoke()'))
  const legacy = read(shared+'YuanshuPush.java')
  assert.equal(legacy.split('PhoneControl.revokeCapTickets()').length - 1, 2, 'Capacitor 退出和换账号均需换票')
  const commands = read(shared+'PhoneCommands.java')
  for (const action of ['n.reply(ctx, key, text)', 'act.startActivity(new Intent(Intent.ACTION_CALL', 'sm.sendMultipartTextMessage(']) {
    const before = commands.split(action)[0].split('Confirmations.ask(ctx, queuedGrant, id,').at(-1)
    assert.ok(commands.includes(action) && before.includes('queuedGrant.requireCurrent();'), action)
  }
})

test('两壳前台服务保留 Android 14+ specialUse 和低优先级常驻通知', () => {
  for (const path of [android, 'android/app/src/main/']) {
    const manifest = read(path+'AndroidManifest.xml')
    for (const key of ['POST_NOTIFICATIONS', 'FOREGROUND_SERVICE_SPECIAL_USE', 'PROPERTY_SPECIAL_USE_FGS_SUBTYPE',
      'android:name=".PushService"', 'android:foregroundServiceType="dataSync|specialUse"']) assert.ok(manifest.includes(key), key)
  }
  for (const key of ['SDK_INT >= 34', 'FOREGROUND_SERVICE_TYPE_SPECIAL_USE', 'FOREGROUND_SERVICE_TYPE_DATA_SYNC',
    'IMPORTANCE_LOW', '.setOngoing(true)', 'PRIORITY_LOW']) assert.ok(service.includes(key), key)
})

test('两条流断开后释放各自连接再退避重连，生命周期日志不写入连接参数或异常详情', () => {
  for (const method of ['phoneLoop', 'loop']) {
    const loop = service.split('private void '+method+'(')[1].split('Thread.sleep(backoff)')[0]
    assert.ok(loop.includes('finally {') && loop.includes('c.disconnect();'), method)
  }
  const logs = (service + read(tauri+'MainActivity.kt')).split('\n').filter(line => line.includes('Log.'))
  for (const event of ['foreground started', 'foreground denied', 'waiting for configuration', 'service destroyed'])
    assert.ok(logs.some(line => line.includes(event)), event)
  for (const line of logs) assert.doesNotMatch(line, /token|baseUrl|\.message|getMessage|, (it|e)\)/)
})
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
