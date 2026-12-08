import Foundation
import HealthKit
import React

/// Read-only Apple Health access for Move and Burn: one call returns a whole day.
@objc(GainlyHealth)
class GainlyHealth: NSObject {
  private let store = HKHealthStore()

  @objc static func requiresMainQueueSetup() -> Bool { false }

  private var readTypes: Set<HKObjectType> {
    let ids: [HKQuantityTypeIdentifier] = [
      .stepCount, .activeEnergyBurned, .basalEnergyBurned,
      .distanceWalkingRunning, .flightsClimbed, .appleExerciseTime,
    ]
    return Set(ids.compactMap { HKObjectType.quantityType(forIdentifier: $0) })
  }

  @objc(availability:rejecter:)
  func availability(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    resolve(HKHealthStore.isHealthDataAvailable() ? "available" : "unavailable")
  }

  @objc(requestAccess:rejecter:)
  func requestAccess(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard HKHealthStore.isHealthDataAvailable() else {
      resolve(false)
      return
    }
    store.requestAuthorization(toShare: nil, read: readTypes) { ok, _ in
      resolve(ok)
    }
  }

  @objc(getDay:resolver:rejecter:)
  func getDay(
    _ key: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    let fmt = DateFormatter()
    fmt.calendar = Calendar.current
    fmt.timeZone = TimeZone.current
    fmt.dateFormat = "yyyy-MM-dd"
    guard let start = fmt.date(from: key),
      let end = Calendar.current.date(byAdding: .day, value: 1, to: start)
    else {
      reject("bad_date", "Expected YYYY-MM-DD", nil)
      return
    }

    let group = DispatchGroup()
    let lock = NSLock()
    var result: [String: Any] = [
      "steps": Array(repeating: 0.0, count: 24),
      "activeKcal": Array(repeating: 0.0, count: 24),
      "restingKcal": 0.0, "distanceM": 0.0, "floors": 0.0, "activeMin": 0.0,
    ]
    func set(_ k: String, _ v: Any) {
      lock.lock()
      result[k] = v
      lock.unlock()
    }

    hourly(.stepCount, .count(), start, end, group) { set("steps", $0) }
    hourly(.activeEnergyBurned, .kilocalorie(), start, end, group) { set("activeKcal", $0) }
    total(.basalEnergyBurned, .kilocalorie(), start, end, group) { set("restingKcal", $0) }
    total(.distanceWalkingRunning, .meter(), start, end, group) { set("distanceM", $0) }
    total(.flightsClimbed, .count(), start, end, group) { set("floors", $0) }
    total(.appleExerciseTime, .minute(), start, end, group) { set("activeMin", $0) }

    group.notify(queue: .global()) { resolve(result) }
  }

  private func hourly(
    _ id: HKQuantityTypeIdentifier, _ unit: HKUnit, _ start: Date, _ end: Date,
    _ group: DispatchGroup, _ done: @escaping ([Double]) -> Void
  ) {
    guard let type = HKQuantityType.quantityType(forIdentifier: id) else { return }
    group.enter()
    let q = HKStatisticsCollectionQuery(
      quantityType: type,
      quantitySamplePredicate: HKQuery.predicateForSamples(withStart: start, end: end),
      options: .cumulativeSum,
      anchorDate: start,
      intervalComponents: DateComponents(hour: 1))
    q.initialResultsHandler = { _, stats, _ in
      var out = Array(repeating: 0.0, count: 24)
      stats?.enumerateStatistics(from: start, to: end) { s, _ in
        let h = Calendar.current.component(.hour, from: s.startDate)
        if h >= 0 && h < 24 {
          out[h] += s.sumQuantity()?.doubleValue(for: unit) ?? 0
        }
      }
      done(out)
      group.leave()
    }
    store.execute(q)
  }

  private func total(
    _ id: HKQuantityTypeIdentifier, _ unit: HKUnit, _ start: Date, _ end: Date,
    _ group: DispatchGroup, _ done: @escaping (Double) -> Void
  ) {
    guard let type = HKQuantityType.quantityType(forIdentifier: id) else { return }
    group.enter()
    let q = HKStatisticsQuery(
      quantityType: type,
      quantitySamplePredicate: HKQuery.predicateForSamples(withStart: start, end: end),
      options: .cumulativeSum
    ) { _, s, _ in
      done(s?.sumQuantity()?.doubleValue(for: unit) ?? 0)
      group.leave()
    }
    store.execute(q)
  }
}
