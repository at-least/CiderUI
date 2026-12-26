import Foundation
import Repository
import SourceRules
import Testing

/// Decision 121.
private let siteDependencies = [
  "\"CiderSite\"", "\"CiderConsole\"", "\"CiderIcons\"", "\"CiderFonts\"", "typedHTML",
]
private let siteImports: Set<String> = [
  "CiderSite", "CiderConsole", "CiderIcons", "CiderFonts", "TypedHTML", "Testing", "Foundation",
]

private func acceptanceTarget(in manifest: String) throws -> ManifestCall? {
  try manifestCalls(in: manifest).first { $0.kind == "testTarget" && $0.name == "AcceptanceTests" }
}

func acceptanceDependencies(manifest: String) throws -> [String]? {
  try acceptanceTarget(in: manifest)?.items(of: "dependencies")?.map { item in
    item.map(\.written).joined()
  }
}

/// Without `packageAccess: false` SwiftPM gives the target the package's name, and a test of it that names a `package`
/// member of the kit compiles.
func packageAccessRefusal(manifest: String) throws -> String? {
  guard let target = try acceptanceTarget(in: manifest) else {
    return "Package.swift has no .testTarget(name: \"AcceptanceTests\", …) (decision 121)"
  }
  let given = target.arguments["packageAccess"]?.first
  guard given?.code != "false" else { return nil }
  return
    "Package.swift:\(given?.line ?? target.line): the test target AcceptanceTests has \(given.map { "packageAccess: \($0.written)" } ?? "no packageAccess:"), so an acceptance test can name the kit's `package` declarations, which no site can: write `packageAccess: false,` before its swiftSettings: (decision 121)"
}

/// An import is judged by its line and by the attributes and access words before it, on whatever lines they stand.
func refusedImports(in source: String) -> [String] {
  let tokens = lex(source)
  var judged: Set<Int> = []
  return tokens.indices.compactMap { place in
    let line = tokens[place].line
    guard tokens[place].code == "import", judged.insert(line).inserted,
      let first = tokens.firstIndex(where: { $0.line == line }),
      let last = tokens.lastIndex(where: { $0.line == line })
    else { return nil }
    let start = min(first, modifiersStart(before: place, in: tokens))
    let isPlain =
      last == start + 1 && tokens[start].code == "import"
      && (tokens[last].code.map(siteImports.contains) ?? false)
    return isPlain
      ? nil
      : "\(tokens[start].line): \(tokens[start...last].map(\.written).joined(separator: " "))"
  }
}

private let accessWords: Set<String> = [
  "public", "package", "internal", "fileprivate", "private", "open",
]

/// The place of the first of the attributes and access words that stand before the token at `place`, or `place`. An
/// `#if` that holds attributes alone stands for them, and one that holds nothing is passed over, as Swift takes both.
private func modifiersStart(before place: Int, in tokens: [Token]) -> Int {
  var start = place
  var next = place
  while next > 0 {
    var previous = next - 1
    if tokens[previous].code == "#endif",
      let block = attributesBlock(endingAt: previous, in: tokens)
    {
      next = block.start
      if !block.isEmpty { start = next }
      continue
    }
    if tokens[previous].code == ")" {
      var depth = 0
      while previous > 0 {
        if tokens[previous].code == ")" { depth += 1 }
        if tokens[previous].code == "(" { depth -= 1 }
        previous -= 1
        if depth == 0 { break }
      }
    }
    let isAccess =
      previous == next - 1 && (tokens[previous].code.map(accessWords.contains) ?? false)
    guard isAccess || tokens[previous].code?.hasPrefix("@") == true else { return start }
    next = previous
    start = previous
  }
  return start
}

/// The `#if` that the `#endif` at `end` closes and whether it holds no attribute, or nil where it holds anything else.
private func attributesBlock(endingAt end: Int, in tokens: [Token]) -> (start: Int, isEmpty: Bool)?
{
  var isEmpty = true
  var openBlocks = 0
  var place = end
  while place >= 0 {
    let line = tokens[place].line
    // a directive's condition is the rest of its line
    let first = tokens[...place].lastIndex { $0.line != line }.map { $0 + 1 } ?? 0
    switch tokens[first].code {
    case "#endif": openBlocks += 1
    case "#if": openBlocks -= 1
    case "#else", "#elseif": break
    default:
      // what stands before the attributes that end at this line's end is no attribute, so none may stand there
      let start = modifiersStart(before: place + 1, in: tokens)
      guard start <= first else { return nil }
      isEmpty = false
      place = start - 1
      continue
    }
    if openBlocks == 0 { return (first, isEmpty) }
    place = first - 1
  }
  return nil
}

/// Decision 121.
@Test func anAcceptanceTestTakesAndImportsOnlyWhatASiteDoes() throws {
  let manifest = try String(
    contentsOf: repositoryRoot.appendingPathComponent("Package.swift"), encoding: .utf8)
  let dependencies = try acceptanceDependencies(manifest: manifest)
  #expect(
    dependencies == siteDependencies,
    "Package.swift's AcceptanceTests takes \(dependencies.map { "\($0)" } ?? "no dependencies: list"): give it exactly \(siteDependencies), and move a test that needs more to its unit's test target (decision 121)"
  )
  let packageAccess = try packageAccessRefusal(manifest: manifest)
  #expect(packageAccess == nil, "\(packageAccess ?? "")")
  let sources = try files(under: "Tests/AcceptanceTests", suffix: ".swift")
  #expect(!sources.isEmpty, "no Swift file in Tests/AcceptanceTests")
  var refused: [String] = []
  for path in sources {
    refused += refusedImports(in: try repositoryFile(path)).map { "\(path):\($0)" }
  }
  #expect(
    refused == [],
    "an acceptance test imports what a site imports, plainly (\(siteImports.sorted().joined(separator: ", "))): a test of an internal, @testable or @_spi, goes in its unit's test target (decision 121)"
  )
}

