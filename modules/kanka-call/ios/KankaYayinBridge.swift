import Foundation

// Ekran paylaşımı eklentisi (KankaYayin) ile Darwin bildirimleri üzerinden konuşur
final class KankaDarwin {
  private let name: String
  private let block: () -> Void
  static func post(_ name: String) {
    CFNotificationCenterPostNotification(CFNotificationCenterGetDarwinNotifyCenter(), CFNotificationName(name as CFString), nil, nil, true)
  }
  init(_ name: String, _ block: @escaping () -> Void) {
    self.name = name; self.block = block
    CFNotificationCenterAddObserver(CFNotificationCenterGetDarwinNotifyCenter(), Unmanaged.passUnretained(self).toOpaque(), { _, observer, _, _, _ in
      guard let observer else { return }
      let me = Unmanaged<KankaDarwin>.fromOpaque(observer).takeUnretainedValue()
      DispatchQueue.main.async { me.block() }
    }, name as CFString, nil, .deliverImmediately)
  }
  deinit {
    CFNotificationCenterRemoveObserver(CFNotificationCenterGetDarwinNotifyCenter(), Unmanaged.passUnretained(self).toOpaque(), CFNotificationName(name as CFString), nil)
  }
}

enum KankaYayin {
  // Eklenti bu derlemede var mı (App Group atanmadıysa CI eklentisiz derler)
  static var available: Bool {
    guard let ext = Bundle.main.object(forInfoDictionaryKey: "RTCScreenSharingExtension") as? String, !ext.isEmpty,
          Bundle.main.object(forInfoDictionaryKey: "RTCAppGroupIdentifier") != nil,
          let plugins = Bundle.main.builtInPlugInsURL else { return false }
    let items = (try? FileManager.default.contentsOfDirectory(at: plugins, includingPropertiesForKeys: nil)) ?? []
    return items.contains { Bundle(url: $0)?.bundleIdentifier == ext }
  }
}
