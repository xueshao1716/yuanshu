package com.yuanshu.app

import android.content.Context
import android.content.Intent
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.content.ContextCompat

class YuanshuPush(private val page: WebView) {
    private val ctx = page.context.applicationContext
    private val prefs = ctx.getSharedPreferences(PushService.PREFS, Context.MODE_PRIVATE)

    @JavascriptInterface
    fun configure(baseUrl: String, token: String) {
        val base = baseUrl.trim().trimEnd('/')
        page.post {
            if (token.isBlank() || base != activeOrigin(page.url)) return@post
            if (base != prefs.getString("baseUrl", "") || token != prefs.getString("token", "")) {
                revoke()
                prefs.edit().putString("baseUrl", base).putString("token", token).apply()
            }
            startOptionalService { ContextCompat.startForegroundService(ctx, Intent(ctx, PushService::class.java)) }
        }
    }

    private fun revoke() {
        PhoneControl.CAPS.keys.forEach { PhoneControl.setSwitch(ctx, it, false) }
        PhoneControl.prefs(ctx).edit().putBoolean(YuanshuAccess.PREF_MONEY_ONLY, false)
            .putBoolean(YuanshuBubble.PREF_ON, false).apply()
        YuanshuAccess.syncBubble()
        YuanshuAccess.instance?.revoke()
        Routes.invalidate()
        ctx.stopService(Intent(ctx, PushService::class.java))
    }

    @JavascriptInterface fun clear() {
        page.post {
            revoke()
            prefs.edit().remove("baseUrl").remove("token").apply()
        }
    }

    @JavascriptInterface fun ack(seq: Double) {
        if (seq.toLong() > PushService.acked) PushService.acked = seq.toLong()
    }

    @JavascriptInterface fun directBase(): String {
        val base = prefs.getString("baseUrl", "").orEmpty()
        val token = prefs.getString("token", "").orEmpty()
        if (base.isEmpty() || token.isEmpty()) return ""
        val route = Routes.peek(base)
        if (route == null) Thread { Routes.pick(ctx, base, token) }.start()
        return if (route == base) "" else route.orEmpty()
    }
    @JavascriptInterface fun directFailed() { Routes.invalidate() }

}

internal fun activeOrigin(url: String?): String? {
    val uri = android.net.Uri.parse(url ?: return null)
    if (uri.scheme !in listOf("http", "https") || uri.userInfo != null || uri.host.isNullOrEmpty()) return null
    return "${uri.scheme}://${uri.encodedAuthority}"
}
