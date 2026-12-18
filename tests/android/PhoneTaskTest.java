package com.pixinyu.app;

public class PhoneTaskTest {
    public static void main(String[] args) {
        PhoneTask task = new PhoneTask();
        assert !task.showBubble(false, true);
        assert !task.canGrant(task.generation());
        task.start();
        int ticket = task.generation();
        assert !task.showBubble(false, true) : "foreground";
        assert !task.showBubble(false, false);
        assert task.showBubble(true, false);
        task.background();
        assert !task.showBubble(false, false);
        assert task.showBubble(false, true);
        task.assistant(true);
        assert !task.showBubble(false, true);
        assert task.showBubble(true, false);
        task.assistant(false);
        assert task.showBubble(false, true);
        task.start();
        assert !task.showBubble(false, true);
        task.background();
        assert task.canGrant(ticket);
        task.exit();
        assert !task.canGrant(ticket);
        assert !task.showBubble(false, true);
        assert !task.showBubble(true, true);
        task.start();
        assert !task.canGrant(ticket);
        assert task.canGrant(task.generation());
        assert !task.showBubble(false, true);
        System.out.println("PhoneTask lifecycle passed");
    }
}
