import Foundation

// App Group klasöründeki Unix soketine bağlanan istemci (sunucu tarafı uygulamadaki react-native-webrtc)
final class SocketConnection: NSObject, StreamDelegate {
  var didClose: ((Error?) -> Void)?
  var streamHasSpaceAvailable: (() -> Void)?

  private let path: String
  private var fd: Int32
  private var input: InputStream?
  private var output: OutputStream?
  private var thread: Thread?
  private var closed = false

  init?(filePath: String) {
    path = filePath
    fd = Darwin.socket(AF_UNIX, SOCK_STREAM, 0)
    if fd < 0 { return nil }
    super.init()
  }

  deinit { if input == nil && fd >= 0 { Darwin.close(fd) } }

  func open() -> Bool {
    guard !path.isEmpty, FileManager.default.fileExists(atPath: path) else { return false }
    var addr = sockaddr_un()
    addr.sun_family = sa_family_t(AF_UNIX)
    let maxLen = MemoryLayout.size(ofValue: addr.sun_path)
    guard path.utf8.count < maxLen else { return false }
    withUnsafeMutableBytes(of: &addr.sun_path) { buf in
      path.withCString { src in _ = strncpy(buf.baseAddress!.assumingMemoryBound(to: CChar.self), src, maxLen - 1) }
    }
    let ok = withUnsafePointer(to: &addr) { p in
      p.withMemoryRebound(to: sockaddr.self, capacity: 1) { Darwin.connect(fd, $0, socklen_t(MemoryLayout<sockaddr_un>.size)) }
    }
    guard ok == 0 else { return false }

    var r: Unmanaged<CFReadStream>?, w: Unmanaged<CFWriteStream>?
    CFStreamCreatePairWithSocket(kCFAllocatorDefault, fd, &r, &w)
    input = r?.takeRetainedValue(); output = w?.takeRetainedValue()
    guard let input, let output else { return false }
    input.setProperty(kCFBooleanTrue, forKey: Stream.PropertyKey(kCFStreamPropertyShouldCloseNativeSocket as String))
    output.setProperty(kCFBooleanTrue, forKey: Stream.PropertyKey(kCFStreamPropertyShouldCloseNativeSocket as String))
    input.delegate = self; output.delegate = self
    let t = Thread { [weak self] in
      guard let self else { return }
      self.input?.schedule(in: .current, forMode: .default)
      self.output?.schedule(in: .current, forMode: .default)
      self.input?.open(); self.output?.open()
      while !Thread.current.isCancelled { RunLoop.current.run(mode: .default, before: Date(timeIntervalSinceNow: 0.25)) }
    }
    t.name = "com.kanka.yayin.socket"
    thread = t; t.start()
    return true
  }

  func close() {
    if closed { return }
    closed = true
    thread?.cancel(); thread = nil
    input?.delegate = nil; output?.delegate = nil
    input?.close(); output?.close()
  }

  func write(_ buffer: UnsafePointer<UInt8>, length: Int) -> Int {
    guard !closed, let output, output.hasSpaceAvailable else { return 0 }
    return output.write(buffer, maxLength: length)
  }

  func stream(_ aStream: Stream, handle eventCode: Stream.Event) {
    switch eventCode {
    case .hasBytesAvailable:
      if aStream === input { var b: UInt8 = 0; let n = input?.read(&b, maxLength: 1) ?? 0; if n == 0 && input?.streamStatus == .atEnd { close(); didClose?(nil) } }
    case .hasSpaceAvailable:
      if aStream === output { streamHasSpaceAvailable?() }
    case .endEncountered:
      close(); didClose?(nil)
    case .errorOccurred:
      close(); didClose?(aStream.streamError)
    default: break
    }
  }
}
