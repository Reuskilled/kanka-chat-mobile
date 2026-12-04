// Kanka iPhone ekran paylaşımı (ReplayKit yayın eklentisi).
// iOS ekran karelerini verir; küçültüp JPEG yapar ve App Group klasöründeki soketten Kanka uygulamasına yollar.
// Uygulama tarafında react-native-webrtc bu soketi dinler (ScreenCapturer) ve kareleri sesli odaya görüntü olarak verir.
import ReplayKit

let kankaAppGroup = "group.com.kanka.chat"

class SampleHandler: RPBroadcastSampleHandler {
  private var connection: SocketConnection?
  private var uploader: SampleUploader?
  private var stopObserver: DarwinObserver?
  private var finished = false

  private var socketPath: String {
    FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: kankaAppGroup)?.appendingPathComponent("rtc_SSFD").path ?? ""
  }

  override func broadcastStarted(withSetupInfo setupInfo: [String: NSObject]?) {
    finished = false
    // Uygulamaya "yayın başladı" de: uygulama soketi açar, biz de bağlanmayı deneriz
    DarwinObserver.post("kanka.yayin.basladi")
    stopObserver = DarwinObserver("kanka.yayin.durdur") { [weak self] in self?.finish("Kanka'da ekran paylaşımını durdurdun.") }
    openConnection(tries: 0)
  }

  private func openConnection(tries: Int) {
    if finished { return }
    if let c = SocketConnection(filePath: socketPath) {
      c.didClose = { [weak self] _ in DispatchQueue.main.async { self?.finish("Kanka'da ekran paylaşımı bitti.") } }
      if c.open() { connection = c; uploader = SampleUploader(connection: c); return }
    }
    // Uygulama soketi biraz geç açabilir: 15 saniye boyunca tekrar dene
    if tries >= 150 { finish("Kanka'ya bağlanılamadı. Önce Kanka'da sesli odaya girip Ekran'a dokun."); return }
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { [weak self] in self?.openConnection(tries: tries + 1) }
  }

  private func finish(_ message: String) {
    if finished { return }
    finished = true
    DarwinObserver.post("kanka.yayin.bitti")
    connection?.close(); connection = nil; uploader = nil
    finishBroadcastWithError(NSError(domain: "KankaYayin", code: 0, userInfo: [NSLocalizedDescriptionKey: message]))
  }

  override func broadcastFinished() {
    finished = true
    DarwinObserver.post("kanka.yayin.bitti")
    connection?.close(); connection = nil; uploader = nil
  }

  override func processSampleBuffer(_ sampleBuffer: CMSampleBuffer, with sampleBufferType: RPSampleBufferType) {
    guard sampleBufferType == .video else { return }
    _ = uploader?.send(sample: sampleBuffer) // meşgulse kare atlanır
  }
}
