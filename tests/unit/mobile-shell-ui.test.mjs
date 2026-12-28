import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = path => readFileSync(new URL('../../'+path,import.meta.url),'utf8')
const layout = read('frontend/src/AppLayout.tsx')
const center = read('frontend/src/components/DynamicCenter.tsx')
const android = 'app/src-tauri/gen/android/app/src/main/java/com/yuanshu/app/'
test('手机自动进入不固定等待；仍能超时返回改地址',()=>{
  const connect = read('app/startup/connect.mjs')
  assert.match(connect, /if \(!desktop\) window\.addEventListener\('load',[\s\S]*?setTimeout\(enter, 0\)/)
  assert.ok(connect.includes("paused('连接超时')"))
  assert.ok(connect.includes('window.location.assign'))
  assert.ok(layout.includes('MobileLaunch'))
})
test('系统栏和挖孔独立于键盘，远程工作台可重取初始值',()=>{
  const activity=read(android+'MainActivity.kt')
  for(const key of ['displayCutout','statusBars','navigationBars','ime'])
    assert.ok(activity.includes('WindowInsetsCompat.Type.'+key+'()'),key)
  assert.ok(read(android+'YuanshuBridge.kt').includes('fun requestInsets()'))
  assert.ok(read('frontend/src/lib/viewport.ts').includes('requestInsets'))
  const css=read('frontend/src/styles.css')
  assert.ok(css.includes('var(--pi-native-top, 24px)'))
  assert.ok(!css.includes('html[data-app-shell="1"] .mobile-safe-top {'))
  assert.ok(css.includes('mobile-home-root'))
})
test('四项底栏：更多显示未读，菜单收起不卸载通知接收器',()=>{
  const nav=layout.split('<nav ref={navRef}')[1].split('</nav>')[0]
  assert.ok(!nav.includes('{dynamics}'))
  assert.ok(nav.includes('dynamicUnread'))
  assert.ok(layout.includes('<DynamicCenter'))
  const menu=read('frontend/src/components/shell/MobileMoreMenu.tsx')
  for (const key of ['onOpenDynamics','dynamicUnread','APK_SHOW_EVENT']) assert.ok(menu.includes(key),key)
  for (const key of ['pendingDynamic()', '<ImageStrip/>','yuanshu-dynamic-pending','ackDynamic(']) assert.ok(center.includes(key),key)
})
test('手机动态在安全区下返回，保留详情、筛选和出图入口',()=>{
  assert.ok(center.includes('返回上一页'))
  for(const key of ['全部来源','未读','待处理','让小语分析','<ImageBatch','管理任务','回到原对话']) assert.ok(center.includes(key),key)
  const css=read('frontend/src/components/dynamic-center.css')
  assert.ok(css.includes('var(--pi-safe-top'))
  assert.ok(css.includes('dynamic-back'))
})
