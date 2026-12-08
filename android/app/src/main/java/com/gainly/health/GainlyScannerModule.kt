package com.gainly.health

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning

/** Google's code scanner (no camera permission needed); returns the first code. */
class GainlyScannerModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx) {
  override fun getName() = "GainlyScanner"

  @ReactMethod
  fun scan(promise: Promise) {
    val activity = ctx.currentActivity
    if (activity == null) {
      promise.resolve(Arguments.createMap().apply { putString("status", "unsupported") })
      return
    }
    val options = GmsBarcodeScannerOptions.Builder()
      .setBarcodeFormats(
        Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8, Barcode.FORMAT_UPC_A, Barcode.FORMAT_UPC_E,
      )
      .build()
    GmsBarcodeScanning.getClient(activity, options).startScan()
      .addOnSuccessListener { b ->
        promise.resolve(Arguments.createMap().apply {
          putString("status", "ok")
          putString("code", b.rawValue)
        })
      }
      .addOnCanceledListener {
        promise.resolve(Arguments.createMap().apply { putString("status", "cancelled") })
      }
      .addOnFailureListener {
        promise.resolve(Arguments.createMap().apply { putString("status", "unsupported") })
      }
  }
}
