package com.pixinyu.app;

/** 只保存进程内状态。无障碍服务重连不能自行恢复上次任务。 */
final class PhoneTask {
    private volatile int generation;
    private volatile boolean open;
    private boolean visible;

    void start() { open = true; visible = true; }
    void background() { visible = false; }
    void exit() { open = false; visible = false; generation++; }

    int generation() { return generation; }
    boolean canGrant(int ticket) { return open && generation == ticket; }
    boolean showBubble(boolean controlling, boolean enabled) {
        return open && (controlling || (visible && enabled));
    }
}
