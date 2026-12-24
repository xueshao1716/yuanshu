package com.pixinyu.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * 手机上的人工确认（打电话、发短信、点「发送/支付/删除」、首次允许操作屏幕）。
 * 弹一条高优先级通知，「允许」「拒绝」两个按钮都打开 ConfirmActivity（用户亲手点的，
 * 所以之后从这个 Activity 发起拨号等界面跳转不受后台启动限制）。
 */
public final class Confirmations {
    static final String CH = "yuanshu_confirm";
    private static final int NOTIFICATION = 5000;

    interface OnAllow { void run(Context activityContext) throws Exception; }

    static final class Req {
        final String title, body;
        final OnAllow onAllow;
        final PhoneGrant.Ticket ticket;
        final Set<ConfirmActivity> activities = new CopyOnWriteArraySet<>();
        final CountDownLatch latch = new CountDownLatch(1);
        volatile boolean allowed = false;
        volatile String error = null;
        Req(String title, String body, OnAllow onAllow, PhoneGrant.Ticket ticket) {
            this.title = title; this.body = body; this.onAllow = onAllow; this.ticket = ticket;
        }
        boolean stale() { return ticket != null && ticket.stale(); }
    }

    static final Map<String, Req> pending = new ConcurrentHashMap<>();

    private Confirmations() { }

    /** 阻塞等用户回答；超时或拒绝抛异常。onAllow 在用户点允许的那个 Activity 里执行。 */
    static void ask(Context ctx, String id, String title, String body, OnAllow onAllow, long timeoutMs) throws Exception {
        ask(ctx, null, id, title, body, onAllow, timeoutMs);
    }

    static void ask(Context ctx, PhoneGrant.Ticket ticket, String id, String title, String body, OnAllow onAllow, long timeoutMs) throws Exception {
        Req r = new Req(title, body, onAllow, ticket);
        // 通知标签和 PendingIntent 都按本次请求隔离，旧按钮不能回答新问题。
        String key = id + ":" + UUID.randomUUID();
        if (ticket != null && !ticket.watch(r.latch)) throw new Exception("手机操作已停止");
        pending.put(key, r);
        try {
            if (r.stale()) throw new Exception("手机操作已停止");
            show(ctx, key, r);
            if (!r.latch.await(timeoutMs, TimeUnit.MILLISECONDS)) throw new Exception("手机上没有人确认（已超时），未执行");
            if (r.stale()) throw new Exception("手机操作已停止");
            if (!r.allowed) throw new Exception("用户在手机上拒绝了，未执行");
            if (r.error != null) throw new Exception(r.error);
        } finally {
            pending.remove(key);
            if (ticket != null) ticket.unwatch(r.latch);
            for (ConfirmActivity activity : r.activities) activity.runOnUiThread(activity::finish);
            NotificationManagerCompat.from(ctx).cancel(key, NOTIFICATION);
        }
    }

    /** ConfirmActivity 调：记下结果，允许时在 Activity 里执行动作。 */
    static void settle(Context activity, String id, boolean allow) {
        Req r = pending.remove(id);
        if (r == null || r.stale()) return;
        if (allow && r.onAllow != null) {
            try { r.onAllow.run(activity); } catch (Exception e) { r.error = "执行失败：" + e.getMessage(); }
        }
        r.allowed = allow;
        r.latch.countDown();
    }

    private static void show(Context ctx, String key, Req r) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(CH, "操作确认", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("元枢要替你打电话、发短信或点关键按钮时，在这里等你点允许");
            ctx.getSystemService(NotificationManager.class).createNotificationChannel(ch);
        }
        PendingIntent allow = action(ctx, key, true, 0);
        PendingIntent deny = action(ctx, key, false, 1);
        Intent open = new Intent(ctx, ConfirmActivity.class).setAction(key).putExtra("id", key).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent tap = PendingIntent.getActivity(ctx, 2, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = new NotificationCompat.Builder(ctx, CH)
            .setSmallIcon(android.R.drawable.ic_dialog_alert)
            .setContentTitle(r.title)
            .setContentText(r.body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(r.body))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setContentIntent(tap)
            .setFullScreenIntent(tap, true)
            .setAutoCancel(true)
            .addAction(0, "拒绝", deny)
            .addAction(0, "允许", allow)
            .build();
        if (r.stale()) return;
        try { NotificationManagerCompat.from(ctx).notify(key, NOTIFICATION, n); } catch (SecurityException ignored) { }
        // 2026-11-21 只发通知太容易错过（用户以为卡住了）：直接把确认框弹到眼前。
        // 无障碍服务在跑时用它的 Context 启动，不受后台弹界面限制；弹不出来就退回只靠通知。
        try {
            Context launcher = YuanshuAccess.instance != null ? YuanshuAccess.instance : ctx;
            launcher.startActivity(new Intent(open));
        } catch (Exception ignored) { }
    }

    private static PendingIntent action(Context ctx, String id, boolean allow, int code) {
        Intent i = new Intent(ctx, ConfirmActivity.class).setAction(id).putExtra("id", id).putExtra("answer", allow ? "allow" : "deny").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(ctx, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
