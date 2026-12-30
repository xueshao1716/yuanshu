package com.pixinyu.app;

import java.util.concurrent.CountDownLatch;

public class PhoneGrantTest {
    public static void main(String[] args) {
        PhoneGrant control = new PhoneGrant();
        PhoneGrant.Ticket idle = control.current();
        assert !control.active(idle);
        CountDownLatch pendingGrant = new CountDownLatch(1);
        assert idle.watch(pendingGrant);
        PhoneGrant.Ticket first = control.prepare(idle, "session").allow();
        assert pendingGrant.getCount() == 0 : "grant change must wake competing requests";
        assert !idle.watch(new CountDownLatch(1)) : "registration after cancellation";
        CountDownLatch tap = new CountDownLatch(1), another = new CountDownLatch(1), detached = new CountDownLatch(1);
        assert first.watch(tap) && first.watch(another) && first.watch(detached);
        first.unwatch(detached);
        assert control.active(first) && first.matches("session") && !first.matches("other");
        byte[] screenshot = {1, 2, 3}, stopped = {0};
        PhoneGrant.Reply pending = new PhoneGrant.Reply(first, screenshot, stopped);
        PhoneGrant.Reply ordinary = new PhoneGrant.Reply(null, screenshot, null);
        assert pending.bytes() == screenshot : "first post and active retries";
        int[] dispatched = {0};
        Runnable queued = () -> { if (control.active(first)) dispatched[0]++; };
        queued.run();
        assert dispatched[0] == 1;
        control.revoke();
        assert tap.getCount() == 0 && another.getCount() == 0 && detached.getCount() == 1;
        queued.run();
        assert dispatched[0] == 1 && !control.active(first);
        assert pending.bytes() == stopped : "network retry after stop";
        assert ordinary.bytes() == screenshot : "unrelated replies are independent";
        assert control.prepare(first, "late").allow() == null : "stale confirmation";
        PhoneGrant.Ticket second = control.prepare(control.current(), "session").allow();
        queued.run();
        assert dispatched[0] == 1 && control.active(second) : "same session must not revive pending actions";
        assert pending.bytes() == stopped : "duplicate after reauthorization";
        PhoneGrant.Ticket other = control.prepare(second, "other").allow();
        assert !control.active(second) && control.active(other);
        control.revoke();
        PhoneGrant.Ticket waiting = control.current();
        control.revoke();
        assert control.prepare(waiting, "other").allow() == null;
        PhoneGrant.Attempt delayed = control.prepare(control.current(), "delayed");
        assert delayed.cancel() && delayed.allow() == null : "main thread after worker timeout";
        PhoneGrant.Attempt started = control.prepare(control.current(), "started");
        PhoneGrant.Ticket startedTicket = started.allow();
        assert started.cancel() && !control.active(startedTicket) : "timeout racing with allow";
        PhoneGrant.Attempt old = control.prepare(control.current(), "session");
        PhoneGrant.Ticket replacement = control.prepare(old.allow(), "session").allow();
        CountDownLatch fresh = new CountDownLatch(1);
        assert replacement.watch(fresh);
        assert !old.cancel() && control.active(replacement) && fresh.getCount() == 1 : "late cleanup killed newer grant";
        control.revoke();
        assert fresh.getCount() == 0;
        boolean[] permitted = {true};
        PhoneGrant contacts = new PhoneGrant(() -> permitted[0]);
        PhoneGrant sms = new PhoneGrant(() -> true);
        PhoneGrant.Ticket original = contacts.current();
        PhoneGrant.Reply names = new PhoneGrant.Reply(original, screenshot, stopped);
        PhoneGrant.Reply texts = new PhoneGrant.Reply(sms.current(), screenshot, stopped);
        CountDownLatch prompt = new CountDownLatch(1);
        assert original.watch(prompt);
        assert names.bytes() == screenshot;
        permitted[0] = false;
        assert names.bytes() == stopped : "system permission lost before write";
        assert prompt.getCount() == 0 : "permission loss cancels outstanding confirmation";
        permitted[0] = true;
        assert names.bytes() == stopped : "permission restored must not unmask cached data";
        assert texts.bytes() == screenshot : "other capability remains authorized";
        PhoneGrant.Ticket reopened = contacts.current();
        PhoneGrant.Reply retry = new PhoneGrant.Reply(reopened, screenshot, stopped);
        assert retry.bytes() == screenshot;
        contacts.revoke();
        assert retry.bytes() == stopped : "capability switched off after the first post";
        assert new PhoneGrant.Reply(reopened, screenshot, stopped).bytes() == stopped : "late completion";
        try {
            reopened.requireCurrent();
            throw new AssertionError("stale confirmation accepted");
        } catch (IllegalStateException expected) { }
        System.out.println("PhoneGrant cancellation passed");
    }
}
