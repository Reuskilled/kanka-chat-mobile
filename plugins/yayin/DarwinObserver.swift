import Foundation

// Uygulama ile eklenti arasında sistem çapında kısa bildirimler (veri taşımaz, sadece "şu oldu")
final class DarwinObserver {
  private let name: String
  private let block: () -> Void

  static func post(_ name: String) {
    CFNotificationCenterPostNotification(CFNotificationCenterGetDarwinNotifyCenter(), CFNotificationName(name as CFString), nil, nil, true)
  }

  init(_ name: String, _ block: @escaping () -> Void) {
    self.name = name; self.block = block
    CFNotificationCenterAddObserver(CFNotificationCenterGetDarwinNotifyCenter(), Unmanaged.passUnretained(self).toOpaque(), { _, observer, _, _, _ in
      guard let observer else { return }
      let me = Unmanaged<DarwinObserver>.fromOpaque(observer).takeUnretainedValue()
      DispatchQueue.main.async { me.block() }
    }, name as CFString, nil, .deliverImmediately)
  }

  deinit {
    CFNotificationCenterRemoveObserver(CFNotificationCenterGetDarwinNotifyCenter(), Unmanaged.passUnretained(self).toOpaque(), CFNotificationName(name as CFString), nil)
  }
}
