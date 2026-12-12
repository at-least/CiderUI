import CiderSite
import Foundation
import Repository
import Testing

@testable import generate

@Test func theSiteStylesheetIsWhatTheGeneratorWritesNow() throws {
  let sheet = try #require(stylesheets.first { $0.set == "site" })
  let css = try repositoryFile(sheet.distPath)
  let got = try repositoryFile(sheet.generatedPath)
  // a Bool, so a failure prints the fix and not both stylesheets
  let isFresh = got == sheet.source(css: css)
  #expect(isFresh, "\(sheet.generatedPath) is not \(sheet.distPath): run swift run generate")
}

private let siteSheet = Stylesheet(set: "site", module: "CiderSite", type: "SiteStylesheet")

@Test(arguments: [("a{}", "#"), ("a\"##b\\#c", "###"), (##"a\#b"##, "##")])
func aStylesheetsDelimiterOutgrowsEveryHashRunInIt(css: String, hashes: String) {
  let source = siteSheet.source(css: css)
  #expect(source.contains("plain = Array(\n    \(hashes)\"\"\"\n"))
  #expect(source.hasSuffix("\n\"\"\"\(hashes).utf8)\n}\n"))
}

@Test func aStylesheetsPathCarriesItsTextsHash() {
  #expect(siteSheet.source(css: "a{}").contains(#"path = "/ciderui/site.e73eac19055c18d8.css""#))
}

@Test func aStylesheetsGzippedLiteralIsItsTextGzipped() {
  #expect(siteSheet.source(css: "a{}").contains("[\n\(byteRows(gzip("a{}")))\n"))
}

@Test func theBytesAreWrittenSixteenToALineInTwoHexDigits() {
  #expect(
    byteRows(Array(0...16)) == """
          0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f,
          0x10,
      """)
}

@Test(arguments: [
  ("", "cbf29ce484222325"), ("a", "af63dc4c8601ec8c"), ("10", "07f89207b4ba08a4"),
])
func theHashIsFNV1a64InSixteenDigits(text: String, hash: String) {
  #expect(fnv1a(text) == hash)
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

/// Decision 127. The system's gzip decodes: bytes kept from one run could not say that another program reads them.
@Test(arguments: [
  "", "a", String(repeating: "ab", count: 40_000),
  (0..<3_000).map { "\($0 * 7919 % 40_009)é→" }.joined(separator: ";"),
  "abcdefghijklmnopqrstuvwxyz" + String(repeating: "-", count: 33_000)
    + "abcdefghijklmnopqrstuvwxyz",
])
func theGzipIsTheText(_ text: String) throws {
  #expect(try gunzipped(gzip(text)) == text)
}

@Test func theGzipHeaderNamesNoTimeNoFileAndNoSystem() {
  #expect(Array(gzip("a").prefix(10)) == [0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 255])
}
