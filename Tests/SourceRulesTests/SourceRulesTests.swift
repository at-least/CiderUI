import Foundation
import Repository
import SourceRules
import Testing

/// The targets of a manifest that a `.library` product holds, by itself or through another target: a site compiles each.
func libraryModules(manifest: String) -> [String] {
  let calls = manifestCalls(in: manifest)
  return targetsHeld(
    by: calls.filter { $0.isProduct && $0.kind == "library" }, among: calls.filter { !$0.isProduct }
  )
}

@Test func theLibraryModulesAreReadFromTheManifest() throws {
  let manifest = try repositoryFile("Package.swift")
  let lists = manifestCalls(in: manifest).filter { $0.kind == "library" }
  #expect(!lists.isEmpty, "read no .library product in Package.swift")
  #expect(
    lists.filter { $0.targetNames(in: "targets").isEmpty }.map(\.name) == [],
    "Package.swift: write the targets of these products as a list of strings, as the source rules read them there"
  )
}

@Test func aTargetALibraryHoldsIsALibraryModuleAndNoOther() {
  let manifest = """
      products: [
        .library(name: "Charts", type: .static, targets: ["Charts"]),
        // .library(name: "Gone", targets: ["Gone"]),
        .plugin(name: "Lint", targets: ["Lint"]),
        .executable(name: "tool", targets: ["tool"]),
      ],
      targets: [
        .target(name: "Charts", dependencies: ["Axis", .product(name: "Other", package: "other")]),
        .target(name: "Axis", dependencies: [.target(name: "Base")]),
        .target(name: "Base"),
        .target(name: "Rules"),
        .plugin(name: "Lint", capability: .buildTool(), dependencies: ["Rules"]),
        .executableTarget(name: "tool", dependencies: ["Base"]),
        .testTarget(name: "ChartsTests", dependencies: ["Charts"]),
      ]
    """
  #expect(libraryModules(manifest: manifest) == ["Charts", "Axis", "Base"])
}

@Test(arguments: libraryModules(manifest: try repositoryFile("Package.swift")))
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
    (
      "init(label: String) {\n guard !label.isEmpty else { return }\n Span(children: [label])\n}",
      "2: label.isEmpty"
    ),
    (
      "let title: String\nif !row.title.isEmpty { Span(children: [row.title]) }",
      "2: row.title.isEmpty"
    ),
    (
      "func f(label: String) { var words: [any Phrasing] = []; if !label.isEmpty { words.append(label) } }",
      "1: label.isEmpty"
    ),
    (
      "init(label: String) { label.isEmpty ? [] : Span(children: [Mark(kind: [1, 2]), label]) }",
      "1: label.isEmpty"
    ),
    (
      "init(label: String?) { if let label, !label.isEmpty { Span(children: [label]) } }",
      "1: label.isEmpty"
    ),
    (
      "struct Row { let title: String? }\nif let title = row.title, !title.isEmpty { P(children: [title]) }",
      "2: title.isEmpty"
    ),
    (
      "init(label: String?) { if label?.isEmpty == false, let label { Span(children: [label]) } }",
      "1: label?.isEmpty"
    ),
    (
      "struct A { init(label: Words) { P(children: [label]) }\ninit(label: String) { if !label.isEmpty { P(children: [label]) } } }",
      "2: label.isEmpty"
    ),
    (
      "struct A { struct Row { let title: String }\ninit(title: Words, rows: [Row]) { rows.map { row in row.title.isEmpty ? [] : P(children: [row.title]) } } }",
      "2: row.title.isEmpty"
    ),
    (
      "struct A { func f(label: String) { if let label = Words(label) { P(children: [label]) } }\nfunc g(label: String) { if !label.isEmpty { P(children: [label]) } } }",
      "2: label.isEmpty"
    ),
    (
      "struct A { let label: String\nvar isShown: P { let words = 1\nif !label.isEmpty { P(children: [label]) } }\nvar other: P { let label = Words(a) } }",
      "3: label.isEmpty"
    ),
    // a source that ends with a binding or a declaration, with no token after it
    (
      "struct Row { let title: String }\nif !title.isEmpty { P(children: [title]) }\nlet x = row.title",
      "2: title.isEmpty"
    ),
    ("if !title.isEmpty { P(children: [title]) }\nlet title: String", "1: title.isEmpty"),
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
    "init(label: String) { if let words = Words(label) { Span(children: [words]) } }",
    "init(value: String) { Input(value: value.isEmpty ? nil : value) }",
    "func f(name: String) -> Int? { name.isEmpty ? nil : counts[name] }",
    "func f(name: String) { if !name.isEmpty { join(a, name, b) } }",
    "func f(name: String) { var names: [String] = []; if !name.isEmpty { names.append(name) } }",
    "func f(name: String) { if !name.isEmpty { P(children: [Code(of: name)]) } }",
    "init(title: [any Phrasing]) { if !title.isEmpty { P(children: title) } }",
    "init(label: String?) { if let label, let words = Words(label) { Span(children: [words]) } }",
    "init(value: String?) { Input(value: value?.isEmpty == true ? nil : value) }",
    "init(title: [any Phrasing]?) { if let title, !title.isEmpty { P(children: title) } }",
    "init(label: String?) { log(label?.isEmpty); if let label = Words(label ?? a) { Span(children: [label]) } }",
    "init(label: String) { log(label.isEmpty); if let label = Words(label) { Span(children: [label]) } }",
    "struct Card { let title: [any Phrasing] }\nstruct Row { let title: String }\nif title.isEmpty { P(children: [title]) }",
    "struct A { let label: Words\n var x: P { P(children: [label]) } }\nstruct B { let label: String\n var y: Bool { label.isEmpty } }",
    "struct A { init(label: String) { Input(value: label.isEmpty ? nil : label) }\nfunc f() { labels.map { label in P(children: [label]) } } }",
    "struct A { init(label: String) { Input(value: label.isEmpty ? nil : label) }\nfunc f() { switch a { case .words(let label): P(children: [label]) } } }",
    "struct Row { let title: String }\nif !title.isEmpty { P(children: [title]) }\nlet title = words",
    "struct Row { let title: String }\nif !title.isEmpty { P(children: [title]) }\nlet title: Words",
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

/// Only root reads a folder that its mode closes: it is given the file, and everyone else the error, neither an empty list.
@Test(arguments: ["", "Closed"])
func aFolderThatMayNotBeReadIsAnErrorAndNoEmptyList(folder: String) throws {
  let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
  let closed = root.appendingPathComponent("Closed")
  try FileManager.default.createDirectory(at: closed, withIntermediateDirectories: true)
  defer { try? FileManager.default.removeItem(at: root) }
  try "let a = 1\n".write(
    to: closed.appendingPathComponent("A.swift"), atomically: true, encoding: .utf8)
  try FileManager.default.setAttributes([.posixPermissions: 0], ofItemAtPath: closed.path)
  let found = Result { try files(under: folder, suffix: ".swift", in: root) }
  try FileManager.default.setAttributes([.posixPermissions: 0o700], ofItemAtPath: closed.path)
  switch found {
  case .success(let paths): #expect(paths == ["Closed/A.swift"])
  case .failure(let error): #expect((error as? CocoaError)?.code == .fileReadNoPermission)
  }
}

@Test func aFolderThatCannotBeAskedForIsNotSaidToBeMissing() {
  let error = #expect(throws: CocoaError.self) {
    try files(under: String(repeating: "n", count: 300), suffix: ".swift")
  }
  #expect(error?.code == .fileReadInvalidFileName, "\(String(describing: error))")
}
