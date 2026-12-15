package com.pixinyu.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Handler;
import android.os.Looper;
import android.view.ViewGroup;
import android.webkit.WebView;

/** 独立于页面脚本的启动检查。只在前台检查；超时不自动刷新，避免丢失输入。 */
final class WebViewRecovery {
    static final String READY = "(function(){var r=document.getElementById('root');"
        + "return !!(r&&r.childElementCount&&r.getBoundingClientRect().height>0);})()";
    private final Activity activity;
    private final Handler clock = new Handler(Looper.getMainLooper());
    private int generation;
    private boolean foreground;
    private boolean gone;
    private AlertDialog dialog;

    WebViewRecovery(Activity activity) { this.activity = activity; }
    boolean failed() { return gone; }

    void rendererGone(WebView view) {
        gone = true;
        if (view.getParent() instanceof ViewGroup) ((ViewGroup) view.getParent()).removeView(view);
        // BridgeActivity.onDetachedFromWindow 负责 destroy，失效的 WebView 不再加载页面。
        YuanshuAccess.exitTask();
        cancelCheck();
        if (foreground) show("页面渲染已中断，请重新打开。", false);
    }

    void resume(WebView view) {
        foreground = true;
        if (gone || view == null) {
            show(gone ? "页面渲染已中断，请重新打开。" : "系统 WebView 不可用，请更新或启用 Android 系统 WebView 后重试。", false);
            return;
        }
        check(view);
    }

    private void check(WebView view) {
        int ticket = ++generation;
        clock.postDelayed(() -> show("页面长时间没有显示。可以继续等待，或重新打开页面。", true), 8000);
        clock.postDelayed(() -> probe(view, ticket), 600);
    }

    private void probe(WebView view, int ticket) {
        if (!current(ticket)) return;
        view.evaluateJavascript(READY, value -> {
            if (!current(ticket)) return;
            if (!"true".equals(value)) {
                clock.postDelayed(() -> probe(view, ticket), 700);
                return;
            }
            view.postVisualStateCallback(ticket, new WebView.VisualStateCallback() {
                @Override public void onComplete(long id) {
                    if (!current(ticket)) return;
                    view.invalidate();
                    cancelCheck();
                }
            });
        });
    }

    private boolean current(int ticket) {
        return foreground && !gone && ticket == generation && !activity.isDestroyed() && !activity.isFinishing();
    }

    private void show(String message, boolean allowWait) {
        if (!foreground || dialog != null || activity.isFinishing() || activity.isDestroyed()) return;
        AlertDialog.Builder builder = new AlertDialog.Builder(activity)
            .setTitle("元枢暂时无法显示").setMessage(message)
            .setCancelable(false)
            .setPositiveButton("重新打开", (d, which) -> {
                pause();
                activity.recreate();
            })
            .setNegativeButton("退出", (d, which) -> activity.finishAndRemoveTask());
        if (allowWait) builder.setNeutralButton("继续等待", (d, which) -> {
            dialog = null;
            clock.postDelayed(() -> show(message, true), 12000);
        });
        dialog = builder.show();
    }

    private void cancelCheck() {
        generation++;
        clock.removeCallbacksAndMessages(null);
        if (dialog != null) { dialog.dismiss(); dialog = null; }
    }

    void pause() {
        foreground = false;
        cancelCheck();
    }
}
