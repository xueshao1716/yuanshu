package com.pixinyu.app;

import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.BooleanSupplier;

/** 每次停止都换一张票；同一会话重新获准，也不能复用旧动作或迟到的确认。 */
final class PhoneGrant {
    private final BooleanSupplier permitted;

    PhoneGrant() { this(() -> true); }
    PhoneGrant(BooleanSupplier permitted) { this.permitted = permitted; }

    /** 首发和重试共用同一份回执。撤销时只留下不含敏感数据的错误回执。 */
    static final class Reply {
        private final Ticket ticket;
        private final byte[] stopped;
        private volatile byte[] body;

        Reply(Ticket ticket, byte[] body, byte[] stopped) {
            this.ticket = ticket;
            this.body = body;
            this.stopped = stopped;
            if (ticket != null) ticket.track(this);
        }

        byte[] bytes() { return ticket != null && ticket.stale() ? stopped : body; }
    }

    final class Ticket {
        private final String session;
        // finished 淘汰旧回执时，授权票不能继续持有图片。
        private final Set<Reply> replies = java.util.Collections.newSetFromMap(new java.util.WeakHashMap<>());
        private final Set<CountDownLatch> waiters = new HashSet<>();
        private Ticket(String session) { this.session = session; }
        boolean matches(String id) { return session != null && session.equals(id); }
        boolean stale() {
            if (state.get() != this) return true;
            try {
                if (permitted.getAsBoolean()) return state.get() != this;
            } catch (RuntimeException ignored) { /* 系统权限查询失败也不能放行 */ }
            // 一旦观察到权限丢失，重开权限也不能恢复旧结果和旧确认。
            replace(this, new Ticket(null));
            return true;
        }
        void requireCurrent() {
            if (stale()) throw new IllegalStateException("手机操作授权已变更，旧指令已取消");
        }

        // 只在票上登记等待者，不持锁发通知或等待用户操作。
        synchronized boolean watch(CountDownLatch latch) {
            return !stale() && waiters.add(latch);
        }
        synchronized void unwatch(CountDownLatch latch) { waiters.remove(latch); }
        private synchronized void track(Reply reply) {
            if (stale()) reply.body = reply.stopped;
            else replies.add(reply);
        }
        private synchronized void wake() {
            for (Reply reply : replies) reply.body = reply.stopped;
            replies.clear();
            for (CountDownLatch latch : waiters) latch.countDown();
            waiters.clear();
        }
    }

    /** 主线程可能正在授权时工作线程超时，只能回收这次尝试涉及的票。 */
    final class Attempt {
        private final Ticket previous, next;
        private Attempt(Ticket previous, String session) {
            this.previous = previous;
            next = new Ticket(session);
        }
        Ticket allow() { return replace(previous, next) ? next : null; }
        boolean cancel() {
            Ticket idle = new Ticket(null);
            return replace(previous, idle) || replace(next, idle);
        }
    }

    private final AtomicReference<Ticket> state = new AtomicReference<>(new Ticket(null));

    Ticket current() { return state.get(); }
    boolean active(Ticket ticket) {
        return ticket != null && ticket.session != null && ticket == state.get();
    }
    Attempt prepare(Ticket expected, String session) { return new Attempt(expected, session); }
    private boolean replace(Ticket expected, Ticket next) {
        if (!state.compareAndSet(expected, next)) return false;
        expected.wake();
        return true;
    }
    void revoke() { state.getAndSet(new Ticket(null)).wake(); }
}
