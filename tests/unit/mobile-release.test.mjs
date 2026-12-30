import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8')
const java = name => read('android/app/src/main/java/com/pixinyu/app/' + name + '.java')
const access = java('YuanshuAccess'), bubble = java('YuanshuBubble')

test('悬浮球同步形象，显示开关与公仔独立', () => {
  assert.ok(java('YuanshuPhone').includes('setPortrait(String'))
  assert.ok(!java('YuanshuPhone').includes('setPetVisible('))
  assert.ok(bubble.includes('setForeground(on ? null'))
  assert.ok(!bubble.includes('PREF_VISIBLE'))
  assert.ok(!read('frontend/src/components/xiaoyu/useGallery.ts').includes('setPetVisible'))
})

test('平时缩小头像，停止按钮及点按区域保留 44dp', () => {
  assert.ok(bubble.includes('ICON_DP = 36'))
  assert.ok(bubble.includes('TARGET_DP = 44'))
  assert.ok(bubble.includes('on ? 1f : (float) ICON_DP / TARGET_DP'))
  assert.ok(bubble.includes('wm.addView(target, lp)'))
})

test('手机控制复用一个窗口，平时关闭问小语也能停止，截图期间保持可点', () => {
  const live = (access + bubble).replace(/\/\*[\s\S]*?\*\//g, '')
  assert.equal(live.split('wm.addView(').length - 1, 1)
  assert.ok(bubble.includes('YuanshuAccess.task.showBubble(active, enabled(svc))'))
  assert.ok(!access.includes('overlayVisible(') && !bubble.includes('View.INVISIBLE'))
  const shot = access.slice(access.indexOf('String screenshot('))
  assert.ok(shot.includes('takeScreenshot(Display.DEFAULT_DISPLAY, ForkJoinPool.commonPool()'))
  assert.ok(shot.lastIndexOf('requireActive(grant)') > shot.indexOf('done.await('))
  assert.ok(shot.lastIndexOf('requireActive(grant)') < shot.indexOf('return out.get();'))
  assert.ok(access.includes('bubble.setControlling(true)'))
})

test('屏幕指令入队前绑定授权，出队时先拒绝旧票再询问用户', () => {
  const push = java('PushService')
  const dispatch = push.slice(push.indexOf('private void dispatch('), push.indexOf('private static void postResult('))
  const capture = dispatch.indexOf('access.currentGrant()')
  const enqueue = dispatch.indexOf('workers.submit(() -> {')
  assert.ok(capture >= 0 && capture < enqueue, '必须在工作线程排队前保存授权')
  assert.ok(dispatch.slice(enqueue).includes('commands.run(id, cmd, args == null ? new JSONObject() : args, queuedGrant)'))
  const commands = java('PhoneCommands')
  const screen = commands.slice(commands.indexOf('private Object screen('))
  const stale = screen.indexOf('queuedGrant != s.currentGrant()')
  assert.ok(stale >= 0 && stale < screen.indexOf('Confirmations.ask('))
  assert.ok(screen.includes('PhoneGrant.Ticket grant = queuedGrant;'))
})

test('读屏与截图使用实际获准的票，缓存补发与网络重试都在写入前检查', () => {
  const commands = java('PhoneCommands'), push = java('PushService')
  for (const action of ['screen_read', 'screenshot']) {
    const block = commands.split('case "' + action + '":').at(-1).split('case ')[0]
    assert.ok(block.includes('new ScreenData(grant,'), action)
  }
  assert.ok(push.includes('Map<String, PhoneGrant.Reply> finished'))
  assert.ok(push.includes('postResult(via, base, token, prev)'))
  assert.ok(push.includes('new PhoneGrant.Reply(screen.grant,'))
  assert.ok(push.includes('os.write(reply.bytes())'))
})

test('手势在主线程下发前复核原授权，超时清除未执行的动作', () => {
  const gesture = access.slice(access.indexOf('private void gesture('), access.indexOf('void type('))
  const queued = gesture.indexOf('Runnable send =')
  const check = gesture.indexOf('!isActive(grant)')
  assert.ok(queued >= 0 && queued < check && check < gesture.indexOf('dispatchGesture('))
  assert.ok(gesture.includes('main.removeCallbacks(send)'))
  assert.ok(access.includes('control.revoke()'))
  assert.ok(java('PhoneCommands').includes('s.requireActive(grant)'))
})

test('重连时查询回执和占用指令在同一把锁内，未知的旧受控动作不得重做', () => {
  const push = java('PushService')
  assert.ok(read('engine/phone/hub.mjs').includes('retry: true'))
  assert.match(push, /synchronized \(finished\) \{[^}]*finished\.get\(cid\)[^}]*running\.add\(cid\)/)
  assert.match(push, /synchronized \(finished\) \{[^}]*finished\.put\(id, reply\)[^}]*running\.remove\(id\)/)
  assert.ok(push.includes('!cap.isEmpty() && !"stop".equals(cmd) && j.optBoolean("retry")'))
  const reject = push.indexOf('if (unknownRetry) throw')
  assert.ok(reject > 0 && reject < push.indexOf('commands.run('))
  assert.ok(access.includes('walk(grant, n.getChild(i)'))
})

