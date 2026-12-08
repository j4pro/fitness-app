package com.gainly.health

import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.FloorsClimbedRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.TotalCaloriesBurnedRecord
import androidx.health.connect.client.request.AggregateGroupByDurationRequest
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.time.Duration
import java.time.LocalDate
import java.time.ZoneId
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/** Read-only Health Connect access for Move and Burn: one call returns a whole day. */
class GainlyHealthModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx) {

  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

  override fun getName() = "GainlyHealth"

  private fun client() = HealthConnectClient.getOrCreate(ctx)

  @ReactMethod
  fun availability(promise: Promise) {
    val status = HealthConnectClient.getSdkStatus(ctx, PROVIDER)
    promise.resolve(
      when (status) {
        HealthConnectClient.SDK_AVAILABLE -> "available"
        HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "needs-install"
        else -> "unavailable"
      }
    )
  }

  @ReactMethod
  fun requestAccess(promise: Promise) {
    scope.launch {
      try {
        val granted = client().permissionController.getGrantedPermissions()
        if (granted.containsAll(PERMISSIONS)) {
          promise.resolve(true)
          return@launch
        }
        HealthPermissionRequester.request(PERMISSIONS) { promise.resolve(true) }
      } catch (e: Exception) {
        promise.reject("health_access", e.message, e)
      }
    }
  }

  @ReactMethod
  fun getDay(key: String, promise: Promise) {
    scope.launch {
      try {
        val zone = ZoneId.systemDefault()
        val day = LocalDate.parse(key)
        val start = day.atStartOfDay(zone).toInstant()
        val end = day.plusDays(1).atStartOfDay(zone).toInstant()
        val range = TimeRangeFilter.between(start, end)
        val c = client()

        val steps = DoubleArray(24)
        val active = DoubleArray(24)
        c.aggregateGroupByDuration(
          AggregateGroupByDurationRequest(
            metrics = setOf(StepsRecord.COUNT_TOTAL, ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL),
            timeRangeFilter = range,
            timeRangeSlicer = Duration.ofHours(1),
          )
        ).forEach { bucket ->
          val h = bucket.startTime.atZone(zone).hour
          if (h in 0..23) {
            steps[h] += (bucket.result[StepsRecord.COUNT_TOTAL] ?: 0L).toDouble()
            active[h] +=
              bucket.result[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories ?: 0.0
          }
        }

        val totals = c.aggregate(
          AggregateRequest(
            metrics = setOf(
              TotalCaloriesBurnedRecord.ENERGY_TOTAL,
              ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL,
              DistanceRecord.DISTANCE_TOTAL,
              FloorsClimbedRecord.FLOORS_CLIMBED_TOTAL,
              ExerciseSessionRecord.EXERCISE_DURATION_TOTAL,
            ),
            timeRangeFilter = range,
          )
        )
        val totalKcal = totals[TotalCaloriesBurnedRecord.ENERGY_TOTAL]?.inKilocalories ?: 0.0
        val activeKcal = totals[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories ?: 0.0

        val out = Arguments.createMap()
        out.putArray("steps", Arguments.fromArray(steps))
        out.putArray("activeKcal", Arguments.fromArray(active))
        out.putDouble("restingKcal", (totalKcal - activeKcal).coerceAtLeast(0.0))
        out.putDouble("distanceM", totals[DistanceRecord.DISTANCE_TOTAL]?.inMeters ?: 0.0)
        out.putDouble("floors", totals[FloorsClimbedRecord.FLOORS_CLIMBED_TOTAL] ?: 0.0)
        out.putDouble(
          "activeMin",
          (totals[ExerciseSessionRecord.EXERCISE_DURATION_TOTAL]?.toMinutes() ?: 0L).toDouble(),
        )
        promise.resolve(out)
      } catch (e: Exception) {
        promise.reject("health_read", e.message, e)
      }
    }
  }

  companion object {
    const val PROVIDER = "com.google.android.apps.healthdata"
    val PERMISSIONS = setOf(
      HealthPermission.getReadPermission(StepsRecord::class),
      HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
      HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class),
      HealthPermission.getReadPermission(DistanceRecord::class),
      HealthPermission.getReadPermission(FloorsClimbedRecord::class),
      HealthPermission.getReadPermission(ExerciseSessionRecord::class),
    )
  }
}
