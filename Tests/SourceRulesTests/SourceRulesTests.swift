import Foundation
import Repository
import SourceRules
import Testing

/// The targets of a manifest that a `.library` product holds, by itself or through the `dependencies:` of another: a site
/// compiles each. A plugin that one applies, and the tool that plugin runs, are the build's and in no site.
func libraryModules(manifest: String) throws -> [String] {
  let calls = try manifestCalls(in: manifest)
  return try targetsHeld(
    by: calls.filter { $0.isProduct && $0.kind == "library" },
    among: calls.filter { !$0.isProduct }, through: ["dependencies"])
}

@Test func theLibraryModulesAreReadFromTheManifest() throws {
  let modules = try libraryModules(manifest: try repositoryFile("Package.swift"))
  #expect(!modules.isEmpty, "read no target of a .library product in Package.swift")
}

@Test func aTargetALibraryHoldsIsALibraryModuleAndNoOther() throws {
  let manifest = """
    let package = Package(
      products: [
        .library(name: "Charts", type: .static, targets: ["Charts"]),
        // .library(name: "Gone", targets: ["Gone"]),
        .plugin(name: "Lint", targets: ["Lint"]),
        .executable(name: "tool", targets: ["tool"]),
      ],
      targets: [
        .target(name: "Charts", dependencies: ["Axis", .product(name: "Other", package: "other")]),
        .target(name: "Axis", dependencies: [.target(name: "Base")], plugins: ["Draw"]),
        .target(name: "Base"),
        .target(name: "Rules"),
        .plugin(name: "Lint", capability: .buildTool(), dependencies: ["Rules"]),
        .executableTarget(name: "tool", dependencies: ["Base"]),
        .plugin(name: "Draw", capability: .buildTool(), dependencies: ["draw"]),
        .executableTarget(name: "draw", dependencies: ["Rules"]),
        .testTarget(name: "ChartsTests", dependencies: ["Charts"]),
      ]
    )
    """
  #expect(try libraryModules(manifest: manifest) == ["Charts", "Axis", "Base"])
}

@Test func aTargetThatAConstantNamesIsALibraryModuleToo() throws {
  let manifest = """
    let other: Target.Dependency = .product(name: "Other", package: "other")
    let axis: Target.Dependency = "Axis"
    let extra = "Extra"
    let held = ["Charts", extra]
    let below: [Target.Dependency] = [other, axis]
    let package = Package(
      products: [.library(name: "Charts", targets: held)],
      targets: [
        .target(name: "Charts", dependencies: below),
        .target(name: "Axis", dependencies: [other, .byName(name: "Lines")]),
        .target(name: "Lines"),
        .target(name: "Extra"),
      ]
    )
    """
  #expect(try libraryModules(manifest: manifest) == ["Charts", "Extra", "Axis", "Lines"])
}

@Test func aProductAndATargetThatAConstantDeclaresAreRead() throws {
  let manifest = """
    let charts: Product = .library(name: "Charts", targets: ["Charts"])
    let axis: Target = .target(name: "Axis")
    let all: [Target] = [.target(name: "Charts", dependencies: ["Axis"]), axis]
    let package = Package(products: [charts], targets: all)
    """
  #expect(try libraryModules(manifest: manifest) == ["Charts", "Axis"])
  #expect(try manifestCalls(in: manifest).map(\.name) == ["Charts", "Charts", "Axis"])
}

/// Each would leave a target out of what is held, and so out of the rules.
@Test(arguments: [
  (
    #"let package = Package(products: [.library(name: "Charts", targets: ["Charts", extra])])"#,
    "Package.swift:1: extra in the targets: of Charts names no target that is followed: write its name as a string, .target(name: \"…\"), .product(name: \"…\", package: \"…\"), or a constant declared by its own let as one of these"
  ),
  (
    #"let package = Package(products: [.library(name: "Charts", targets: ["Charts", "\(extra)s"])])"#,
    #"Package.swift:1: "\(extra)s"#
  ),
  (
    """
    let package = Package(products: [.library(name: "Charts", targets: ["Charts"])], targets: [
    .target(
      name: "Charts",
      dependencies: ["Axis"] + more)])
    """,
    #"Package.swift:4: ["Axis"]+more, the dependencies: of Charts, is no list that is followed: write one list […], or a constant declared by its own let as one"#
  ),
  (
    "let package = Package(\ntargets: [.target(name: charts)])",
    "Package.swift:2: charts, the name: of a .target, is not read: write the name itself as a string"
  ),
  (
    "let package = Package(\ntargets: [.target(name: \"Charts\")] + more)",
    #"Package.swift:2: [.target(name:"Charts")]+more, the targets: of Package, is no list that is followed: write one list […], or a constant declared by its own let as one"#
  ),
  (
    "let package = Package(\nproducts: [.library(name: \"Charts\", targets: [\"Charts\"]), made()])",
    "Package.swift:2: made() in the products: of Package is no declaration that is followed: write .<kind>(name: \"…\", …), or a constant declared by its own let as one"
  ),
  (
    "let package = Package(name: \"Kit\")\npackage.targets.append(.target(name: \"Charts\"))",
    "Package.swift:2: package begins what stands after Package(…), which is not read: write each product and target in Package's own products: and targets:"
  ),
  (
    "let strict = 1",
    "Package.swift:1: no Package(…) is read: declare the package as let package = Package(…)"
  ),
])
func aManifestThatWouldLeaveATargetOutIsRefused(manifest: String, refusal: String) throws {
  let error = try #require(
    #expect(throws: UnreadManifest.self) { try libraryModules(manifest: manifest) })
  #expect(error.description.hasPrefix(refusal))
}

@Test(arguments: try libraryModules(manifest: try repositoryFile("Package.swift")))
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
