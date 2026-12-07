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
