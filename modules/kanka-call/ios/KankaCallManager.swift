import Foundation
import UIKit
import PushKit
import CallKit
import AVFoundation

// Gelen arama: sunucu VoIP bildirimi gönderir (kanka-chat server.js apnsSend, voip). Apple kuralı: her VoIP bildirimi
// hemen CallKit'e arama olarak bildirilmeli, yoksa uygulama kapatılır. Bu yüzden ekran burada, JS beklenmeden açılır.
final class KankaCallManager: NSObject, PKPushRegistryDelegate, CXProviderDelegate {
  static let shared = KankaCallManager()

  private var registry: PKPushRegistry?
  private let provider: CXProvider
  private let controller = CXCallController()
  private(set) var token: String?
  private var calls: [UUID: [String: Any]] = [:] // ch, from, title, video, state (ringing / answered)
  private var timers: [UUID: Timer] = [:]
  private var queue: [[String: Any]] = []
  var notify: (() -> Void)?

  override init() {
    let cfg = CXProviderConfiguration()
    cfg.supportsVideo = true
    cfg.maximumCallGroups = 1
    cfg.maximumCallsPerCallGroup = 1
    cfg.supportedHandleTypes = [.generic]
    cfg.includesCallsInRecents = false
    provider = CXProvider(configuration: cfg)
    super.init()
    provider.setDelegate(self, queue: nil)
  }

  func start() {
    if registry != nil { return }
    let r = PKPushRegistry(queue: .main)
    r.delegate = self
    r.desiredPushTypes = [.voIP]
    registry = r
  }

  // ---- JS köprüsü ----
  private func emit(_ type: String, _ info: [String: Any] = [:]) {
    var e = info; e["type"] = type
    queue.append(e)
    if queue.count > 40 { queue.removeFirst(queue.count - 40) }
    notify?()
  }
  func takeEvents() -> [[String: Any]] { let q = queue; queue = []; return q }
  func ringingCalls() -> [[String: Any]] {
    calls.compactMap { el -> [String: Any]? in (el.value["state"] as? String) == "ringing" ? info(el.key, el.value) : nil }
  }
  private func info(_ uuid: UUID, _ c: [String: Any]) -> [String: Any] {
    ["uuid": uuid.uuidString, "ch": c["ch"] ?? "", "from": c["from"] ?? "", "title": c["title"] ?? "", "video": c["video"] ?? false]
  }
  private func uuidFor(ch: String) -> UUID? { calls.first { ($0.value["ch"] as? String) == ch }?.key }

  // reason: local (kullanıcı uygulamadan kapattı), remote (arayan kapattı), elsewhere (başka cihazda açıldı), failed
  func endCall(ch: String, reason: String) {
    guard let uuid = uuidFor(ch: ch) else { return }
    if reason == "local" {
      controller.request(CXTransaction(action: CXEndCallAction(call: uuid))) { _ in }
      return
    }
    let r: CXCallEndedReason = reason == "remote" ? .remoteEnded : reason == "elsewhere" ? .answeredElsewhere : reason == "unanswered" ? .unanswered : .failed
    provider.reportCall(with: uuid, endedAt: nil, reason: r)
    forget(uuid)
  }
  func setMuted(ch: String, muted: Bool) {
    guard let uuid = uuidFor(ch: ch) else { return }
    controller.request(CXTransaction(action: CXSetMutedCallAction(call: uuid, muted: muted))) { _ in }
  }
  private func forget(_ uuid: UUID) {
    timers[uuid]?.invalidate(); timers[uuid] = nil
    calls[uuid] = nil
  }

  // ---- PushKit ----
  func pushRegistry(_ registry: PKPushRegistry, didUpdate pushCredentials: PKPushCredentials, for type: PKPushType) {
    let t = pushCredentials.token.map { String(format: "%02x", $0) }.joined()
    token = t
    emit("token", ["token": t])
  }

  func pushRegistry(_ registry: PKPushRegistry, didInvalidatePushTokenFor type: PKPushType) {
    token = nil
    emit("token", ["token": ""])
  }

