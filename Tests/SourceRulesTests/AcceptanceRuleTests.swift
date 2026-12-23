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

/// The tokens of the manifest's `.testTarget(name: "AcceptanceTests", …)` from its name to its closing parenthesis.
private func acceptanceTarget(in manifest: String) -> ArraySlice<Token>? {
  let tokens = lex(manifest)
  guard
    let name = tokens.indices.first(where: {
      $0 >= 4 && tokens[$0].kind == .string && tokens[$0].text == "AcceptanceTests"
        && tokens[$0 - 1].text == ":" && tokens[$0 - 2].text == "name"
        && tokens[$0 - 4].text == "testTarget"
    })
  else { return nil }
  var depth = 1
  for place in name..<tokens.endIndex where tokens[place].kind == .symbol {
    if tokens[place].text == "(" { depth += 1 }
    if tokens[place].text == ")" { depth -= 1 }
    if depth == 0 { return tokens[name...place] }
  }
  return nil
}

func acceptanceDependencies(manifest: String) -> [String]? {
  guard let tokens = acceptanceTarget(in: manifest),
    let list = tokens.indices.dropLast(2).first(where: {
      tokens[$0].text == "dependencies" && tokens[$0 + 1].text == ":" && tokens[$0 + 2].text == "["
    })
  else { return nil }
  var items: [String] = []
  var item = ""
  var depth = 0
  for token in tokens[(list + 3)...] {
    switch token.text {
    case "[", "(": depth += 1
    case ")": depth -= 1
    case "]" where depth == 0:
      if !item.isEmpty { items.append(item) }
      return items
    case "]": depth -= 1
    case "," where depth == 0:
      items.append(item)
      item = ""
      continue
    default: break
    }
    item += token.kind == .string ? "\"\(token.text)\"" : token.text
  }
  return nil
}

/// Without `packageAccess: false` SwiftPM gives the target the package's name, and a test of it that names a `package`
/// member of the kit compiles.
func packageAccessRefusal(manifest: String) -> String? {
  guard let tokens = acceptanceTarget(in: manifest), let name = tokens.first else {
    return "Package.swift has no .testTarget(name: \"AcceptanceTests\", …) (decision 121)"
  }
  let label = tokens.indices.dropLast(2).first {
    tokens[$0].text == "packageAccess" && tokens[$0 + 1].text == ":"
  }
  let given = label.map { tokens[$0 + 2] }
  guard given?.text != "false" else { return nil }
  return
    "Package.swift:\(given?.line ?? name.line): the test target AcceptanceTests has \(given.map { "packageAccess: \($0.text)" } ?? "no packageAccess:"), so an acceptance test can name the kit's `package` declarations, which no site can: write `packageAccess: false,` before its swiftSettings: (decision 121)"
}

/// An import is judged by its line and by the attributes and access words before it, on whatever lines they stand.
func refusedImports(in source: String) -> [String] {
  let tokens = lex(source)
  var judged: Set<Int> = []
  return tokens.indices.compactMap { place in
    let line = tokens[place].line
    guard tokens[place].kind == .word, tokens[place].text == "import", judged.insert(line).inserted,
      let first = tokens.firstIndex(where: { $0.line == line }),
      let last = tokens.lastIndex(where: { $0.line == line })
    else { return nil }
    let start = min(first, modifiersStart(before: place, in: tokens))
    let words = tokens[start...last].map(\.text)
    return words.count == 2 && words[0] == "import" && siteImports.contains(words[1])
      ? nil : "\(tokens[start].line): \(words.joined(separator: " "))"
  }
}

/// The place of the first of the attributes and access words that stand before the token at `place`, or `place`.
private func modifiersStart(before place: Int, in tokens: [Token]) -> Int {
  let access: Set<String> = ["public", "package", "internal", "fileprivate", "private", "open"]
  var start = place
  while start > 0 {
    var previous = start - 1
    if tokens[previous].text == ")" {
      var depth = 0
      while previous > 0 {
        if tokens[previous].text == ")" { depth += 1 }
        if tokens[previous].text == "(" { depth -= 1 }
        previous -= 1
        if depth == 0 { break }
      }
    }
    let isAccess = previous == start - 1 && access.contains(tokens[previous].text)
    guard isAccess || tokens[previous].text.hasPrefix("@") else { return start }
    start = previous
  }
  return start
}

/// Decision 121.
@Test func anAcceptanceTestTakesAndImportsOnlyWhatASiteDoes() throws {
  let manifest = try String(
    contentsOf: repositoryRoot.appendingPathComponent("Package.swift"), encoding: .utf8)
  let dependencies = acceptanceDependencies(manifest: manifest)
  #expect(
    dependencies == siteDependencies,
    "Package.swift's AcceptanceTests takes \(dependencies.map { "\($0)" } ?? "no dependencies: list"): give it exactly \(siteDependencies), and move a test that needs more to its unit's test target (decision 121)"
  )
  let packageAccess = packageAccessRefusal(manifest: manifest)
  #expect(packageAccess == nil, "\(packageAccess ?? "")")
  let folder = repositoryRoot.appendingPathComponent("Tests/AcceptanceTests")
  let sources = try files(under: folder, suffix: ".swift")
  #expect(!sources.isEmpty, "no Swift file in Tests/AcceptanceTests")
  var refused: [String] = []
  for file in sources {
    let source = try String(contentsOf: file, encoding: .utf8)
    refused += refusedImports(in: source).map {
      "Tests/AcceptanceTests/\(file.path.dropFirst(folder.path.count + 1)):\($0)"
    }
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

@Test func theAcceptanceTargetsDependenciesAreReadItemByItem() {
  let got = acceptanceDependencies(
    manifest: """
      .target(name: "AcceptanceTests", dependencies: ["Wrong"]),
      .testTarget(
        name: "AcceptanceTests",
        dependencies: ["CiderSite", .product(name: "X", package: "y"), typedHTML],
        path: "Tests/AcceptanceTests"),
      """)
  #expect(got == [#""CiderSite""#, #".product(name:"X",package:"y")"#, "typedHTML"])
}

@Test func anAcceptanceTargetThatIsGivenThePackagesNameIsRefused() throws {
  func refusal(_ settings: String) -> String? {
    packageAccessRefusal(
      manifest: """
        .testTarget(
          name: "AcceptanceTests", dependencies: ["CiderSite", .product(name: "X", package: "y")],
          \(settings)swiftSettings: gated),
        .testTarget(name: "OtherTests", packageAccess: false, swiftSettings: gated),
        """)
  }
  #expect(refusal("packageAccess: false, ") == nil)
  let without = try #require(refusal(""))
  #expect(
    without.hasPrefix("Package.swift:2: the test target AcceptanceTests has no packageAccess:, "),
    "got: \(without)")
  #expect(without.contains("write `packageAccess: false,`"), "got: \(without)")
  let given = try #require(refusal("packageAccess: true, "))
  #expect(
    given.hasPrefix("Package.swift:3: the test target AcceptanceTests has packageAccess: true, "),
    "got: \(given)")
  #expect(given.contains("write `packageAccess: false,`"), "got: \(given)")
}
