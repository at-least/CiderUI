import CiderConsole
import CiderSite
import Foundation
import Testing

@Test func theSiteStylesheetIsServedAsCSSKeptForGood() {
  #expect(SiteStylesheet.contentType == "text/css; charset=utf-8")
  #expect(SiteStylesheet.cacheControl == "public, max-age=31536000, immutable")
  #expect(SiteStylesheet.contentEncoding == "gzip")
  #expect(SiteStylesheet.vary == "Accept-Encoding")
}

@Test func theConsoleStylesheetIsServedAsCSSKeptForGood() {
  #expect(ConsoleStylesheet.contentType == "text/css; charset=utf-8")
  #expect(ConsoleStylesheet.cacheControl == "public, max-age=31536000, immutable")
  #expect(ConsoleStylesheet.contentEncoding == "gzip")
  #expect(ConsoleStylesheet.vary == "Accept-Encoding")
}

struct GzipRefused: Error, CustomStringConvertible {
  let status: Int32
  var description: String { "gzip -dc exited \(status): the bytes are no gzip it reads" }
}

private func gunzipped(_ bytes: [UInt8]) throws -> String {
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
  return String(decoding: data, as: UTF8.self)
}

struct Gzipped: Sendable, CustomTestStringConvertible {
  let testDescription: String
  let gzipped: [UInt8]
  let text: String
}

/// Decision 127.
@Test(arguments: [
  Gzipped(
    testDescription: "the site's", gzipped: SiteStylesheet.gzipped, text: SiteStylesheet.text),
  Gzipped(
    testDescription: "the console's", gzipped: ConsoleStylesheet.gzipped,
    text: ConsoleStylesheet.text),
])
func eachStylesheetsGzipIsItsText(_ sheet: Gzipped) throws {
  #expect(try gunzipped(sheet.gzipped) == sheet.text)
  #expect(Array(sheet.gzipped[4..<8]) == [0, 0, 0, 0], "a gzip header's time, bytes 4 to 7")
  #expect(sheet.gzipped.count < sheet.text.utf8.count / 4)
}
