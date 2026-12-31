package expo.modules.appblocker

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.ByteArrayOutputStream

class ConfigInput : Record {
  @Field var enabled: Boolean = false
  @Field var blockedPackages: List<String> = emptyList()
  @Field var startMinutes: Int = 9 * 60
  @Field var endMinutes: Int = 17 * 60
  @Field var days: List<Int> = emptyList()
  @Field var unlockCode: String? = null
  @Field var blockScreenUrl: String? = null
}

class AppBlockerModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val store: BlockerStore
    get() = BlockerStore(context)

  override fun definition() = ModuleDefinition {
    Name("AppBlocker")

    AsyncFunction("getInstalledApps") { iconSize: Int ->
      val pm = context.packageManager
      val launcherIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
      @Suppress("DEPRECATION")
      pm.queryIntentActivities(launcherIntent, 0)
        .map { it.activityInfo }
        .filter { it.packageName != context.packageName }
        .distinctBy { it.packageName }
        .map { info ->
          mapOf(
            "packageName" to info.packageName,
            "label" to info.loadLabel(pm).toString(),
            "icon" to encodeIcon(info.loadIcon(pm), iconSize),
          )
        }
        .sortedBy { (it["label"] as String).lowercase() }
    }

    Function("getConfig") {
      val c = store.read()
      mapOf(
        "enabled" to c.enabled,
        "blockedPackages" to c.blockedPackages.toList(),
        "startMinutes" to c.startMinutes,
        "endMinutes" to c.endMinutes,
        "days" to c.days.sorted(),
        "unlockCode" to c.unlockCode,
        "blockScreenUrl" to c.blockScreenUrl,
      )
    }

    Function("setConfig") { input: ConfigInput ->
      store.write(
        BlockerConfig(
          enabled = input.enabled,
          blockedPackages = input.blockedPackages.toSet(),
          startMinutes = input.startMinutes.coerceIn(0, 24 * 60 - 1),
          endMinutes = input.endMinutes.coerceIn(0, 24 * 60 - 1),
          days = input.days.filter { it in 0..6 }.toSet(),
          unlockCode = input.unlockCode,
          blockScreenUrl = input.blockScreenUrl,
        )
      )
    }

    Function("getStatus") {
      val s = store
      val now = System.currentTimeMillis()
      val windowEnd = s.activeWindowEnd(now)
      mapOf(
        "inWindow" to (windowEnd != null),
        "locked" to s.isLocked(now),
        "windowEndsAt" to windowEnd?.toDouble(),
        "unlockedUntil" to s.unlockedUntil.toDouble(),
      )
    }

    // Suspends blocking until the current window ends. Returns that time, or null.
    Function("unlockCurrentWindow") {
      val s = store
      val windowEnd = s.activeWindowEnd() ?: return@Function null
      s.unlockedUntil = windowEnd
      windowEnd.toDouble()
    }

    Function("isServiceEnabled") {
      val ctx = context
      val expected = ComponentName(ctx, AppBlockerAccessibilityService::class.java)
      val enabled = Settings.Secure.getString(
        ctx.contentResolver,
        Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
      ) ?: ""
      enabled.split(':').any { ComponentName.unflattenFromString(it) == expected }
    }

    Function("openServiceSettings") {
      context.startActivity(
        Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      )
    }
  }

  private fun encodeIcon(drawable: Drawable, size: Int): String {
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    drawable.setBounds(0, 0, size, size)
    drawable.draw(Canvas(bitmap))
    val out = ByteArrayOutputStream()
    bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
    bitmap.recycle()
    return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
  }
}
