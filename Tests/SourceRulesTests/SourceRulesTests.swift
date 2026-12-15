import Foundation
import Repository
import SourceRules
import Testing

let libraryModules = ["CiderKit", "CiderSite", "CiderConsole", "CiderIcons", "CiderFonts"]

@Test(arguments: libraryModules)
func theLibraryBreaksNoSourceRule(module: String) throws {
  let sources = repositoryRoot.appendingPathComponent("Sources/\(module)")
  let files = try FileManager.default.contentsOfDirectory(atPath: sources.path).filter {
    $0.hasSuffix(".swift")
  }
  #expect(!files.isEmpty, "no Swift file in Sources/\(module)")
  var findings: [String] = []
  for file in files.sorted() {
    let source = try String(contentsOf: sources.appendingPathComponent(file), encoding: .utf8)
    // a stylesheet generated from dist/ is the CSS that defines the kit's classes, not a part naming one
    let isStylesheet = file.hasSuffix("Stylesheet.generated.swift")
    let mayNameKit = file == "Kit.swift" || isStylesheet
    findings += libraryFindings(in: source, isKitFile: mayNameKit).map {
      "Sources/\(module)/\(file):\($0)"
    }
  }
  #expect(findings == [])
}

@Test(
  arguments: [
    ("import Foundation", "1: import Foundation"),
    ("public import Foundation", "1: import Foundation"),
    ("let c: Class = \"cui-pill-button\"", "1: a cui- string outside Kit.swift"),
    (
      "let x = Div(class: [\"cui-description-list\", \"wide\"])",
      "1: a cui- string outside Kit.swift"
    ),
    ("let id: ID = \"cui-global-nav-post-\\(place)\"", "1: a cui- string outside Kit.swift"),
    ("let s = #\"<p class=\"cui-x\">\"#", "1: a cui- string outside Kit.swift"),
  ])
func aPlantedLineIsRefused(source: String, want: String) {
  let got = libraryFindings(in: source).map { "\($0.line): \($0.problem)" }
  #expect(got == [want])
}

@Test(
  arguments: [
    "import TypedHTML\nimport CiderKit\nimport CiderIcons",
    "@_spi(Raw) import TypedHTML",
    "public import TypedHTML\npackage import CiderKit",
    "/// writes `cui-pill-button` itself\nlet x = 0",
    "// cui-description-list\nlet x = \"dl\"",
    "let x = Kit.pillButton",
  ])
func aCleanShapeIsNotRefused(source: String) {
  #expect(libraryFindings(in: source).map(\.description) == [])
}

@Test func aCuiStringIsWrittenInKitSwift() {
  #expect(
    libraryFindings(in: "static let btn: Class = \"cui-pill-button\"", isKitFile: true).map(
      \.description)
      == []
  )
}
