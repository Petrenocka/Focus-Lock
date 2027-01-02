package expo.modules.appblocker

import android.content.Context
import java.util.Calendar

/**
 * The blocking configuration. Days use the same numbering as JS `Date.getDay()`:
 * 0 = Sunday ... 6 = Saturday. Times are minutes since midnight. If [endMinutes] is
 * not after [startMinutes], the window runs overnight into the next day.
 */
data class BlockerConfig(
  val enabled: Boolean,
  val blockedPackages: Set<String>,
  val startMinutes: Int,
  val endMinutes: Int,
  val days: Set<Int>,
  val unlockCode: String?,
  val blockScreenUrl: String?,
  val reminderEnabled: Boolean,
  /** Minutes between rings, counted from the start of the window. */
  val reminderIntervalMinutes: Int,
)

/**
 * Persists the configuration in SharedPreferences. The accessibility service and the
 * JS module run in the same process, so both see writes immediately.
 */
class BlockerStore(context: Context) {
  private val prefs = context.applicationContext
    .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  fun read() = BlockerConfig(
    enabled = prefs.getBoolean(K_ENABLED, false),
    blockedPackages = prefs.getStringSet(K_PACKAGES, null)?.toSet() ?: emptySet(),
    startMinutes = prefs.getInt(K_START, 9 * 60),
    endMinutes = prefs.getInt(K_END, 17 * 60),
    days = (prefs.getString(K_DAYS, null) ?: "1,2,3,4,5")
      .split(',').mapNotNull { it.trim().toIntOrNull() }.toSet(),
    unlockCode = prefs.getString(K_CODE, null),
    blockScreenUrl = prefs.getString(K_URL, null),
    reminderEnabled = prefs.getBoolean(K_REMINDER, false),
    reminderIntervalMinutes = prefs.getInt(K_REMINDER_INTERVAL, 30),
  )

  fun write(config: BlockerConfig) {
    prefs.edit()
      .putBoolean(K_ENABLED, config.enabled)
      .putStringSet(K_PACKAGES, config.blockedPackages)
      .putInt(K_START, config.startMinutes)
      .putInt(K_END, config.endMinutes)
      .putString(K_DAYS, config.days.sorted().joinToString(","))
      .putString(K_CODE, config.unlockCode)
      .putString(K_URL, config.blockScreenUrl)
      .putBoolean(K_REMINDER, config.reminderEnabled)
      .putInt(K_REMINDER_INTERVAL, config.reminderIntervalMinutes)
      .apply()
  }

  /** Epoch millis until which blocking is suspended because the user scanned the QR code. */
  var unlockedUntil: Long
    get() = prefs.getLong(K_UNLOCKED_UNTIL, 0L)
    set(value) = prefs.edit().putLong(K_UNLOCKED_UNTIL, value).apply()

  /** End of the block window that contains [now], or null when no window is active. */
  fun activeWindowEnd(now: Long = System.currentTimeMillis()): Long? {
    val config = read()
    if (!config.enabled) return null
    return Schedule.activeWindowEnd(config, now)
  }

  /** True while a window is active and the user has not unlocked it. */
  fun isLocked(now: Long = System.currentTimeMillis()): Boolean =
    activeWindowEnd(now) != null && now >= unlockedUntil

  fun shouldBlock(packageName: String, now: Long = System.currentTimeMillis()): Boolean {
    val config = read()
    if (!config.enabled || packageName !in config.blockedPackages) return false
    return isLocked(now)
  }

  companion object {
    private const val PREFS_NAME = "app_blocker"
    private const val K_ENABLED = "enabled"
    private const val K_PACKAGES = "blockedPackages"
    private const val K_START = "startMinutes"
    private const val K_END = "endMinutes"
    private const val K_DAYS = "days"
    private const val K_CODE = "unlockCode"
    private const val K_URL = "blockScreenUrl"
    private const val K_REMINDER = "reminderEnabled"
    private const val K_REMINDER_INTERVAL = "reminderIntervalMinutes"
    private const val K_UNLOCKED_UNTIL = "unlockedUntil"
  }
}

object Schedule {
  /**
   * Returns the end (epoch millis) of the block window containing [now], or null.
   * A window belongs to the day it starts on, so an overnight Friday 22:00-07:00
   * window still blocks at 03:00 on Saturday.
   */
  fun activeWindowEnd(config: BlockerConfig, now: Long): Long? {
    if (config.days.isEmpty()) return null
    val cal = Calendar.getInstance().apply { timeInMillis = now }
    val minute = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
    val today = cal.get(Calendar.DAY_OF_WEEK) - 1
    val yesterday = (today + 6) % 7
    val start = config.startMinutes
    val end = config.endMinutes

    return if (start < end) {
      if (today in config.days && minute in start until end) timeOnDay(now, 0, end) else null
    } else {
      // Overnight window (or a full 24 h window when start == end).
      when {
        today in config.days && minute >= start -> timeOnDay(now, 1, end)
        yesterday in config.days && minute < end -> timeOnDay(now, 0, end)
        else -> null
      }
    }
  }

  /**
   * The next refocus ring strictly after [now], or null if there is none. Rings fall every
   * interval after a window starts and before it ends. Anything up to [unlockedUntil] is
   * skipped, because unlocking ends focus for that window.
   */
  fun nextReminder(config: BlockerConfig, now: Long, unlockedUntil: Long): Long? {
    if (!config.enabled || !config.reminderEnabled) return null
    val interval = config.reminderIntervalMinutes.coerceAtLeast(1) * 60_000L
    val after = maxOf(now, unlockedUntil)
    val today = Calendar.getInstance().apply { timeInMillis = now }.get(Calendar.DAY_OF_WEEK) - 1
    val overnight = if (config.endMinutes <= config.startMinutes) 1 else 0

    // From yesterday (an overnight window may still be running) to this weekday next week.
    return (-1..7)
      .filter { (today + it + 7) % 7 in config.days }
      .mapNotNull { offset ->
        val start = timeOnDay(now, offset, config.startMinutes)
        val end = timeOnDay(now, offset + overnight, config.endMinutes)
        val count = if (after < start) 1 else (after - start) / interval + 1
        (start + count * interval).takeIf { it < end }
      }
      .minOrNull()
  }

  private fun timeOnDay(now: Long, dayOffset: Int, minuteOfDay: Int): Long =
    Calendar.getInstance().apply {
      timeInMillis = now
      add(Calendar.DAY_OF_MONTH, dayOffset)
      set(Calendar.HOUR_OF_DAY, minuteOfDay / 60)
      set(Calendar.MINUTE, minuteOfDay % 60)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
}
