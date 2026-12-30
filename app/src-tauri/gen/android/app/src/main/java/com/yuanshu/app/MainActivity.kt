package com.yuanshu.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  companion object {
    const val EXTRA_OPEN_SESSION = "com.yuanshu.app.OPEN_SESSION"
    @JvmStatic fun isMainTask(intent: Intent?) = intent?.component?.className == MainActivity::class.java.name
  }
  private var page: WebView? = null
  private var latestInsets: String? = null

  fun replayInsets(webView: WebView) {
    val script = latestInsets
    if (script != null) webView.evaluateJavascript(script, null)
    ViewCompat.requestApplyInsets(webView)
  }
  private val pendingDynamic = java.util.concurrent.atomic.AtomicReference<String?>()
  fun peekDynamic(): String = pendingDynamic.get().orEmpty()
  fun ackDynamic(value: String) {
    val current = pendingDynamic.get()
    if (current == value) pendingDynamic.compareAndSet(current, null)
  }
  private val phone = YuanshuPhone(this)
  private val flash = YuanshuFlash()
  private val downloads = YuanshuDownloads(this)
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)

    // Android 13+ 未授权时通知栏不显示通知，前台服务仍可运行。
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
        ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1001)
      }
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    // 原生桥接：不管 WebView 里加载的是本地连接页还是用户自己填的远程 pi-web 地址，都能拿到这几个原生能力
    webView.addJavascriptInterface(YuanshuBridge(this, webView), "YuanshuBridge")
    downloads.attach(webView)
    webView.addJavascriptInterface(downloads, "YuanshuDownloads")
    page = webView
    webView.addJavascriptInterface(YuanshuPush(webView), "YuanshuPush")
    webView.addJavascriptInterface(PhoneConsent(this, webView, phone), "YuanshuPhone")
    webView.addJavascriptInterface(YuanshuUpdate(this).apply { attach(webView) }, "YuanshuUpdate")
    webView.addJavascriptInterface(YuanshuDisplay().apply { attach(webView) }, "YuanshuDisplay")
    flash.attach(this)
    webView.addJavascriptInterface(flash, "YuanshuFlash")

    // 某些 Android/WebView 组合（尤其是 edge-to-edge 下的厂商 WebView）不会把 IME
    // 反映到布局高度，导致前端的 visualViewport 也看不到键盘。把系统报告的真实
    // IME bottom inset 转成稳定 DOM 事件，前端只在布局没有自行缩短时使用它兜底。
    ViewCompat.setOnApplyWindowInsetsListener(webView) { view: View, insets: WindowInsetsCompat ->
      val imeBottom = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
      val density = view.resources.displayMetrics.density.coerceAtLeast(1f)
      val cssIme = (imeBottom / density).toInt()
      val bars = insets.getInsets(WindowInsetsCompat.Type.statusBars() or
        WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.navigationBars())
      fun css(px: Int) = kotlin.math.ceil(px / density).toInt()
      val script = """
        (function() {
          if (!document.documentElement) return;
          const style = document.documentElement.style;
          style.setProperty('--pi-native-top', '${css(bars.top)}px');
          style.setProperty('--pi-native-bottom', '${css(bars.bottom)}px');
          style.setProperty('--pi-native-left', '${css(bars.left)}px');
          style.setProperty('--pi-native-right', '${css(bars.right)}px');
          window.dispatchEvent(new CustomEvent('yuanshu-ime', {
            detail: { height: $cssIme, visible: ${imeBottom > 0} }
          }));
        })();
      """.trimIndent()
      latestInsets = script
      view.post { (view as? WebView)?.evaluateJavascript(script, null) }
      insets
    }
    ViewCompat.requestApplyInsets(webView)
  }

  // 前台时页面自己会提示，原生后台推送据此不重复弹
  override fun onStart() {
    super.onStart()
    PushService.visible = true
    YuanshuAccess.task.start()
    YuanshuAccess.syncBubble()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    handleShortcut()
  }

  private fun handleShortcut() {
    DynamicTap.consume(intent)?.let {
      pendingDynamic.set(it)
      page?.evaluateJavascript("window.dispatchEvent(new Event('yuanshu-dynamic-pending'))", null)
      return
    }
    val session = intent.getStringExtra(EXTRA_OPEN_SESSION)
    val newChat = intent.getBooleanExtra("com.yuanshu.app.NEW_CHAT", false)
    if (session.isNullOrEmpty() && !newChat) return
    intent.removeExtra(EXTRA_OPEN_SESSION)
    intent.removeExtra("com.yuanshu.app.NEW_CHAT")
    flash.setPending(if (newChat) "new-chat" else "session:$session")
    val event = if (newChat) "yuanshu-new-chat" else "yuanshu-native-pending"
    page?.evaluateJavascript("window.dispatchEvent(new Event('$event'))", null)
  }

  private fun refreshPhone() {
    page?.evaluateJavascript("window.dispatchEvent(new Event('yuanshu-phone-state'))", null)
  }

  override fun onResume() {
    super.onResume()
    // 冷启动和回前台共用一个入口；服务会复用存活的流并同步手机能力。
    if (!PushService.isStopped(this)) {
      startOptionalService {
        ContextCompat.startForegroundService(this, Intent(this, PushService::class.java))
      }?.let { android.util.Log.w("YuanshuPush", "resume denied: " + it.javaClass.simpleName) }
    }
    refreshPhone()
    handleShortcut()
  }

  override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults)
    if (requestCode == 2001) {
      // 权限弹窗关闭不一定再次触发 onResume，及时上报授权后的实际能力。
      if (PhoneControl.anyOn(this)) phone.kick()
      refreshPhone()
    }
  }

  override fun onStop() {
    PushService.visible = false
    if (isFinishing) YuanshuAccess.exitTask()
    else if (!isChangingConfigurations) {
      YuanshuAccess.task.background()
      YuanshuAccess.syncBubble()
    }
    super.onStop()
  }

  override fun onDestroy() {
    page = null
    if (isFinishing) YuanshuAccess.exitTask()
    downloads.dispose()
    super.onDestroy()
  }
}
