import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=f=>readFileSync(new URL('../../'+f,import.meta.url),'utf8')
const has=(f,s)=>assert.ok(source(f).split('\n').some(line=>line.includes(s)),f+' 缺少 '+s)
test('动态在手机和电脑导航常驻，补发不弹，网页通知绑定当次事件',()=>{
  has('frontend/src/AppLayout.tsx','<DynamicCenter')
  has('frontend/src/AppLayout.tsx','n.replay')
  has('frontend/src/lib/notify.ts','notice.onclick')
  has('frontend/src/lib/notify.ts','notifyDynamic')
})
test('工作台校验、只读详情与分析草稿',()=>{
  const f='frontend/src/components/DynamicCenter.tsx'
  has(f,'/api/dynamics/detail?')
  has(f,'/api/dynamics/read')
  has(f,'让小语分析')
  has(f,'workspace')
  assert.doesNotMatch(source(f),/sendMessage|runNow|approve\(|stopRun/)
})
test('桌面仅允许本机主窗口接收动态事件，不传任意地址或脚本',()=>{
  const root='app/src-tauri/'
  const cap=JSON.parse(source(root+'capabilities/dynamic-notification.json'))
  assert.deepEqual(cap.windows,['main'])
  assert.deepEqual(cap.platforms,['windows','linux'])
  assert.ok(cap.remote.urls.every(url=>/^http:\/\/(127\.0\.0\.1|localhost):8787\/\*$/.test(url)))
  for(const name of ['notify_dynamic','peek_dynamic','ack_dynamic']) {
    has(root+'src/lib.rs','dynamic::'+name)
    has(root+'build.rs','"'+name+'"')
    assert.ok(cap.permissions.includes('allow-'+name.replace('_','-')))
    has('frontend/src/lib/notify.ts',name)
  }
  has(root+'src/dynamic.rs','NotificationResponse::Default')
  has(root+'src/dynamic.rs','yuanshu-dynamic-pending')
})
test('Android 两套壳绑定独立不可变点击，冷暖启动保留至页面确认',()=>{
  const k='app/src-tauri/gen/android/app/src/main/java/com/yuanshu/app/'
  const j='android/app/src/main/java/com/pixinyu/app/'
  for(const file of [k+'DynamicTap.kt',j+'PushService.java']) {
    has(file,'FLAG_IMMUTABLE')
    has(file,'VISIBILITY_PRIVATE')
    has(file,'setAction(')
  }
  for(const file of [k+'MainActivity.kt',j+'MainActivity.java']) {
    has(file,'yuanshu-dynamic-pending')
    has(file,'ackDynamic')
    has(file,'EXTRA_OPEN_SESSION')
    has(file,'YuanshuUpdate')
    has(file,'YuanshuPhone')
  }
  has(k+'YuanshuBridge.kt','notifyDynamic')
  has(k+'PushListener.kt','DynamicTap')
})
