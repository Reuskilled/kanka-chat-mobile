import ExpoModulesCore
import UIKit

// JS tarafı: olaylar kuyrukta bekler, "changed" gelince takeEvents ile alınır (uygulama soğuk açılınca da kaybolmasın)
public class KankaCallModule: Module {
  public func definition() -> ModuleDefinition {
    Name("KankaCall")
    Events("changed")

    OnCreate {
      KankaCallManager.shared.start()
      KankaCallManager.shared.notify = { [weak self] in self?.sendEvent("changed", [:]) }
    }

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
