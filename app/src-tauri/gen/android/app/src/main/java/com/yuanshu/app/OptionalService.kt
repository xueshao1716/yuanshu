package com.yuanshu.app

// ForegroundServiceStartNotAllowedException (API 31+) extends IllegalStateException.
internal fun startOptionalService(start: () -> Unit): RuntimeException? {
    return try {
        start()
        null
    } catch (denied: SecurityException) {
        denied
    } catch (restricted: IllegalStateException) {
        restricted
    }
}