  func pushRegistry(_ registry: PKPushRegistry, didReceiveIncomingPushWith payload: PKPushPayload, for type: PKPushType, completion: @escaping () -> Void) {
    let k = payload.dictionaryPayload["k"] as? [String: Any] ?? [:]
    let ch = k["ch"] as? String ?? ""
    let from = k["from"] as? String ?? ""
    let title = (k["title"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? (from.isEmpty ? "Kanka Chat" : from)
    let video = (k["video"] as? String) == "1"

    let existing = ch.isEmpty ? nil : uuidFor(ch: ch) // aynı arama için ikinci bildirim: yeni ekran açma
    let uuid = existing ?? UUID()
    let upd = CXCallUpdate()
    upd.remoteHandle = CXHandle(type: .generic, value: from.isEmpty ? title : from)
    upd.localizedCallerName = title
    upd.hasVideo = video
    upd.supportsHolding = false
    upd.supportsGrouping = false
    upd.supportsUngrouping = false
    upd.supportsDTMF = false
    if existing == nil { calls[uuid] = ["ch": ch, "from": from, "title": title, "video": video, "state": "ringing"] }

    provider.reportNewIncomingCall(with: uuid, update: upd) { [weak self] err in
      guard let self = self else { completion(); return }
      if existing == nil {
        if err != nil || ch.isEmpty {
          self.forget(uuid)
          if err == nil { self.provider.reportCall(with: uuid, endedAt: nil, reason: .failed) }
        } else {
          // 45 sn içinde açılmazsa cevapsız
          self.timers[uuid] = Timer.scheduledTimer(withTimeInterval: 45, repeats: false) { [weak self] _ in
            guard let self = self, (self.calls[uuid]?["state"] as? String) == "ringing" else { return }
            self.provider.reportCall(with: uuid, endedAt: nil, reason: .unanswered)
            self.forget(uuid)
          }
          self.emit("incoming", self.info(uuid, self.calls[uuid] ?? [:]))
        }
      }
      completion()
    }
  }

  // ---- CallKit ----
  func providerDidReset(_ provider: CXProvider) {
    for t in timers.values { t.invalidate() }
    timers = [:]
    let all = calls; calls = [:]
    for (uuid, c) in all { emit("end", info(uuid, c)) }
  }

  func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
    guard var c = calls[action.callUUID] else { action.fail(); return }
    timers[action.callUUID]?.invalidate(); timers[action.callUUID] = nil
    c["state"] = "answered"; calls[action.callUUID] = c
    let s = AVAudioSession.sharedInstance()
    try? s.setCategory(.playAndRecord, mode: .voiceChat, options: [.allowBluetooth, .allowBluetoothA2DP])
    action.fulfill()
    emit("answer", info(action.callUUID, c))
  }

  func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
    let uuid = action.callUUID
    if let c = calls[uuid] {
      let answered = (c["state"] as? String) == "answered"
      forget(uuid)
      emit(answered ? "end" : "decline", info(uuid, c))
    }
    action.fulfill()
  }

  func provider(_ provider: CXProvider, perform action: CXSetMutedCallAction) {
    if let c = calls[action.callUUID] {
      var e = info(action.callUUID, c); e["muted"] = action.isMuted
      emit("mute", e)
    }
    action.fulfill()
  }

  func provider(_ provider: CXProvider, perform action: CXSetHeldCallAction) { action.fail() }

  // WebRTC'nin ses oturumuna CallKit'in açtığı oturumu haber ver (react-native-webrtc'nin RTCAudioSession sınıfı)
  func provider(_ provider: CXProvider, didActivate audioSession: AVAudioSession) { rtc("audioSessionDidActivate:", audioSession) }
  func provider(_ provider: CXProvider, didDeactivate audioSession: AVAudioSession) { rtc("audioSessionDidDeactivate:", audioSession) }
  private func rtc(_ name: String, _ s: AVAudioSession) {
    guard let cls = NSClassFromString("RTCAudioSession") as? NSObject.Type else { return }
    let shared = NSSelectorFromString("sharedInstance")
    guard cls.responds(to: shared), let inst = cls.perform(shared)?.takeUnretainedValue() as? NSObject else { return }
    let sel = NSSelectorFromString(name)
    if inst.responds(to: sel) { _ = inst.perform(sel, with: s) }
  }
}
