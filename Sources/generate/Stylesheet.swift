import Foundation

struct Stylesheet {
  let set: String
  let module: String
  let type: String

  var distPath: String { "dist/\(set).css" }
  var generatedPath: String { "Sources/\(module)/\(type).generated.swift" }

  func source(css: String) -> String {
    // A raw string's delimiter is closed by `"` and an escape opened by `\`, each followed by as many `#`. By scalars, as
    // the compiler reads them: a `#` with a combining mark after it is another `Character`.
    let scalars = css.unicodeScalars
    var hashes = "#"
    while scalars.contains(("\"" + hashes).unicodeScalars)
      || scalars.contains(("\\" + hashes).unicodeScalars)
    {
      hashes += "#"
    }
    return servedTextSource(
      type: type, from: distPath,
      doc:
        "Decision 130: the set's page links `path`, and a site's route sends each of `servedFiles`.",
      path: "public static let path = \"/ciderui/\(set).\(fnv1a(css)).css\"",
      contentType: "text/css; charset=utf-8", text: css)
        + """
          static let plain = Array(
            \(hashes)\"\"\"

        """ + css + "\n\"\"\"\(hashes).utf8)\n}\n"
  }
}

/// Decision 130: a served text's type, from its header to its gzip; the caller writes its `plain` and the closing brace.
/// Its loose members have no spelling, each naming `servedFiles`.
func servedTextSource(
  type: String, from distPath: String, doc: String, path: String, contentType: String,
  text: String
) -> String {
  let served = "a route sends file.response(acceptEncoding)"
  let header =
    "a response carries its headers: \(served).headers of each file in \(type).servedFiles"
  let body =
    "a response carries its body, gzip or plain by the request's Accept-Encoding: \(served).body of each file in \(type).servedFiles"
  let refusals = [
    ("contentType", "String", header), ("cacheControl", "String", header),
    ("contentEncoding", "String", header), ("vary", "String", header),
    ("gzipped", "[UInt8]", body), ("text", "String", body),
  ].map { name, type, message in
    """
      @available(*, unavailable, message: "\(message)")
      public static var \(name): \(type) { fatalError("unavailable") }

    """
  }.joined()
  return """
    \(generatedHeader(from: distPath))

    import CiderKit

    /// \(doc)
    public enum \(type): Sendable {
      \(path)
      /// `response` takes the request's Accept-Encoding header, nil where it has none: every header to send, in order, and the body.
      public static let servedFiles:
        [(
          path: String,
          response: @Sendable (_ acceptEncoding: String?) -> (
            headers: [(name: String, value: String)], body: [UInt8]
          )
        )] = [
          (
            path,
            {
              textResponse(
                contentType: "\(contentType)", acceptEncoding: $0, plain: plain, gzip: gzip)
            }
          )
        ]
    \(refusals)  static let gzip: [UInt8] = [
    \(byteRows(gzip(text)))
      ]

    """
}

let stylesheets = [
  Stylesheet(set: "site", module: "CiderSite", type: "SiteStylesheet"),
  Stylesheet(set: "console", module: "CiderConsole", type: "ConsoleStylesheet"),
]

func byteRows(_ bytes: [UInt8]) -> String {
  stride(from: 0, to: bytes.count, by: 16).map { start in
    "    "
      + bytes[start..<min(start + 16, bytes.count)].map { byte in
        let digits = String(byte, radix: 16)
        return "0x" + (digits.count == 1 ? "0" : "") + digits + ","
      }.joined(separator: " ")
  }.joined(separator: "\n")
}

/// FNV-1a: a name that changes with the text, from the standard library alone.
func fnv1a(_ text: String) -> String {
  var hash: UInt64 = 0xcbf2_9ce4_8422_2325
  for byte in text.utf8 {
    hash = (hash ^ UInt64(byte)) &* 0x100_0000_01b3
  }
  let digits = String(hash, radix: 16)
  return String(repeating: "0", count: 16 - digits.count) + digits
}
