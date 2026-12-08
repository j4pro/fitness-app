package com.gainly.health

import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.health.connect.client.PermissionController

/**
 * Health Connect's permission screen needs an ActivityResult launcher registered
 * before the activity starts; MainActivity calls [register] in onCreate.
 */
object HealthPermissionRequester {
  private var launcher: ActivityResultLauncher<Set<String>>? = null
  private var pending: (() -> Unit)? = null

  fun register(activity: ComponentActivity) {
    launcher = activity.registerForActivityResult(
      PermissionController.createRequestPermissionResultContract()
    ) {
      pending?.invoke()
      pending = null
    }
  }

  fun request(permissions: Set<String>, done: () -> Unit) {
    val l = launcher
    if (l == null) {
      done()
      return
    }
    pending = done
    android.os.Handler(android.os.Looper.getMainLooper()).post { l.launch(permissions) }
  }
}
