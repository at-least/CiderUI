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

@Test func noTokensTextIsComparedWithAStringLiteral() throws {
  var findings: [String] = []
  for folder in ["Sources", "Tests"] {
    for path in try files(under: folder, suffix: ".swift") {
      findings += textComparisons(in: try repositoryFile(path)).map { "\(path):\($0)" }
    }
  }
  #expect(findings == [], "\(findings.joined(separator: "\n"))")
}

@Test(arguments: [
  (#"if token.text == "{" { depth += 1 }"#, "token"),
  (#"if "func" != tokens[at + 1].text {}"#, "tokens[at+1]"),
  (#"while nextToken?.text != "word" {}"#, "nextToken"),
  (#"if initTokens[places[at]].text.hasPrefix("@") {}"#, "initTokens[places[at]]"),
  (#"if tokens[f(at)].text.contains("cui-") {}"#, "tokens[f(at)]"),
  (#"if ["let", kept, "var"].contains(tokens[at].text) {}"#, "tokens[at]"),
  ("switch token.text {\ncase mark: f(\"{\")\ndefault: c\n}", "token"),
  (#"if other.kind == .word && token.text == "actor" {}"#, "token"),
  (#"if token.kind == .word || token.text == "{" {}"#, "token"),
  (#"if token.text == "{" || token.kind == .word {}"#, "token"),
])
func aPlantedComparisonOfATokensTextIsRefused(line: String, token: String) {
  #expect(
    textComparisons(in: "import SourceRules\n" + line).map(\.description) == [
      "2: \(token).text compared with a string literal: a string literal of that text passes for it: compare \(token).code, which is \"\" for a string or a regex, or ask \(token).kind in the same condition"
    ])
}

/// The last four have no `code` and no `kind`: an element of `literalSegments()`, a file, a string the kit writes.
@Test(arguments: [
  #"if token.kind == .string && token.text == "AcceptanceTests" {}"#,
  "guard tokens[at].kind == .word,\n  tokens[at].text == \"import\" else { return }",
  #"if token.text == "{", token.kind == .string {}"#,
  #"if token.code == "{" {}"#,
  "words.insert(token.text)",
  #"let line = "token.text == \"{\"""#,
  #"for segment in token.literalSegments() where segment.text.hasPrefix("--") {}"#,
  #"if tokens[at].literalSegments()[0].text == "--" {}"#,
  #"if file.text.hasPrefix("@") {}"#,
  #"if string.text != "cui-" {}"#,
])
func aTextThatNoLiteralPassesForOrOfNoTokenIsNotRefused(line: String) {
  #expect(textComparisons(in: "import SourceRules\n" + line).map(\.description) == [])
}

@Test func theTextOfAFileThatReadsNoTokenIsNotJudged() {
  #expect(textComparisons(in: #"if token.text == "in" {}"#).map(\.description) == [])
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
