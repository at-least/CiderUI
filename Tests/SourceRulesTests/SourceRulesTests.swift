import Foundation
import Repository
import SourceRules
import Testing

let libraryModules = ["CiderKit", "CiderSite", "CiderConsole", "CiderIcons", "CiderFonts"]

@Test(arguments: libraryModules)
func theLibraryBreaksNoSourceRule(module: String) throws {
  let paths = try files(under: "Sources/\(module)", suffix: ".swift")
  #expect(!paths.isEmpty, "no Swift file in Sources/\(module)")
  var findings: [String] = []
  for path in paths {
    // a stylesheet generated from dist/ is the CSS that defines the kit's classes, not a part naming one
    let isStylesheet = path.hasSuffix("Stylesheet.generated.swift")
    let mayNameKit = path == "Sources/\(module)/Kit.swift" || isStylesheet
    findings += libraryFindings(in: try repositoryFile(path), isKitFile: mayNameKit).map {
      "\(path):\($0)"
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

@Test func noTokensTextIsComparedWithAMarkOrAKeyword() throws {
  var findings: [String] = []
  for folder in ["Sources", "Tests"] {
    for path in try files(under: folder, suffix: ".swift") {
      findings += textComparisons(in: try repositoryFile(path)).map { "\(path):\($0)" }
    }
  }
  #expect(findings == [], "\(findings.joined(separator: "\n"))")
}

@Test(arguments: [
  (#"if token.text == "{" { depth += 1 }"#, [#"token.text compared with "{""#]),
  (#"if "func" != tokens[at + 1].text {}"#, [#"tokens[at+1].text compared with "func""#]),
  (#"while given?.text != "->" {}"#, [#"given.text compared with "->""#]),
  (#"if tokens[f(at)].text.hasPrefix("@") {}"#, [#"tokens[f(at)].text compared with "@""#]),
  (
    #"if ["let", "a", "var"].contains(tokens[at].text) {}"#,
    [#"tokens[at].text compared with "let""#, #"tokens[at].text compared with "var""#]
  ),
  (
    "let access: Set<String> = [\"public\"]\nif access.contains(token.text) {}",
    [#"token.text compared with "public""#]
  ),
  (
    "switch token.text {\ncase \"}\", \"word\": f(\"{\")\ncase \"if\" where a: b\ndefault: c\n}",
    [#"token.text compared with "}""#, #"token.text compared with "if""#]
  ),
  (
    "let text = tokens[at].text\nif text == \")\" {}",
    [#"tokens[at].text compared with ")""#]
  ),
  (
    #"if other.kind == .word && token.text == "actor" {}"#, [#"token.text compared with "actor""#]
  ),
])
func aPlantedComparisonOfATokensTextIsRefused(line: String, want: [String]) {
  #expect(textComparisons(in: "import SourceRules\n" + line).map(\.problem) == want)
}

@Test(arguments: [
  #"if token.kind == .string && token.text == "AcceptanceTests" {}"#,
  #"if token.kind == .string && token.text == "{" {}"#,
  "guard tokens[at].kind == .word,\n  tokens[at].text == \"import\" else { return }",
  #"if token.text == "{", token.kind == .string {}"#,
  #"if token.code == "{" {}"#,
  #"if token.text == "AcceptanceTests" || token.text.hasPrefix("cui-") {}"#,
  "{\n  let text = token.text\n}\nif text == \"{\" {}",
  #"let line = "token.text == \"{\"""#,
])
func aComparisonThatNoLiteralPassesForIsNotRefused(line: String) {
  #expect(textComparisons(in: "import SourceRules\n" + line).map(\.description) == [])
}

@Test func theTextOfAFileThatReadsNoTokenIsNotJudged() {
  #expect(textComparisons(in: #"if field.text == "in" {}"#).map(\.description) == [])
}

@Test func theFilesUnderAFolderAreItsSubfoldersTooByTheirPathsInOrder() throws {
  let found = try files(under: "Tests/LintFixture", suffix: ".swift")
  #expect(found.contains("Tests/LintFixture/Package.swift"), "\(found)")
  #expect(found.contains("Tests/LintFixture/Sources/Site/Planted.swift"), "\(found)")
  #expect(found == found.sorted())
}

@Test func aFolderThatIsNotThereIsRefusedByItsName() {
  let error = #expect(throws: (any Error).self) { try files(under: "Sources/Gone", suffix: "") }
  #expect(
    error.map { "\($0)" } == "no folder Sources/Gone in the repository, whose files are read")
}
