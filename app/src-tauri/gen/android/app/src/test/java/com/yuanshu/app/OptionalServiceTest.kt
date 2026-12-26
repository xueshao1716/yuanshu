package com.yuanshu.app
import org.junit.Test
import org.junit.Assert.*

class OptionalServiceTest {
    @Test fun deniedStartDoesNotAbortActivity() {
        val denied = SecurityException("service denied")
        assertSame(denied, startOptionalService { throw denied })
    }
    @Test fun backgroundRestrictionDoesNotAbortActivity() {
        val limited = IllegalStateException("background start restricted")
        assertSame(limited, startOptionalService { throw limited })
    }
    @Test fun normalStartHappensExactlyOnce() {
        var count = 0
        assertNull(startOptionalService { count++ })
        assertEquals(1, count)
    }
    @Test(expected = IllegalArgumentException::class)
    fun unrelatedProgramErrorsAreNotHidden() {
        startOptionalService { throw IllegalArgumentException("bad argument") }
    }
}
