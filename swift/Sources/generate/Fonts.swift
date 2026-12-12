import Foundation
import Repository

let fontsPath = "swift/Sources/CiderFonts/Font.generated.swift"

struct FontFace {
  let name: String
  let bytes: Data
}

func readFonts() throws -> [FontFace] {
  let fonts = repositoryRoot.appending(path: "fonts")
  return try FileManager.default.contentsOfDirectory(atPath: fonts.path)
    .filter { $0.hasSuffix(".woff2") }.sorted()
    .map { name in
      FontFace(name: name, bytes: try Data(contentsOf: fonts.appending(path: name)))
    }
}

func fontsSource(faces: [FontFace]) throws -> String {
  var source = """
    \(generatedHeader(from: "fonts/"))

    extension Font {
      static let faces: [Face] = [

    """
  for face in faces {
    guard !face.name.contains("\""), !face.name.contains("\\") else {
      throw SpecError(
        description:
          "fonts/\(face.name): a face's file name is written into a Swift string literal, which \" and \\ would end or escape: rename the file"
      )
    }
    source += "    Face(name: \"\(face.name)\", base64: \"\(face.bytes.base64EncodedString())\"),\n"
  }
  return source + "  ]\n}\n"
}
