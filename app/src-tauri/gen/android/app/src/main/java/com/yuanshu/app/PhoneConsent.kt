package com.yuanshu.app

import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.Toast

// JavascriptInterface 也可被子页面调用；不能让网页替机主同意授权。
internal class PhoneConsent(
    private val activity: Activity, private val page: WebView, private val phone: YuanshuPhone
) {
    private val prefs = activity.getSharedPreferences(PushService.PREFS, Context.MODE_PRIVATE)
    private var asking = false
    private val labels = mapOf(
        "apps" to "打开应用和链接、查看应用列表", "clipboard" to "读写剪贴板",
        "notifications" to "读取通知", "location" to "获取位置", "calendar" to "读写日历",
        "alarm" to "设置闹钟", "contacts" to "读取联系人", "call" to "拨打电话",
        "sms" to "发送短信", "sms_read" to "读取短信", "screen" to "读取和操作屏幕"
    )

    private fun session(): Pair<String, String>? {
        val base = activeOrigin(page.url) ?: return null
        val token = prefs.getString("token", "").orEmpty()
        return if (token.isNotBlank() && prefs.getString("baseUrl", "") == base) base to token else null
    }

    private fun change(on: Boolean, label: String, apply: () -> Unit) {
        page.post {
            if (activity.isFinishing || activity.isDestroyed) return@post
            if (!on) {
                apply()
                return@post
            }
            if (asking || !activity.hasWindowFocus()) return@post
            val original = session()
            if (original == null) {
                Toast.makeText(activity, "请先登录当前工作台，再开启手机权限", Toast.LENGTH_LONG).show()
                return@post
            }
            asking = true
            AlertDialog.Builder(activity).setTitle("允许小语$label？")
                .setMessage("工作台：${original.first}\n仅在信任这个地址时允许。可随时在「手机控制」中关闭。")
                .setNegativeButton("取消", null)
                .setPositiveButton("允许") { _, _ ->
                    if (!activity.isFinishing && !activity.isDestroyed && page.isShown && session() == original) apply()
                }
                .setOnDismissListener {
                    asking = false
                    page.evaluateJavascript("window.dispatchEvent(new Event('yuanshu-phone-state'))", null)
                }.show()
        }
    }

    @JavascriptInterface fun setCap(cap: String?, on: Boolean) {
        val label = labels[cap] ?: return
        change(on, label) { phone.setCap(cap, on) }
    }
    @JavascriptInterface fun setBubble(on: Boolean) = change(on, "显示悬浮球") { phone.setBubble(on) }
    @JavascriptInterface fun setMoneyOnly(on: Boolean) =
        change(on, "仅在付款、下单、转账前确认点按") { phone.setMoneyOnly(on) }
    @JavascriptInterface fun state() = phone.state()
    @JavascriptInterface fun setPortrait(data: String?) = phone.setPortrait(data)
    @JavascriptInterface fun openAccessibility() = phone.openAccessibility()
    @JavascriptInterface fun openNotificationAccess() = phone.openNotificationAccess()
    @JavascriptInterface fun openAppSettings() = phone.openAppSettings()
    @JavascriptInterface fun openAssistantSettings() = phone.openAssistantSettings()
    @JavascriptInterface fun openBatterySettings() = phone.openBatterySettings()
}
