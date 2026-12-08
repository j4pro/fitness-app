import Foundation
import React
import UIKit
import VisionKit

/// Presents Apple's live barcode scanner and returns the first code it reads.
@objc(GainlyScanner)
class GainlyScanner: NSObject {
  @objc static func requiresMainQueueSetup() -> Bool { false }
  private var delegate: AnyObject?

  @objc(scan:rejecter:)
  func scan(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.main.async {
      guard #available(iOS 16.0, *), DataScannerViewController.isSupported,
        DataScannerViewController.isAvailable
      else {
        resolve(["status": "unsupported"])
        return
      }
      guard let root = RCTPresentedViewController() else {
        resolve(["status": "unsupported"])
        return
      }
      let scanner = DataScannerViewController(
        recognizedDataTypes: [.barcode()],
        qualityLevel: .balanced,
        isHighlightingEnabled: true)
      let d = ScanDelegate { [weak self] code in
        scanner.stopScanning()
        scanner.dismiss(animated: true)
        resolve(code.map { ["status": "ok", "code": $0] } ?? ["status": "cancelled"])
        self?.delegate = nil
      }
      self.delegate = d
      scanner.delegate = d
      let nav = UINavigationController(rootViewController: scanner)
      scanner.navigationItem.title = "Scan a barcode"
      scanner.navigationItem.leftBarButtonItem = UIBarButtonItem(
        systemItem: .cancel, primaryAction: UIAction { _ in d.finish(nil) })
      nav.modalPresentationStyle = .fullScreen
      root.present(nav, animated: true) { try? scanner.startScanning() }
    }
  }
}

@available(iOS 16.0, *)
private class ScanDelegate: NSObject, DataScannerViewControllerDelegate {
  private let done: (String?) -> Void
  private var finished = false
  init(_ done: @escaping (String?) -> Void) { self.done = done }

  func finish(_ code: String?) {
    guard !finished else { return }
    finished = true
    done(code)
  }

  func dataScanner(
    _ dataScanner: DataScannerViewController, didAdd addedItems: [RecognizedItem],
    allItems: [RecognizedItem]
  ) {
    for item in addedItems {
      if case .barcode(let b) = item, let v = b.payloadStringValue {
        finish(v)
        return
      }
    }
  }
}