@Test func anImportOfMoreThanASiteImportsIsRefused() {
  let got = refusedImports(
    in: """
      import CiderSite
      @testable import CiderConsole
      @_spi(Raw) import TypedHTML
      import CiderKit
      import struct CiderSite.Page
      import CiderSite.Page
      """)
  #expect(
    got == [
      "2: @testable import CiderConsole", "3: @_spi ( Raw ) import TypedHTML", "4: import CiderKit",
      "5: import struct CiderSite . Page", "6: import CiderSite . Page",
    ])
}

@Test func anAttributeOrAnAccessWordOnALineBeforeItsImportIsRefused() {
  let got = refusedImports(
    in: """
      import CiderSite
      @testable
      import CiderConsole
      @_spi(Raw)
      // a comment between them

      public
      import TypedHTML
      @_spi(
        Raw
      ) import CiderIcons
      #if DEBUG
      import CiderFonts
      #endif
      import Testing
      """)
  #expect(
    got == [
      "2: @testable import CiderConsole", "4: @_spi ( Raw ) public import TypedHTML",
      "9: @_spi ( Raw ) import CiderIcons",
    ])
}

@Test func anImportAfterALineThatEndsInAStringIsJudgedByItsOwnLine() {
  let got = refusedImports(
    in: #"""
      let access = "public"
      import CiderSite
      let attribute = "@testable"
      import CiderConsole
      let call = read(")")
      import CiderIcons
      let word = "import"
      @testable import CiderFonts
      """#)
  #expect(got == ["8: @testable import CiderFonts"])
}

/// Swift takes the attributes in an `#if` of their own (SE-0367) as the declaration's after it.
@Test func anAttributeInAnIfOfItsOwnBeforeItsImportIsRefused() {
  let got = refusedImports(
    in: """
      #if DEBUG
      @testable
      #endif
      import CiderConsole
      #if DEBUG
      #if os(Linux)
      @_spi(Raw)
      #endif
      #else
      @testable
      #endif
      public
      import TypedHTML
      @testable
      #if DEBUG
      #endif
      import CiderIcons
      #if DEBUG
      #endif
      import CiderSite
      #if DEBUG
      @testable import CiderFonts
      let a = 1
      #endif
      import Testing
      """)
  #expect(
    got == [
      "1: #if DEBUG @testable #endif import CiderConsole",
      "5: #if DEBUG #if os ( Linux ) @_spi ( Raw ) #endif #else @testable #endif public import TypedHTML",
      "14: @testable #if DEBUG #endif import CiderIcons", "22: @testable import CiderFonts",
    ])
}

@Test func theAcceptanceTargetsDependenciesAreReadPastAStringThatIsAMark() throws {
  let got = try acceptanceDependencies(
    manifest: """
      let package = Package(targets: [.testTarget(
        name: "AcceptanceTests", exclude: ["dependencies", ":", "["],
        dependencies: ["CiderSite", "]", "Smuggled"])])
      """)
  #expect(got == [#""CiderSite""#, #""]""#, #""Smuggled""#])
}

@Test func theAcceptanceTargetsDependenciesAreReadItemByItem() throws {
  let got = try acceptanceDependencies(
    manifest: """
      let package = Package(targets: [.target(name: "AcceptanceTests", dependencies: ["Wrong"]),
      .testTarget(
        name: "AcceptanceTests",
        dependencies: ["CiderSite", .product(name: "X", package: "y"), typedHTML],
        path: "Tests/AcceptanceTests")])
      """)
  #expect(got == [#""CiderSite""#, #".product(name:"X",package:"y")"#, "typedHTML"])
}

@Test func anAcceptanceTargetThatIsGivenThePackagesNameIsRefused() throws {
  func refusal(_ settings: String) throws -> String? {
    try packageAccessRefusal(
      manifest: """
        let package = Package(targets: [.testTarget(
          name: "AcceptanceTests", dependencies: ["CiderSite", .product(name: "X", package: "y")],
          \(settings)swiftSettings: gated),
        .testTarget(name: "OtherTests", packageAccess: false, swiftSettings: gated)])
        """)
  }
  #expect(try refusal("packageAccess: false, ") == nil)
  let without = try #require(try refusal(""))
  #expect(
    without.hasPrefix("Package.swift:2: the test target AcceptanceTests has no packageAccess:, "),
    "got: \(without)")
  #expect(without.contains("write `packageAccess: false,`"), "got: \(without)")
  let given = try #require(try refusal("packageAccess: true, "))
  #expect(
    given.hasPrefix("Package.swift:3: the test target AcceptanceTests has packageAccess: true, "),
    "got: \(given)")
  #expect(given.contains("write `packageAccess: false,`"), "got: \(given)")
}
