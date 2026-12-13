import CiderConsole
import CiderFonts
import CiderIcons
import CiderSite
import Foundation
import Testing
import TypedHTML

private func fontURLs(in text: String) -> [String] {
  text.components(separatedBy: "url(").dropFirst().map { $0.prefix { $0 != ")" } }
    .filter { $0.hasPrefix("fonts/") }.map(String.init)
}

@Test(arguments: sheets)
func eachFaceAStylesheetNamesIsAFontServedBesideIt(_ sheet: Sheet) throws {
  let path = sheet.path
  let text = String(decoding: try sheet.response(acceptEncoding: nil).body, as: UTF8.self)
  let slash = try #require(path.lastIndex(of: "/"), "a / in the stylesheet's path \(path)")
  let directory = String(path[...slash])
  let served = Set(Font.servedFiles.map(\.path))
  let named = fontURLs(in: text)
  #expect(!named.isEmpty)
  for url in named {
    #expect(served.contains(directory + url), "\(url) beside \(path); served: \(served)")
  }
}

@Test func eachFontIsAWholeWOFF2() {
  for file in Font.servedFiles {
    let bytes = file.response(nil).body
    #expect(file.path.hasPrefix("/ciderui/fonts/"), "\(file.path) is not under /ciderui/fonts/")
    #expect(file.path.hasSuffix(".woff2"), "\(file.path) is not a .woff2")
    let woff2HeaderLength = bytes[8...11].reduce(0) { $0 << 8 | Int($1) }
    #expect(woff2HeaderLength == bytes.count, "\(file.path)")
  }
}

private let fonts = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
  .appending(path: "../../../fonts").standardized

@Test func eachFontServesTheBytesOfItsFile() throws {
  for file in Font.servedFiles {
    let source = fonts.appending(path: String(file.path.dropFirst("/ciderui/fonts/".count)))
    #expect(try Data(contentsOf: source) == Data(file.response(nil).body), "\(source.path)")
  }
}

@Test func readmesRouteSendsEachServedFileAndNoOtherPath() throws {
  #expect(servedFiles.count == 9)
  #expect(Set(servedFiles.map(\.path)).count == 9, "two files of one path")
  for file in servedFiles {
    let sent = try #require(response(path: file.path, acceptEncoding: "gzip"), "\(file.path)")
    let own = file.response("gzip")
    #expect(sent.body == own.body, "\(file.path)")
    #expect(sent.headers.map(\.value) == own.headers.map(\.value), "\(file.path)")
  }
  #expect(response(path: "/ciderui/site.css", acceptEncoding: nil) == nil)
}

@Test func anIconsClassOfTwoNamesIsRefusedNamingLucide() {
  let line = #line + 1
  let part = Lucide.check(class: ["a b"])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "Lucide class: Class: a Class is one class name", value: "a b")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "Lucide class: Class: a Class is one class name", value: "a b")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}
