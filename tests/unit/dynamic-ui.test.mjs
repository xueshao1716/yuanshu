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
test('网页、桌面和安卓显示同一条动态正文，点击仍定位到本次事件',async t=>{
  const {notifyTaskDone}=await import('../../frontend/src/lib/notify.ts')
  const target={workspace:'a'.repeat(24),id:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'}
  const body='核查完毕。\n下一步：明早确认。'
  let notice,clicked,desktop,mobile
  t.after(()=>{ delete globalThis.window; delete globalThis.Notification })
  globalThis.window={focus(){},dispatchEvent:e=>{clicked=e.detail}}
  globalThis.Notification=class {
    static permission='granted'
    constructor(title,options){notice=this;this.options=options}
    close(){}
  }
  await notifyTaskDone('晚报',body,undefined,target)
  assert.deepEqual(notice.options,{body,tag:target.id})
  notice.onclick()
  assert.deepEqual(clicked,target)
  await notifyTaskDone('晚报','',undefined,target)
  assert.match(notice.options.body,/查看本次详情/)
  window.__TAURI__={core:{invoke:async(cmd,args)=>{
    if(cmd==='notify_dynamic') desktop=args
    return true
  }}}
  await notifyTaskDone('晚报',body,undefined,target)
  assert.deepEqual(desktop,{...target,title:'晚报',body})
  window.YuanshuBridge={notifyDynamic:(...args)=>{mobile=args}}
  await notifyTaskDone('晚报',body,undefined,target)
  assert.deepEqual(mobile,['晚报',body,target.workspace,target.id])
})
test('汇报弹窗展示多行正文并提示查看详情，列表仍用短预览',()=>{
  const f='frontend/src/components/DynamicCenter.tsx'
  const css='frontend/src/components/dynamic-center.css'
  has(f,"['task','morning','night','run','watchdog'].includes(notice.kind)")
  has(f,'data-report={isReport}')
  has(f,'查看汇报详情')
  has(f,'direct({workspace:notice.workspace!,id:notice.id})')
  has(f,'detail.original?.result || detail.body')
  has(css,'.dynamic-toast[data-report=true] span { -webkit-line-clamp:5; white-space:pre-line')
  has(css,'.dynamic-list span { -webkit-line-clamp:5')
  has('frontend/src/components/DynamicRows.tsx',"run:'对话任务'")
  has(f,'<DynamicImages')
  has('frontend/src/components/DynamicImages.tsx',"getMediaTicket('file:')")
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
