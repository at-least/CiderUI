import Foundation
import Repository

@main
enum Generate {
  static func main() throws {
    let lucide = try readLucide(root: repositoryRoot)
    var outputs: [(path: String, text: String, said: String)] = [
      (
        lucidePath, lucide.source,
        "wrote \(lucidePath): \(lucide.icons.count) icons of lucide-static \(lucide.version)"
      )
    ]
    for sheet in stylesheets {
      let css = try repositoryFile(sheet.distPath)
      outputs.append(
        (
          sheet.generatedPath, sheet.source(css: css),
          "wrote \(sheet.generatedPath) from \(sheet.distPath)"
        ))
    }
    outputs.append(
      (
        fontsPath, fontsSource(faces: try readFonts(root: repositoryRoot)),
        "wrote \(fontsPath) from fonts/"
      ))
    for autocomplete in autocompletes {
      outputs.append(
        (
          autocomplete.generatedPath, autocomplete.source,
          "wrote \(autocomplete.generatedPath) from HTML's autofill field names"
        ))
    }
    for refusal in refusals {
      outputs.append(
        (
          refusal.generatedPath,
          try refusal.source(files: readPartFiles(of: refusal.module, root: repositoryRoot)),
          "wrote \(refusal.generatedPath) from \(refusal.sourcesPath)"
        ))
    }
    // Every file is made before any is written, so a refusal leaves the tree as it was.
    for output in outputs {
      try output.text.write(
        toFile: repositoryRoot + "/" + output.path, atomically: true, encoding: .utf8)
      print(output.said)
    }
  }
}

let lucidePath = "swift/Sources/CiderIcons/Lucide.generated.swift"

struct SpecError: Error, Equatable, CustomStringConvertible {
  let description: String
}
