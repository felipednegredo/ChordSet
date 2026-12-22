package expo.modules.sharedtext

import android.content.Intent
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Text that another app sent through the Android share menu. */
class SharedTextModule : Module() {
  private var pending: Map<String, String?>? = null

  private fun read(intent: Intent?): Map<String, String?>? {
    if (intent?.action != Intent.ACTION_SEND) return null
    // Reopening the app from "recent apps" repeats the old intent.
    if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return null
    val text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString() ?: return null
    val subject = intent.getStringExtra(Intent.EXTRA_SUBJECT)
    intent.removeExtra(Intent.EXTRA_TEXT)
    return mapOf("text" to text, "subject" to subject)
  }

  override fun definition() = ModuleDefinition {
    Name("SharedText")

    Events("onSharedText")

    // Returns the text once; the next call gives null until something else is shared.
    Function("take") {
      val shared = pending ?: read(appContext.currentActivity?.intent)
      pending = null
      shared
    }

    OnNewIntent { intent ->
      read(intent)?.let {
        pending = it
        sendEvent("onSharedText")
      }
    }
  }
}
