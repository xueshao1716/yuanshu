package com.pixinyu.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.webkit.JavascriptInterface;
import androidx.core.content.ContextCompat;

/**
 * 给页面的后台推送桥（window.YuanshuPush），契约与 Tauri 壳的同名桥一致：
 *   configure(baseUrl, token)  登录后交出服务器地址与令牌，原生前台服务开始监听
 *   clear()                    退出登录，停止监听并忘掉令牌
 *   ack(seq)                   页面已处理该通知，原生不必再弹
 */
public class YuanshuPush {
    private final Context context;
    private final SharedPreferences prefs;

    YuanshuPush(Context context) {
        this.context = context.getApplicationContext();
        this.prefs = this.context.getSharedPreferences(PushService.PREFS, Context.MODE_PRIVATE);
    }

    @JavascriptInterface
    public void configure(String baseUrl, String token) {
        String base = baseUrl.trim().replaceAll("/+$", "");
        if (base.isEmpty() || token.trim().isEmpty()) return;
        if (!base.equals(prefs.getString("baseUrl", "")) || !token.equals(prefs.getString("token", ""))) {
            PhoneControl.revokeCapTickets();
        }
        prefs.edit().putString("baseUrl", base).putString("token", token).remove(PushService.STOPPED).apply();
        kick();
    }

    @JavascriptInterface
    public void clear() {
        prefs.edit().putBoolean(PushService.STOPPED, true).remove("baseUrl").remove("token").apply();
        PhoneControl.revokeCapTickets();
        context.stopService(new Intent(context, PushService.class));
    }

    /**
     * 页面请求也走直连（2026-11-20）：返回已验证可用的局域网/Tailscale 地址，没有就返回空串（继续用域名）。
     * 不阻塞：没选过路就在后台选，页面下次再问。
     */
    @JavascriptInterface
    public String directBase() {
        String base = prefs.getString("baseUrl", ""), token = prefs.getString("token", "");
        if (base.isEmpty() || token.isEmpty()) return "";
        String cur = Routes.peek(base);
        if (cur == null) { new Thread(() -> Routes.pick(context, base, token), "yuanshu-route").start(); return ""; }
        return cur.equals(base) ? "" : cur;
    }

    /** 页面直连失败：作废这条路，下次重选。 */
    @JavascriptInterface
    public void directFailed() { Routes.invalidate(); }

    @JavascriptInterface
    public void ack(double seq) {
        if ((long) seq > PushService.acked) PushService.acked = (long) seq;
    }

    /** 启动（或让已运行的服务按最新配置重连）；服务内部发现配置没变就什么也不做 */
    private void kick() {
        try { ContextCompat.startForegroundService(context, new Intent(context, PushService.class)); } catch (Exception ignored) { }
    }
}
