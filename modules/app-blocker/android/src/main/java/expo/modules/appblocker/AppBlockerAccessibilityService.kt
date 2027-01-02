package expo.modules.appblocker

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.net.Uri
import android.os.SystemClock
import android.util.Log
import android.view.accessibility.AccessibilityEvent

/**
 * Watches which app comes to the foreground. When it is a blocked app during an
 * active, locked window, it sends the user home and opens FocusLock's block screen.
 */
class AppBlockerAccessibilityService : AccessibilityService() {
  private lateinit var store: BlockerStore
  private var lastBlockedPackage: String? = null
  private var lastBlockedAt = 0L

  override fun onServiceConnected() {
    super.onServiceConnected()
    store = BlockerStore(this)
    FocusReminder.reschedule(this)
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    if (!::store.isInitialized) return
    val pkg = event.packageName?.toString() ?: return
    if (pkg == packageName) return
    if (!store.shouldBlock(pkg)) return

    // One app launch fires several window events; react to it only once.
    val now = SystemClock.elapsedRealtime()
    if (pkg == lastBlockedPackage && now - lastBlockedAt < DEBOUNCE_MS) return
    lastBlockedPackage = pkg
    lastBlockedAt = now

    performGlobalAction(GLOBAL_ACTION_HOME)
    showBlockScreen(pkg)
  }

  override fun onInterrupt() = Unit

  private fun showBlockScreen(blockedPackage: String) {
    val baseUrl = store.read().blockScreenUrl
    val intent = if (baseUrl != null) {
      val uri = Uri.parse(baseUrl).buildUpon()
        .appendQueryParameter("pkg", blockedPackage)
        .appendQueryParameter("label", appLabel(blockedPackage))
        .build()
      Intent(Intent.ACTION_VIEW, uri).setPackage(packageName)
    } else {
      packageManager.getLaunchIntentForPackage(packageName) ?: return
    }
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    try {
      startActivity(intent)
    } catch (e: Exception) {
      Log.w(TAG, "Could not open the block screen", e)
    }
  }

  private fun appLabel(pkg: String): String = try {
    packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString()
  } catch (e: Exception) {
    pkg
  }

  companion object {
    private const val TAG = "AppBlocker"
    private const val DEBOUNCE_MS = 1000L
  }
}