test('停止指令先去重再立即撤销，排队的回执不得二次撤销', () => {
  const push = java('PushService')
  const dispatch = push.slice(push.indexOf('private void dispatch('), push.indexOf('private static void postResult('))
  const dedupe = dispatch.indexOf('!running.add(cid)')
  const stop = dispatch.indexOf('if ("stop".equals(cmd) && access != null) access.revoke();')
  assert.ok(dedupe >= 0 && dedupe < stop && stop < dispatch.indexOf('workers.submit(() -> {'))
  assert.ok(!java('PhoneCommands').includes('.revoke()'))
})

test('屏幕与独立能力各绑定对应的授权票，唤醒后移除对应通知及已打开的确认框', () => {
  const commands = java('PhoneCommands')
  const screen = commands.slice(commands.indexOf('private Object screen('))
  assert.equal(screen.split('Confirmations.ask(ctx, grant,').length - 1, 2)
  assert.equal(commands.split('Confirmations.ask(ctx, queuedGrant, id,').length - 1, 3)
  assert.ok(access.slice(access.indexOf('private void disconnect()')).split('}')[0].includes('revoke();'))
  const ask = java('Confirmations')
  const watch = ask.indexOf('ticket.watch(r.latch)')
  assert.ok(watch >= 0 && watch < ask.indexOf('show(ctx,'))
  assert.ok(ask.includes('ticket.unwatch(r.latch)'))
  assert.ok(ask.includes('.cancel(key,') && ask.includes('.notify(key,'))
  assert.ok(ask.includes('activity.runOnUiThread(activity::finish)'))
  assert.ok(java('ConfirmActivity').includes('dialog.dismiss()'))
})

test('授权超时只撤销本次尝试，不能撤销后来获准的会话', () => {
  const grant = access.slice(access.indexOf('PhoneGrant.Ticket grant('), access.indexOf('void revoke()'))
  assert.ok(grant.includes('attempt.cancel()'))
  assert.ok(!grant.includes('revoke();'))
})

test('主界面进后台保留普通球，真正退出撤回控制并阻止延迟授权', () => {
  const main = java('MainActivity')
  assert.ok(main.includes('YuanshuAccess.task.start()'))
  assert.ok(main.includes('YuanshuAccess.task.background()'))
  assert.ok(java('AssistActivity').includes('task.assistant(true)'))
  assert.ok(java('AssistActivity').includes('task.assistant(false)'))
  assert.ok(main.includes('if (isFinishing()) YuanshuAccess.exitTask()'))
  assert.ok(java('PushService').includes('onTaskRemoved(Intent rootIntent)'))
  assert.ok(java('PushService').includes('YuanshuAccess.exitTask()'))
  assert.ok(access.includes('task.canGrant('))
  assert.ok(access.includes('onUnbind('))
  assert.ok(bubble.includes('removeViewImmediate(view)'))
})

