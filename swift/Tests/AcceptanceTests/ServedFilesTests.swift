import CiderConsole
import CiderFonts
import CiderIcons
import CiderSite
import Foundation
import Testing

private func fontURLs(in text: String) -> [String] {
  text.components(separatedBy: "url(").dropFirst().map { $0.prefix { $0 != ")" } }
    .filter { $0.hasPrefix("fonts/") }.map(String.init)
}

struct Sheet: Sendable, CustomTestStringConvertible {
  let testDescription: String
  let path: String
  let text: String
}

@Test(arguments: [
  Sheet(testDescription: "the site's", path: SiteStylesheet.path, text: SiteStylesheet.text),
  Sheet(
    testDescription: "the console's", path: ConsoleStylesheet.path, text: ConsoleStylesheet.text),
])
func eachFaceAStylesheetNamesIsAFontServedBesideIt(_ sheet: Sheet) throws {
  let (path, text) = (sheet.path, sheet.text)
  let slash = try #require(path.lastIndex(of: "/"), "a / in the stylesheet's path \(path)")
  let directory = String(path[...slash])
  let served = Set(Font.all.map(\.path))
  let named = fontURLs(in: text)
  #expect(!named.isEmpty)
  for url in named {
    #expect(served.contains(directory + url), "\(url) beside \(path); served: \(served)")
  }
}

@Test func eachFontIsAWholeWOFF2() {
  #expect(Font.all.count == 6)
  for font in Font.all {
    #expect(font.path.hasPrefix("/ciderui/fonts/") && font.path.hasSuffix(".woff2"), "\(font.path)")
    #expect(Array(font.bytes.prefix(4)) == Array("wOF2".utf8), "\(font.path)")
    let woff2HeaderLength = font.bytes[8...11].reduce(0) { $0 << 8 | Int($1) }
    #expect(woff2HeaderLength == font.bytes.count, "\(font.path)")
  }
}

private let fonts = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
  .appending(path: "../../../fonts").standardized

@Test func eachFontServesTheBytesOfItsFile() throws {
  for font in Font.all {
    let file = fonts.appending(path: String(font.path.dropFirst("/ciderui/fonts/".count)))
    #expect(try Data(contentsOf: file) == Data(font.bytes), "\(file.path)")
  }
}

@Test func anIconsClassOfTwoNamesTrapsNamingLucide() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = Lucide.check(class: ["a b"])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"Lucide class: Class "a b": a Class is one class name"#), "stderr: \(stderr)")
}
