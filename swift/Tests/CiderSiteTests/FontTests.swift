import Foundation
import Repository
import Testing

@testable import CiderFonts
@testable import generate

@Test func theFontsAreWhatTheGeneratorWritesNow() throws {
  let got = try repositoryFile(fontsPath)
  // a Bool, so a failure prints the fix and not both sources
  let isFresh = try got == fontsSource(faces: readFonts(root: repositoryRoot))
  #expect(isFresh, "\(fontsPath) is not fonts/: run swift run generate")
}

@Test(arguments: [
  ("YWJj", [0x61, 0x62, 0x63]), ("YQ==", [0x61]), ("YWI=", [0x61, 0x62]), ("+/8=", [0xfb, 0xff]),
])
func aFacesBase64IsDecodedToItsBytes(base64: String, bytes: [UInt8]) {
  #expect(Face.decoded(base64) == bytes)
}

@Test(arguments: Font.faces.map(\.path))
func eachFaceDecodesToItsFileInFonts(path: String) throws {
  let font = try #require(Font.faces.first { $0.path == path })
  let name = URL(fileURLWithPath: font.path).lastPathComponent
  let file = try Data(contentsOf: URL(fileURLWithPath: repositoryRoot + "/fonts/" + name))
  // a Bool, so a failure names the face and not both files' bytes
  let isFile = font.bytes == [UInt8](file)
  #expect(isFile, "\(font.path) is not its file in fonts/ as the library decodes it")
}

@Test func theFontsAreEveryFontTheStylesheetsName() throws {
  var named: Set<String> = []
  for sheet in stylesheets {
    let css = try repositoryFile(sheet.distPath)
    for match in css.matches(of: /url\(["']?fonts\/([^)"']+)["']?\)/) {
      named.insert("/ciderui/fonts/" + match.output.1)
    }
  }
  #expect(Set(Font.faces.map(\.path)) == named)
  #expect(Font.faces.count == named.count, "a font is listed twice")
}
