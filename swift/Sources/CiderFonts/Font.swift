public struct Font: Sendable {
  public let path: String
  public let bytes: [UInt8]
  public static let contentType = "font/woff2"
  /// A day, not for good: a face's path carries no hash.
  public static let cacheControl = "public, max-age=86400"

  /// A face's bytes are base64 in the source: a `[UInt8]` literal of hundreds of thousands of elements is too slow to
  /// type-check.
  init(name: String, base64: String) {
    path = "/ciderui/fonts/" + name
    bytes = Self.decoded(base64)
  }

  static func decoded(_ base64: String) -> [UInt8] {
    var bytes: [UInt8] = []
    bytes.reserveCapacity(base64.utf8.count / 4 * 3)
    var group: UInt32 = 0
    var count = 0
    for codeUnit in base64.utf8 {
      let value: UInt32
      switch codeUnit {
      case UInt8(ascii: "A")...UInt8(ascii: "Z"): value = UInt32(codeUnit - UInt8(ascii: "A"))
      case UInt8(ascii: "a")...UInt8(ascii: "z"): value = UInt32(codeUnit - UInt8(ascii: "a")) + 26
      case UInt8(ascii: "0")...UInt8(ascii: "9"): value = UInt32(codeUnit - UInt8(ascii: "0")) + 52
      case UInt8(ascii: "+"): value = 62
      case UInt8(ascii: "/"): value = 63
      default: continue
      }
      group = group << 6 | value
      count += 1
      if count == 4 {
        bytes += [UInt8(group >> 16), UInt8(group >> 8 & 0xFF), UInt8(group & 0xFF)]
        group = 0
        count = 0
      }
    }
    if count == 3 {
      bytes += [UInt8(group >> 10), UInt8(group >> 2 & 0xFF)]
    } else if count == 2 {
      bytes.append(UInt8(group >> 4))
    }
    return bytes
  }
}