test('WebView 初始化失败、渲染进程退出、恢复空白均有原生恢复入口', () => {
  const main = java('MainActivity')
  assert.ok(main.includes('if (bridge == null || bridge.getWebView() == null)'))
  assert.ok(main.includes('onRenderProcessGone('))
  assert.ok(main.includes('recovery.resume('))
  assert.ok(main.includes('recovery.pause()'))
  const recovery = java('WebViewRecovery')
  assert.ok(recovery.includes("getElementById('root')"))
  assert.ok(recovery.includes('activity.recreate()'))
  assert.ok(!recovery.includes('clearCache('))
})

test('退出或点停止时，主线程不得等待无障碍控件遍历完成', () => {
  const revoke = access.slice(access.indexOf('void revoke()'), access.indexOf('String currentPackage()'))
  assert.ok(!revoke.includes('synchronized (lastNodes)'))
  assert.ok(revoke.includes('lastNodes.set('))
  assert.ok(access.includes('lastNodes.compareAndSet('))
})

test('停止入口不可用时拒绝操作，服务销毁后不再挂窗', () => {
  assert.ok(access.includes('if (!bubble.shown()) throw'))
  assert.ok(access.indexOf('if (!bubble.shown()) throw') < access.indexOf('attempt.allow()'))
  assert.ok(access.includes('instance != this'))
  assert.ok(bubble.includes('if (active || view == null) return;'))
  assert.ok(!access.includes('void showOverlay('))
  assert.ok(bubble.includes('target.setOnClickListener('))
})

test('操作中直接停止，不排队等双击；切换模式撤销延迟手势与动画', () => {
  assert.ok(bubble.includes('if (svc.controlling()) svc.revoke()'))
  assert.ok(bubble.includes('ValueAnimator.ofArgb'))
  assert.ok(bubble.includes('ValueAnimator.areAnimatorsEnabled()'))
  assert.ok(bubble.includes('pulse.cancel()'))
  assert.ok(bubble.includes('gestures.removeCallbacksAndMessages(null)'))
  assert.ok(bubble.includes('点按停止'))
  assert.ok(!java('PhoneCommands').includes('紫色「停」'))
})

test('安卓底部系统栏单独回传，菜单与更多面板共用安全距离', () => {
  assert.ok(java('MainActivity').includes('WindowInsetsCompat.Type.navigationBars()'))
  assert.ok(java('MainActivity').includes('--pi-native-bottom'))
  assert.ok(java('MainActivity').includes('onPageLoaded(WebView'))
  const css = read('frontend/src/styles.css')
  assert.ok(css.includes('var(--pi-native-bottom, 0px)'))
  for (const name of ['mobile-tab-bar', 'mobile-more-sheet']) {
    assert.ok(css.split('.' + name + ' {').some(block => block.split('}')[0].includes('var(--pi-safe-bottom)')))
  }
})

test('下载记录高亮资产，选中图标有独立的形状提示', () => {
  const layout = read('frontend/src/AppLayout.tsx')
  assert.ok(layout.split('\n').some(line => line.includes("key: 'more'") && line.includes("!['home','chat','board'].includes(railOwner(route))")))
  const sheet = read('frontend/src/components/shell/MobileMoreMenu.tsx')
  assert.ok(sheet.includes("route: 'assets'"))
  assert.ok(sheet.includes("aria-current={railOwner(route) === item.route ? 'page' : undefined}"))
  assert.ok(read('frontend/src/nav.ts').includes("downloads: 'assets'"))
  assert.ok(read('frontend/src/styles.css').includes('.mobile-tab-button[aria-current="page"] .mobile-tab-icon'))
})
