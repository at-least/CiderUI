import CiderFonts
import Testing

@Test func aFontsResponseIsWOFF2KeptForADayWhateverTheRequestAccepts() {
  #expect(Font.servedFiles.count == 6)
  for file in Font.servedFiles {
    for acceptEncoding in [nil, "gzip", "br"] {
      let response = file.response(acceptEncoding)
      #expect(
        response.headers.map { "\($0.name): \($0.value)" } == [
          "Content-Type: font/woff2", "Cache-Control: public, max-age=86400",
        ], "\(file.path)")
      #expect(Array(response.body.prefix(4)) == Array("wOF2".utf8), "\(file.path)")
    }
  }
}
