import Foundation
import Repository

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
    // by scalars, as the compiler reads a literal: a quote with a combining mark after it is another Character
    guard !face.name.unicodeScalars.contains(where: { $0 == "\"" || $0 == "\\" }) else {
      throw SpecError(
        description:
          "fonts/\(face.name): a face's file name is written into a Swift string literal, which \" and \\ would end or escape: rename the file"
      )
    }
    source += "    Face(name: \"\(face.name)\", base64: \"\(face.bytes.base64EncodedString())\"),\n"
  }
  return source + "  ]\n}\n"
}
