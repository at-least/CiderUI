import CiderConsole
import CiderSite
import Foundation
import Testing

typealias ServedFile = (
  path: String,
  response:
    @Sendable (_ acceptEncoding: String?) -> (
      headers: [(name: String, value: String)], body: [UInt8]
    )
)

struct Sheet: Sendable, CustomTestStringConvertible {
  let testDescription: String
  let dist: String
  let path: String
  let servedFiles: [ServedFile]

  /// The response of the set's one file at `path`; `eachSetServesItsStylesheetAloneAtItsPath` judges the files.
  func response(acceptEncoding: String?) throws -> (headers: [String], body: [UInt8]) {
    guard let file = servedFiles.first(where: { $0.path == path }) else {
      throw NoFileAtPath(sheet: testDescription, path: path)
    }
    let response = file.response(acceptEncoding)
    return (response.headers.map { "\($0.name): \($0.value)" }, response.body)
  }
}

struct NoFileAtPath: Error, CustomStringConvertible {
  let sheet: String
  let path: String
  var description: String { "\(sheet) servedFiles hold no file at its path \(path)" }
}

/// Decision 130.
@Test(arguments: sheets)
func eachSetServesItsStylesheetAloneAtItsPath(_ sheet: Sheet) {
  #expect(sheet.servedFiles.map(\.path) == [sheet.path])
}

let sheets = [
  Sheet(
    testDescription: "the site's", dist: "site.css", path: SiteStylesheet.path,
    servedFiles: SiteStylesheet.servedFiles),
  Sheet(
    testDescription: "the console's", dist: "console.css", path: ConsoleStylesheet.path,
    servedFiles: ConsoleStylesheet.servedFiles),
]

private let dist = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
  .appending(path: "../../../dist").standardized

private let plainHeaders = [
  "Content-Type: text/css; charset=utf-8", "Cache-Control: public, max-age=31536000, immutable",
  "Vary: Accept-Encoding",
]

/// Decision 130.
@Test(
  arguments: sheets,
  [
    "gzip", "gzip, br", "br, gzip", "GZip", " gzip ", "br ,\tgzip ; q=0.5", "gzip;q=0.5",
    "gzip;q=0.001", "gzip;q=1", "gzip;q=1.000", "gzip;Q=1", "x-gzip", "*", "*;q=0.1",
    "gzip, *;q=0", "identity;q=0, gzip", "gzip;q=0, x-gzip", "deflate, gzip;q=1.0, *;q=0.5",
    "x-gzip, gzip;q=0", "gzip;level=9",
  ])
func aRequestThatTakesGzipIsSentTheGzipAndToldSo(_ sheet: Sheet, acceptEncoding: String) throws {
  let response = try sheet.response(acceptEncoding: acceptEncoding)
  #expect(response.headers == plainHeaders + ["Content-Encoding: gzip"])
  #expect(Array(response.body.prefix(2)) == [0x1f, 0x8b])
}

/// Decision 130.
@Test(
  arguments: sheets,
  [
    nil, "", "br", "identity", "deflate, br", "gzip;q=0", "gzip;q=0.0", "gzip;q=0.000",
    "gzip ; Q=0", "GZIP;q=0", "gzip;q=0, *", "*;q=0", "x-gzip;q=0", "gzip;q=", "gzip;q=abc",
    "gzip;q=2", "gzip;q=0.5000", "gzip;q", "gzipped", "not-gzip", "br;q=1, gzip;q=0",
    "gzip;q=1.5", "gzip;q=2.5", "gzip;q=.5", "gzip;q=0.5a", "gzip;q=0.\u{665}", "gzip;q=1.0.0",
    "gzip;q = 0", "gzip;level=1;q=0", "*, *;q=0", "*;q=0, *", "gzip, gzip;q=0",
    "gzip;q=0, gzip",
  ])
func aRequestThatTakesNoGzipIsSentThePlainText(_ sheet: Sheet, acceptEncoding: String?) throws {
  let response = try sheet.response(acceptEncoding: acceptEncoding)
  #expect(response.headers == plainHeaders)
  let isDist = try Data(response.body) == Data(contentsOf: dist.appending(path: sheet.dist))
  #expect(isDist, "the plain body is not dist/\(sheet.dist)")
}

struct GzipRefused: Error, CustomStringConvertible {
  let status: Int32
  var description: String { "gzip -dc exited \(status): the bytes are no gzip it reads" }
}

private func gunzipped(_ bytes: [UInt8]) throws -> [UInt8] {
  let file = FileManager.default.temporaryDirectory.appending(
    path: "ciderui-\(UUID().uuidString).gz")
  try Data(bytes).write(to: file)
  defer { try? FileManager.default.removeItem(at: file) }
  let gzip = Process()
  gzip.executableURL = URL(fileURLWithPath: "/usr/bin/env")
  gzip.arguments = ["gzip", "-dc", file.path]
  let output = Pipe()
  gzip.standardOutput = output
  try gzip.run()
  let data = output.fileHandleForReading.readDataToEndOfFile()
  gzip.waitUntilExit()
  guard gzip.terminationStatus == 0 else { throw GzipRefused(status: gzip.terminationStatus) }
  return [UInt8](data)
}

/// Decision 127.
@Test(arguments: sheets)
func eachStylesheetsGzipIsItsPlainBody(_ sheet: Sheet) throws {
  let gzipped = try sheet.response(acceptEncoding: "gzip").body
  let plain = try sheet.response(acceptEncoding: nil).body
  #expect(try gunzipped(gzipped) == plain)
  #expect(Array(gzipped[4..<8]) == [0, 0, 0, 0], "a gzip header's time, bytes 4 to 7")
  #expect(gzipped.count < plain.count / 4)
}
