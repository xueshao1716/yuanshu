package com.yuanshu.app

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat

internal object DynamicTap {
    private const val PREFIX = "com.yuanshu.app.DYNAMIC."
    private val allowed = Regex("[a-f0-9]{24}:[a-f0-9-]{36}")
    fun consume(intent: Intent): String? {
        val action = intent.action ?: return null
        if (!action.startsWith(PREFIX)) return null
        intent.action = Intent.ACTION_MAIN
        return action.removePrefix(PREFIX).takeIf { allowed.matches(it) }
    }
    fun bind(ctx: Context, builder: NotificationCompat.Builder, target: String) {
        val open = Intent(ctx, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        if (allowed.matches(target)) open.setAction(PREFIX + target)
        val tap = PendingIntent.getActivity(ctx, target.hashCode(), open, PendingIntent.FLAG_IMMUTABLE)
        builder.setContentIntent(tap).setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
    }
}
