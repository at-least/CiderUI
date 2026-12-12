import Foundation
import Repository
import SourceRules
import Testing

let libraryModules = ["CiderKit", "CiderSite", "CiderConsole", "CiderIcons", "CiderFonts"]

@Test(arguments: libraryModules)
func theLibraryBreaksNoSourceRule(module: String) throws {
  let sources = repositoryRoot.appendingPathComponent("swift/Sources/\(module)")
  let files = try FileManager.default.contentsOfDirectory(atPath: sources.path).filter {
    $0.hasSuffix(".swift")
  }
  #expect(!files.isEmpty, "no Swift file in swift/Sources/\(module)")
  var findings: [String] = []
  for file in files.sorted() {
    let source = try String(contentsOf: sources.appendingPathComponent(file), encoding: .utf8)
    // a stylesheet generated from dist/ is the CSS that defines the kit's classes, not a part naming one
    let isStylesheet = file.hasSuffix("Stylesheet.generated.swift")
    let mayNameKit = file == "Kit.swift" || isStylesheet
    findings += libraryFindings(in: source, isKitFile: mayNameKit).map {
      "swift/Sources/\(module)/\(file):\($0)"
    }
  }
  #expect(findings == [])
}

@Test(
  arguments: [
    ("import Foundation", "1: import Foundation"),
    ("let c: Class = \"cui-btn\"", "1: a cui- string outside Kit.swift"),
    ("let x = Div(class: [\"cui-dl\", \"wide\"])", "1: a cui- string outside Kit.swift"),
    ("let id: ID = \"cui-globalnav-post-\\(place)\"", "1: a cui- string outside Kit.swift"),
    ("let s = #\"<p class=\"cui-x\">\"#", "1: a cui- string outside Kit.swift"),
    (
      "precondition(ok, \"no\", file: f, line: l)",
      "1: precondition( prints nothing in a release build"
    ),
    ("preconditionFailure(\"no\")", "1: preconditionFailure( prints nothing in a release build"),
    ("assert(ok)", "1: assert( prints nothing in a release build"),
    ("assertionFailure(\"no\")", "1: assertionFailure( prints nothing in a release build"),
    ("Swift.precondition(ok)", "1: precondition( prints nothing in a release build"),
  ])
func aPlantedLineIsRefused(source: String, want: String) {
  let got = libraryFindings(in: source).map { "\($0.line): \($0.problem)" }
  #expect(got == [want])
}

@Test(
  arguments: [
    "import TypedHTML\nimport CiderKit\nimport CiderIcons",
    "@_spi(Raw) import TypedHTML",
    "/// writes `cui-btn` itself\nlet x = 0",
    "// cui-dl\nlet x = \"dl\"",
    "let x = Kit.btn",
    "if !ok { fatalError(message, file: fileID, line: line) }",
    "// precondition(ok)\nlet assertion = 1",
    "let x = rules.precondition(ok)",
  ])
func aCleanShapeIsNotRefused(source: String) {
  #expect(libraryFindings(in: source).map(\.description) == [])
}

@Test func aCuiStringIsWrittenInKitSwift() {
  #expect(
    libraryFindings(in: "static let btn: Class = \"cui-btn\"", isKitFile: true).map(\.description)
      == []
  )
}
