package expo.modules.appblocker

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import android.util.Log

/**
 * The optional refocus timer: rings like an alarm clock at a fixed interval while focus
 * time is active. Only the next ring is ever scheduled; each ring schedules the one after.
 */
object FocusReminder {
  private const val TAG = "FocusReminder"
  private const val CHANNEL_ID = "focus_reminder"
  private const val NOTIFICATION_ID = 7301
  private const val MAX_RING_MS = 60_000L
  private val VIBRATION = longArrayOf(0, 600, 400, 600, 400)

  const val ACTION_RING = "expo.modules.appblocker.RING"
  const val ACTION_DISMISS = "expo.modules.appblocker.DISMISS"

  /** Call after anything that affects the next ring: config, unlock, clock, reboot, permission. */
  fun reschedule(context: Context) {
    val alarms = context.getSystemService(AlarmManager::class.java)
    val store = BlockerStore(context)
    val config = store.read()
    val ring = broadcast(context, ACTION_RING)

    if (!config.reminderEnabled || !store.isLocked()) stopRinging(context)

    val next = Schedule.nextReminder(config, System.currentTimeMillis(), store.unlockedUntil)
    if (next == null) {
      alarms.cancel(ring)
      return
    }
    if (canScheduleExact(context)) {
      try {
        alarms.setAlarmClock(AlarmManager.AlarmClockInfo(next, openApp(context)), ring)
        return
      } catch (e: SecurityException) {
        Log.w(TAG, "Exact alarm permission was revoked", e)
      }
    }
    // Without the permission Android may deliver this several minutes late.
    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, ring)
  }

  /**
   * The system plays the sound, so it keeps ringing even if this process is killed. It
   * loops (FLAG_INSISTENT) until the notification is dismissed or times out.
   */
  fun ring(context: Context) {
    val manager = context.getSystemService(NotificationManager::class.java)
    val sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
    val audio = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()

    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.createNotificationChannel(
        NotificationChannel(
          CHANNEL_ID,
          context.getString(R.string.focus_reminder_channel),
          NotificationManager.IMPORTANCE_HIGH
        ).apply {
          setSound(sound, audio)
          enableVibration(true)
          vibrationPattern = VIBRATION
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }
      )
      Notification.Builder(context, CHANNEL_ID).setTimeoutAfter(MAX_RING_MS)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(context)
        .setSound(sound, audio)
        .setVibrate(VIBRATION)
        .setPriority(Notification.PRIORITY_MAX)
    }

    val dismiss = broadcast(context, ACTION_DISMISS)
    val notification = builder
      .setSmallIcon(R.drawable.ic_focus_reminder)
      .setContentTitle(context.getString(R.string.focus_reminder_title))
      .setContentText(context.getString(R.string.focus_reminder_text))
      .setCategory(Notification.CATEGORY_ALARM)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setAutoCancel(true)
      .setContentIntent(openApp(context))
      .addAction(
        Notification.Action.Builder(
          null, context.getString(R.string.focus_reminder_dismiss), dismiss
        ).build()
      )
      .build()
    // Before Android 8 there is no timeout, so the sound plays once instead of looping.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      notification.flags = notification.flags or Notification.FLAG_INSISTENT
    }
    // Cancel first so a ring that is still showing starts over instead of updating silently.
    manager.cancel(NOTIFICATION_ID)
    manager.notify(NOTIFICATION_ID, notification)
  }

  fun stopRinging(context: Context) =
    context.getSystemService(NotificationManager::class.java).cancel(NOTIFICATION_ID)

  fun canNotify(context: Context): Boolean {
    val manager = context.getSystemService(NotificationManager::class.java)
    if (!manager.areNotificationsEnabled()) return false
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true
    val channel = manager.getNotificationChannel(CHANNEL_ID) ?: return true
    return channel.importance != NotificationManager.IMPORTANCE_NONE
  }

  fun canScheduleExact(context: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
      context.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()

  private fun broadcast(context: Context, action: String): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, FocusReminderReceiver::class.java).setAction(action),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

  private fun openApp(context: Context): PendingIntent? =
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      PendingIntent.getActivity(
        context, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }
}

/** Receives our own alarm, plus system events after which the alarm must be set again. */
class FocusReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      FocusReminder.ACTION_DISMISS -> FocusReminder.stopRinging(context)
      FocusReminder.ACTION_RING -> {
        // Focus time may have ended or been unlocked since this was scheduled.
        FocusReminder.reschedule(context)
        val store = BlockerStore(context)
        if (store.read().reminderEnabled && store.isLocked()) FocusReminder.ring(context)
      }
      else -> FocusReminder.reschedule(context)
    }
  }
}
