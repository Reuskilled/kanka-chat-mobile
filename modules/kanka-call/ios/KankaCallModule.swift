import ExpoModulesCore
import UIKit
import AVFoundation

// Ses yönü: Bluetooth ya da kablolu kulaklık bağlı mı (hoparlör zorlanmasın, ses kulaklığa gitsin)
enum KankaRota {
  static let disPortlar: Set<AVAudioSession.Port> = [.bluetoothHFP, .bluetoothA2DP, .bluetoothLE, .headphones, .headsetMic, .usbAudio, .carAudio]
  static func kulaklik() -> Bool {
    let s = AVAudioSession.sharedInstance()
    if s.currentRoute.outputs.contains(where: { disPortlar.contains($0.portType) }) { return true }
    return (s.availableInputs ?? []).contains(where: { disPortlar.contains($0.portType) })
  }
  static func tur(_ p: AVAudioSession.Port) -> String {
    switch p {
    case .bluetoothHFP, .bluetoothA2DP, .bluetoothLE: return "bt"
    case .carAudio: return "araba"
    case .builtInSpeaker: return "hoparlor"
    case .builtInReceiver, .builtInMic: return "ahize"
    default: return "kablolu"
    }
  }
  // Seçilebilecek ses yolları: dış cihazlar (Bluetooth, kulaklık, araba) + şu an hangisi seçili
  static func liste() -> [String: Any] {
    let s = AVAudioSession.sharedInstance()
    var dis: [[String: Any]] = []
    for i in s.availableInputs ?? [] where disPortlar.contains(i.portType) {
      dis.append(["id": i.uid, "ad": i.portName, "tur": tur(i.portType)])
    }
    let out = s.currentRoute.outputs.first
    if let o = out, disPortlar.contains(o.portType), !dis.contains(where: { ($0["ad"] as? String) == o.portName }) {
      dis.append(["id": "cikis:" + o.uid, "ad": o.portName, "tur": tur(o.portType)])
    }
    var secili = out.map { tur($0.portType) } ?? "hoparlor"
    if secili != "hoparlor" && secili != "ahize", let inp = s.currentRoute.inputs.first, let d = dis.first(where: { ($0["id"] as? String) == inp.uid }) { secili = d["id"] as! String }
    else if secili != "hoparlor" && secili != "ahize", let o = out { secili = dis.first(where: { ($0["ad"] as? String) == o.portName })?["id"] as? String ?? secili }
    return ["dis": dis, "secili": secili]
  }
  // Bluetooth / kulaklık seç (giriş seçilince çıkış da ona geçer); nil: telefonun kendi mikrofonu
  static func sec(_ uid: String?) {
    let s = AVAudioSession.sharedInstance()
    let port = uid.flatMap { u in (s.availableInputs ?? []).first(where: { $0.uid == u }) } ?? (s.availableInputs ?? []).first(where: { $0.portType == .builtInMic })
    try? s.setPreferredInput(port)
  }
}

// JS tarafı: olaylar kuyrukta bekler, "changed" gelince takeEvents ile alınır (uygulama soğuk açılınca da kaybolmasın)
public class KankaCallModule: Module {
  private var yayinObs: [KankaDarwin] = []
  private var rotaObs: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("KankaCall")
    Events("changed", "yayin", "rota")

    OnCreate {
      KankaCallManager.shared.start()
      KankaCallManager.shared.notify = { [weak self] in self?.sendEvent("changed", [:]) }
      self.yayinObs = [
        KankaDarwin("kanka.yayin.basladi") { [weak self] in self?.sendEvent("yayin", ["durum": "basladi"]) },
        KankaDarwin("kanka.yayin.bitti") { [weak self] in self?.sendEvent("yayin", ["durum": "bitti"]) },
      ]
      // Kulaklık takılınca / Bluetooth bağlanınca ya da kopunca JS ses yönünü yeniden seçer
      self.rotaObs = NotificationCenter.default.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main) { [weak self] _ in
        self?.sendEvent("rota", ["kulaklik": KankaRota.kulaklik()])
      }
    }

    Function("kulaklik") { () -> Bool in KankaRota.kulaklik() }
    Function("rotalar") { () -> [String: Any] in KankaRota.liste() }
    Function("rotaSec") { (uid: String?) in KankaRota.sec(uid) }

    // Ekran paylaşımı (iPhone): eklenti var mı, uygulamadan durdur
    Function("yayinVar") { () -> Bool in KankaYayin.available }
    Function("yayinDurdur") { KankaDarwin.post("kanka.yayin.durdur") }

    AsyncFunction("getToken") { () -> String? in
      KankaCallManager.shared.token
    }.runOnQueue(.main)

    AsyncFunction("takeEvents") { () -> [[String: Any]] in
      KankaCallManager.shared.takeEvents()
    }.runOnQueue(.main)

    AsyncFunction("ringing") { () -> [[String: Any]] in
      KankaCallManager.shared.ringingCalls()
    }.runOnQueue(.main)

    AsyncFunction("endCall") { (ch: String, reason: String) in
      KankaCallManager.shared.endCall(ch: ch, reason: reason)
    }.runOnQueue(.main)

    AsyncFunction("setMuted") { (ch: String, muted: Bool) in
      KankaCallManager.shared.setMuted(ch: ch, muted: muted)
    }.runOnQueue(.main)
  }
}

// Uygulama açılır açılmaz VoIP kaydı: kapalıyken gelen arama bildirimi de yakalansın
public class KankaCallAppDelegate: ExpoAppDelegateSubscriber {
  public func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    KankaCallManager.shared.start()
    return true
  }
}
