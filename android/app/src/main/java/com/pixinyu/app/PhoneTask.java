package com.pixinyu.app;

/** 只保存进程内状态。无障碍服务重连不能自行恢复上次任务。 */
final class PhoneTask {
    private volatile int generation;
    private volatile boolean open;
    private boolean foreground, assistantVisible;

    // 回到桌面不会结束任务。只有主任务退出才撤掉悬浮球并让旧授权失效。
    void start() { open = true; foreground = true; }
    void background() { foreground = false; }
    void assistant(boolean visible) { assistantVisible = visible; }
    void exit() { open = false; generation++; }

    int generation() { return generation; }
    boolean canGrant(int ticket) { return open && generation == ticket; }
    boolean showBubble(boolean controlling, boolean enabled) {
        return open && (controlling || (enabled && !foreground && !assistantVisible));
    }
}
