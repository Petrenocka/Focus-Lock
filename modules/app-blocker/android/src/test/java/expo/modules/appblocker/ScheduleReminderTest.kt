package expo.modules.appblocker

import java.util.Calendar
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ScheduleReminderTest {
  // January 2027: the 4th is a Monday.
  private fun at(day: Int, hour: Int, minute: Int = 0): Long = Calendar.getInstance().apply {
    clear()
    set(2027, Calendar.JANUARY, day, hour, minute)
  }.timeInMillis

  private fun config(
    start: Int = 9 * 60,
    end: Int = 17 * 60,
    days: Set<Int> = setOf(1, 2, 3, 4, 5),
    interval: Int = 30,
    enabled: Boolean = true,
    reminder: Boolean = true,
  ) = BlockerConfig(enabled, setOf("a"), start, end, days, "code", null, reminder, interval)

  private fun next(config: BlockerConfig, now: Long, unlockedUntil: Long = 0L) =
    Schedule.nextReminder(config, now, unlockedUntil)

  @Test fun offWhenTimerOrBlockingIsOff() {
    assertNull(next(config(reminder = false), at(4, 10)))
    assertNull(next(config(enabled = false), at(4, 10)))
    assertNull(next(config(days = emptySet()), at(4, 10)))
  }

  @Test fun firstRingIsOneIntervalAfterStart() {
    assertEquals(at(4, 9, 30), next(config(), at(4, 7)))
    assertEquals(at(4, 9, 30), next(config(), at(4, 9)))
  }

  @Test fun ringsRepeatAndNeverReturnNow() {
    assertEquals(at(4, 10, 30), next(config(), at(4, 10, 10)))
    assertEquals(at(4, 11), next(config(), at(4, 10, 30)))
  }

  @Test fun noRingAtOrAfterTheEnd() {
    assertEquals(at(5, 9, 30), next(config(), at(4, 16, 30)))
    assertEquals(at(11, 9, 30), next(config(), at(8, 16, 45)))
  }

  @Test fun unlockingSkipsTheRestOfTheWindow() {
    assertEquals(at(5, 9, 30), next(config(), at(4, 10), at(4, 17)))
  }

  @Test fun overnightWindowBelongsToItsStartDay() {
    val friday = config(start = 22 * 60, end = 7 * 60, days = setOf(5), interval = 60)
    assertEquals(at(9, 3), next(friday, at(9, 2, 15)))
    assertEquals(at(15, 23), next(friday, at(9, 6, 30)))
  }

  @Test fun fullDayWindow() {
    val allDay = config(start = 540, end = 540, days = setOf(1), interval = 60)
    assertEquals(at(5, 8), next(allDay, at(5, 7, 30)))
  }

  @Test fun intervalLongerThanWindowNeverRings() {
    assertNull(next(config(end = 10 * 60, interval = 60), at(4, 8)))
  }

  @Test fun sameWeekdayNextWeek() {
    assertEquals(at(11, 9, 30), next(config(days = setOf(1)), at(4, 18)))
  }
}
