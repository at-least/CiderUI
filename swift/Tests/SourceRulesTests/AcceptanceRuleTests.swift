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

func acceptanceDependencies(manifest: String) -> [String]? {
  let tokens = lex(manifest)
  guard
    let name = tokens.indices.first(where: {
      $0 >= 4 && tokens[$0].kind == .string && tokens[$0].text == "AcceptanceTests"
        && tokens[$0 - 1].text == ":" && tokens[$0 - 2].text == "name"
        && tokens[$0 - 4].text == "testTarget"
    }),
    let list = tokens[name...].indices.dropLast(2).first(where: {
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

func refusedImports(in source: String) -> [String] {
  let tokens = lex(source)
  let importLines = Set(tokens.filter { $0.kind == .word && $0.text == "import" }.map(\.line))
  return importLines.sorted().compactMap { line in
    let words = tokens.filter { $0.line == line }.map(\.text)
    return words.count == 2 && words[0] == "import" && siteImports.contains(words[1])
      ? nil : "\(line): \(words.joined(separator: " "))"
  }
}

/// A `package` name is visible to this package's test targets, so the import rule alone lets it through.
func packageDeclarations(in source: String) -> Set<String> {
  var names: Set<String> = []
  for line in source.split(separator: "\n") {
    let words = line.split(whereSeparator: { " :<({".contains($0) })
    if line.hasPrefix("package "), words.count > 2,
      ["struct", "enum", "class", "protocol", "func", "let", "var", "typealias"].contains(words[1])
    {
      names.insert(String(words[2]))
    }
  }
  return names
}

func uses(of names: Set<String>, in source: String) -> [String] {
  lex(source).filter { $0.kind == .word && names.contains($0.text) }.map {
    "\($0.line): \($0.text)"
  }
}

private func readPackageNames() throws -> Set<String> {
  var names: Set<String> = []
  for module in ["CiderKit", "CiderSite", "CiderConsole", "CiderIcons", "CiderFonts"] {
    for file in try files(
      under: repositoryRoot.appendingPathComponent("swift/Sources/\(module)"), suffix: ".swift")
    {
      names.formUnion(packageDeclarations(in: try String(contentsOf: file, encoding: .utf8)))
    }
  }
  return names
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
  let folder = repositoryRoot.appendingPathComponent("swift/Tests/AcceptanceTests")
  let sources = try files(under: folder, suffix: ".swift")
  #expect(!sources.isEmpty, "no Swift file in swift/Tests/AcceptanceTests")
  var refused: [String] = []
  for file in sources {
    let source = try String(contentsOf: file, encoding: .utf8)
    refused += refusedImports(in: source).map {
      "swift/Tests/AcceptanceTests/\(file.path.dropFirst(folder.path.count + 1)):\($0)"
    }
  }
  let packageOnly = try readPackageNames()
  #expect(packageOnly.contains("Kit"), "read no package declaration: \(packageOnly)")
  var named: [String] = []
  for file in sources {
    named += uses(of: packageOnly, in: try String(contentsOf: file, encoding: .utf8)).map {
      "swift/Tests/AcceptanceTests/\(file.path.dropFirst(folder.path.count + 1)):\($0)"
    }
  }
  #expect(
    named == [],
    "an acceptance test names only what a site can: \(packageOnly.sorted().joined(separator: ", ")) are the kit's package declarations: write what the part writes, or move the test to its unit's test target (decision 121)"
  )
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

@Test func theAcceptanceTargetsDependenciesAreReadItemByItem() {
  let got = acceptanceDependencies(
    manifest: """
      .target(name: "AcceptanceTests", dependencies: ["Wrong"]),
      .testTarget(
        name: "AcceptanceTests",
        dependencies: ["CiderSite", .product(name: "X", package: "y"), typedHTML],
        path: "swift/Tests/AcceptanceTests"),
      """)
  #expect(got == [#""CiderSite""#, #".product(name:"X",package:"y")"#, "typedHTML"])
}

@Test func eachPackageDeclarationIsRead() {
  let got = packageDeclarations(
    in: """
      package struct Kit {}
      package let place = 1
      package func check() {}
      package typealias Name = String
      public struct Page {}
      struct Hidden {}
      """)
  #expect(got == ["Kit", "place", "check", "Name"])
}

@Test func eachUseOfAPackageNameIsFound() {
  #expect(uses(of: ["Kit"], in: "let a = 1\nlet b = Kit.btn\n// Kit") == ["2: Kit"])
}
