import Foundation
import ReplayKit
import CoreImage

// Bir kareyi HTTP benzeri başlıklarla (Content-Length, Buffer-Width/Height/Orientation) paketleyip sokete parça parça yazar.
// Biçim react-native-webrtc'nin ScreenCapturer.m'deki okuyucusuyla aynı olmalı.
final class SampleUploader {
  private static let imageContext = CIContext(options: nil)
  private let lock = NSLock()
  private var ready = false
  private var data: Data?
  private var index = 0
  private let connection: SocketConnection
  private let queue = DispatchQueue(label: "com.kanka.yayin.uploader")

  init(connection: SocketConnection) {
    self.connection = connection
    connection.streamHasSpaceAvailable = { [weak self] in
      self?.queue.async { guard let self else { return }; let busy = self.sendChunk(); self.setReady(!busy) }
    }
  }

  private func setReady(_ v: Bool) { lock.lock(); ready = v; lock.unlock() }

  func send(sample: CMSampleBuffer) -> Bool {
    lock.lock(); if !ready { lock.unlock(); return false }; ready = false; lock.unlock()
    queue.async { [weak self] in
      guard let self else { return }
      self.data = self.prepare(sample); self.index = 0
      if self.data == nil { self.setReady(true); return }
      _ = self.sendChunk()
    }
    return true
  }

  // true: gönderilecek veri vardı (bitene kadar meşgul)
  @discardableResult private func sendChunk() -> Bool {
    guard let d = data else { return false }
    let left = d.count - index
    let len = min(left, 10 * 1024)
    let written = d.withUnsafeBytes { raw -> Int in
      guard let base = raw.bindMemory(to: UInt8.self).baseAddress else { return 0 }
      return connection.write(base + index, length: len)
    }
    if written > 0 { index += written; if index >= d.count { data = nil; index = 0 } }
    return true
  }

  private func prepare(_ sample: CMSampleBuffer) -> Data? {
    guard let pixels = CMSampleBufferGetImageBuffer(sample) else { return nil }
    CVPixelBufferLockBaseAddress(pixels, .readOnly)
    defer { CVPixelBufferUnlockBaseAddress(pixels, .readOnly) }
    let scale: CGFloat = 0.5
    let w = Int(CGFloat(CVPixelBufferGetWidth(pixels)) * scale), h = Int(CGFloat(CVPixelBufferGetHeight(pixels)) * scale)
    let image = CIImage(cvPixelBuffer: pixels).transformed(by: CGAffineTransform(scaleX: scale, y: scale))
    guard let space = image.colorSpace ?? CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
    let opts: [CIImageRepresentationOption: Any] = [CIImageRepresentationOption(rawValue: kCGImageDestinationLossyCompressionQuality as String): 0.8]
    guard let jpeg = Self.imageContext.jpegRepresentation(of: image, colorSpace: space, options: opts) else { return nil }
    let orientation = (CMGetAttachment(sample, key: RPVideoSampleOrientationKey as CFString, attachmentModeOut: nil) as? NSNumber)?.uint32Value ?? 1
    let msg = CFHTTPMessageCreateResponse(nil, 200, nil, kCFHTTPVersion1_1).takeRetainedValue()
    CFHTTPMessageSetHeaderFieldValue(msg, "Content-Length" as CFString, String(jpeg.count) as CFString)
    CFHTTPMessageSetHeaderFieldValue(msg, "Buffer-Width" as CFString, String(w) as CFString)
    CFHTTPMessageSetHeaderFieldValue(msg, "Buffer-Height" as CFString, String(h) as CFString)
    CFHTTPMessageSetHeaderFieldValue(msg, "Buffer-Orientation" as CFString, String(orientation) as CFString)
    CFHTTPMessageSetBody(msg, jpeg as CFData)
    return CFHTTPMessageCopySerializedMessage(msg)?.takeRetainedValue() as Data?
  }
}
