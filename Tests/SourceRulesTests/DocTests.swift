import Foundation
import Repository
import SourceRules
import Testing

private func read(_ url: URL) throws -> String {
  try String(contentsOf: url, encoding: .utf8)
}

private func isRefusals(_ file: URL) -> Bool {
  file.path.contains(#/\/Sources\/Cider(?:Site|Console)\/Refusals\./#)
}

private func readSwiftNames() throws -> SwiftNames {
  let folders = [
    repositoryRoot.appendingPathComponent("Sources"),
    repositoryRoot.appendingPathComponent("Tests"),
    repositoryRoot.appendingPathComponent(".build/checkouts/typed-html/Sources"),
  ]
  // the compile-fail snippets and the sets' refusals hold names that do not compile, so a removed one would stay found
  let sources = try folders.flatMap {
    try files(under: $0, suffix: ".swift").filter {
      !$0.path.contains("/CompileFail/") && !isRefusals($0)
    }.map(read)
  }
  return try SwiftNames(
    sources: sources + [read(repositoryRoot.appendingPathComponent("Package.swift"))])
}

/// Decisions 100 and 106.
private func readOtherNames() throws -> OtherNames {
  let typeScript = try files(under: repositoryRoot, suffix: ".ts").map {
    try read($0).replacing(#/\/\*(?s:.*?)\*\/|\/\/[^\n]*/#, with: "")
  }
  let stylesheets = try files(under: repositoryRoot, suffix: ".css").filter {
    !$0.path.contains("/dist/")
  }
  .map { try read($0).replacing(#/\/\*(?s:.*?)\*\//#, with: "") }
  return OtherNames(
    typeScriptWords: Set(
      typeScript.flatMap { $0.matches(of: #/[A-Za-z_$][A-Za-z0-9_$]*/#).map { String($0.output) } }),
    typeScriptDeclared: Set(
      typeScript.flatMap {
        $0.matches(
          of: #/\b(?:interface|type|class|enum|function|const|let)\s+([A-Za-z_$][A-Za-z0-9_$]*)/#
        )
        .map { String($0.output.1) }
      }),
    stylesheets: Set(
      stylesheets.flatMap {
        $0.matches(of: #/[A-Za-z_][A-Za-z0-9_-]*(?:\.[A-Za-z_][A-Za-z0-9_-]*)*/#).map {
          String($0.output)
        }
      }),
    rootFiles: Set(try FileManager.default.contentsOfDirectory(atPath: repositoryRoot.path)),
    go: Set(
      try read(repositoryRoot.appendingPathComponent("docs/go-last-names.txt")).split(
        separator: "\n"
      )
      .map(String.init)),
    refused: SwiftNames(
      sources: try files(
        under: repositoryRoot.appendingPathComponent("Sources"), suffix: ".swift"
      )
      .filter(isRefusals).map(read)))
}

func documents() throws -> [String] {
  try ["DESIGN.md", "README.md", "AGENTS.md", "docs/comparison.md"]
    + files(under: repositoryRoot.appendingPathComponent(".claude/rules"), suffix: ".md").map {
      String($0.path.dropFirst(repositoryRoot.path.count + 1))
    }
}

@Test(arguments: try documents())
func everyNameADocumentCitesExists(document: String) throws {
  let other = try readOtherNames()
  #expect(
    other.go.count > 100,
    "docs/go-last-names.txt holds \(other.go.count) names: run scripts/go-last-names.sh"
  )
  let script = try read(repositoryRoot.appendingPathComponent("scripts/go-last-names.sh"))
  #expect(
    script.contains(document.hasPrefix(".claude/rules/") ? ".claude/rules/*.md" : document),
    "scripts/go-last-names.sh does not read \(document): add it to its list of documents")
  let text = try read(repositoryRoot.appendingPathComponent(document))
  let stale = try staleNames(in: text, swift: readSwiftNames(), other: other)
  #expect(
    stale.map(\.description) == [],
    """
    \(document) cites names the code lacks: fix each; a name gone is cited in a clause that says so (Go, go-last, \
    withdrawn, gone, unavailable) and is refused by a set's Refusals.swift or, Go's, in the Go kit's history (run \
    scripts/go-last-names.sh)
    """
  )
}

@Test func aPlantedStaleNameIsFound() {
  let swift = SwiftNames(sources: [
    """
    public struct PillButton {
      public init(label: Words, action: Action, fileID: StaticString = #fileID, line: UInt = #line) {}
      public enum Action {
        case link(URLValue)
        case submit(disabled: Bool = false)
      }
    }
    public struct TextField {
      public init(title: Words, name: String) {
        self.init(other: 1)
      }
      public enum Action {
        case submit(disabled: Bool = false, value: String? = nil)
      }
    }
    struct CallSite {
      func text(_ words: Words) {}
    }
    func check() {}
    """
  ])
  let document = """
    Prose cites `PillButton(label:action:)`, `.submit(disabled:)`, `.link(_:)`, `check()` and `hidden`.
    Stale: `PillButtonX`, `PillButton(title:)`, `.submit(enabled:)`, `CallSite.text(of:named:)`,
    `TextField(name:title:)`, `TextField(other:)`, `PillButton.Action.submit(value:)`, `Pill
    Button`, then `NoSuchThing`.

    | Go | Swift |
    |---|---|
    | `Btn` | `PillButton` |
    | `PillButton` | `Btn` |

    1. **A live decision** names `Btn` and `site.Btn`. The Go kit's `site.Btn` went, `Btn` is gone, `NoSuchThing` too.
    2. **Withdrawn by decision 1.** `Btn` and `NoSuchThing`.
       Still withdrawn: `NoSuchThing`.
    3. **Live again**: `Btn`; Go's `Btn`; `Btn` (Go's), `Btn`.
    4. **Clauses**: (Go's `Btn`.) Then `Btn`. Of go-last: `Btn`! Withdrawn `Btn`? Go's `Btn`
    - `Btn` alone in a list item.
    5. **Withdrawn by decision 2**: `Btn`.

    `Btn` after a blank line.
    6. **Withdrawn by decision 3**: `Btn`.
    ## A heading `Btn`

    7. **Others**: `runCase` and `getBBox()`, `Driver`; not `runCase(of:)`, `Runner`, `.none` or `License`;
    `CIDERUI_FIREFOX`, `PillButton.swift`, `GrayText`, `section.footnotes`, `LICENSE`.

    ```text
    `NoSuchThing`
    ```
    8. **A span over a list line**: `Pill
    - Button`.
    9. Gone: `Btn` (and `Btn`); `Btn`. Then `Btn`.
    10. Names (the Go kit's `Btn`) and `Btn`.
    11. **Refused**: `Pill` is unavailable; `Pill` alone, and `PillButton(words:)`. `PillButton(words:)` is gone.
    """
  let other = OtherNames(
    typeScriptWords: ["runCase", "getBBox", "Runner"], typeScriptDeclared: ["Driver"],
    stylesheets: ["GrayText", "none", "section.footnotes"], rootFiles: ["LICENSE"],
    go: ["site", "Btn", "Check"],
    refused: SwiftNames(sources: [
      """
      public typealias Pill = PillButton
      extension PillButton {
        public init(words: String) {}
      }
      """
    ]))
  let got = staleNames(in: document, swift: swift, other: other)
  #expect(
    got.map(\.description) == [
      "2: `PillButtonX`", "2: `PillButton(title:)`", "2: `.submit(enabled:)`",
      "2: `CallSite.text(of:named:)`", "3: `TextField(name:title:)`", "3: `TextField(other:)`",
      "3: `PillButton.Action.submit(value:)`", "3: `Pill\nButton`", "4: `NoSuchThing`",
      "9: `PillButton`", "9: `Btn`", "11: `Btn`", "11: `site.Btn`", "11: `NoSuchThing`",
      "14: `Btn`", "14: `Btn`", "14: `Btn`", "15: `Btn`", "16: `Btn`", "19: `Btn`", "21: `Btn`",
      "23: `runCase(of:)`", "23: `Runner`", "23: `.none`", "23: `License`", "29: `Pill\n- Button`",
      "31: `Btn`",
      "32: `Btn`",
      "33: `Pill`", "33: `PillButton(words:)`",
    ])
}

func publicTypes(in source: String) -> [String] {
  let tokens = lex(source)
  var names: [String] = []
  var depth = 0
  for (index, token) in tokens.enumerated() {
    switch token.text {
    case "{": depth += 1
    case "}": depth -= 1
    case "public":
      let declaration = ["struct", "enum", "class", "protocol", "typealias", "actor"]
      var next = index + 1
      while next < tokens.count, ["final", "indirect"].contains(tokens[next].text) { next += 1 }
      if depth == 0, next + 1 < tokens.count, declaration.contains(tokens[next].text) {
        names.append(tokens[next + 1].text)
      }
    default: break
    }
  }
  return names
}

@Test(arguments: [
  ("Cites ``NoSuchThing``.", ["1: `NoSuchThing`"]),
  ("| Swift | Go |\n|---|---|\n| `a|b` | `Btn` |", []),
  ("Cites `PillButton(label:label:)`.", ["1: `PillButton(label:label:)`"]),
])
func aSpansFormIsReadAsMarkdownWritesIt(document: String, stale: [String]) {
  let swift = SwiftNames(sources: ["public struct PillButton {\n  public init(label: Words) {}\n}"])
  let other = OtherNames(
    typeScriptWords: [], typeScriptDeclared: [], stylesheets: [], rootFiles: [], go: ["Btn"],
    refused: SwiftNames(sources: []))
  #expect(staleNames(in: document, swift: swift, other: other).map(\.description) == stale)
}

@Test func everyPublicConsoleTypeIsNamedForTheSet() throws {
  let sources = try files(
    under: repositoryRoot.appendingPathComponent("Sources/CiderConsole"), suffix: ".swift")
  let names = try sources.flatMap { try publicTypes(in: read($0)) }
  #expect(names.count > 20, "read \(names)")
  #expect(names.filter { !$0.hasPrefix("Console") } == [])
}

@Test func aPlantedConsoleTypeOfAnotherNameIsFound() {
  let source = """
    public struct ConsoleBadge {
      public struct Item {}
    }
    public enum Badge {}
    public indirect enum Tree {}
    struct Hidden {}
    """
  #expect(publicTypes(in: source).filter { !$0.hasPrefix("Console") } == ["Badge", "Tree"])
}

struct MissingHeading: Error, CustomStringConvertible {
  let heading: String
  var description: String {
    "docs/comparison.md has no line \"\(heading)\": the test reads its rows there"
  }
}

private func checkRows(in comparison: String, under heading: String) throws -> [(
  count: Int, place: String
)] {
  let lines = comparison.split(separator: "\n").map(String.init)
  guard let start = lines.firstIndex(of: heading) else { throw MissingHeading(heading: heading) }
  var rows: [(Int, String)] = []
  for line in lines[(start + 1)...] {
    if line.hasPrefix("## ") { break }
    let cells = line.split(separator: "|").map { $0.trimmingCharacters(in: .whitespaces) }
    guard cells.count == 4, let first = cells[0].split(separator: "–").first, let from = Int(first)
    else { continue }
    let to = cells[0].split(separator: "–").last.flatMap { Int($0) } ?? from
    rows.append((to - from + 1, cells[3]))
  }
  return rows
}

private func kind(of place: String) -> (kind: String, rule: String?) {
  guard let open = place.firstIndex(of: "("), !place.hasPrefix("check()") else {
    return (place, nil)
  }
  let kind = place[..<open].trimmingCharacters(in: .whitespaces)
  let rule = place[place.index(after: open)...].dropLast()
  return (kind, Int(rule) == nil ? String(rule) : nil)
}

private func table(in comparison: String, after caption: String) throws -> [String: [Int]] {
  let lines = comparison.split(separator: "\n").map(String.init)
  guard let start = lines.firstIndex(where: { $0.hasPrefix(caption) }) else {
    throw MissingHeading(heading: caption)
  }
  var rows: [String: [Int]] = [:]
  for line in lines[(start + 1)...].drop(while: { !$0.hasPrefix("|") }) {
    guard line.hasPrefix("|") else { break }
    let cells = line.split(separator: "|").map { $0.trimmingCharacters(in: .whitespaces) }
    let numbers = cells.dropFirst().compactMap { Int($0) }
    if !numbers.isEmpty { rows[cells[0]] = numbers }
  }
  return rows
}

@Test func theComparisonsCountsAreItsRows() throws {
  let comparison = try read(repositoryRoot.appendingPathComponent("docs/comparison.md"))
  let kinds = ["compile", "by construction", "runtime", "check()", "gone"]
  var both = Array(repeating: 0, count: kinds.count + 1)
  var rules: [String: Int] = [:]
  for (set, heading) in [
    ("site", "## The site set's checks"), ("console", "## The console set's checks"),
  ] {
    let rows = try checkRows(in: comparison, under: heading)
    var counts = kinds.map { wanted in
      rows.filter { kind(of: $0.place).kind == wanted }.map(\.count).reduce(0, +)
    }
    counts.append(rows.map(\.count).reduce(0, +))
    #expect(counts.last == counts.dropLast().reduce(0, +), "a \(set) row of no kind: \(rows)")
    #expect(
      try table(in: comparison, after: "## Counts")[set] == counts,
      "\(set): the rows give \(counts)")
    both = zip(both, counts).map(+)
    for row in rows {
      if let rule = kind(of: row.place).rule { rules[rule, default: 0] += row.count }
    }
  }
  #expect(
    try table(in: comparison, after: "## Counts")["both"] == both, "both: the rows give \(both)")
  #expect(
    try table(in: comparison, after: "The runtime rows by rule").mapValues { $0[0] } == rules,
    "the rows' rules give \(rules)")
}

func callSites(in sources: [String], of names: Set<String>) -> [String: Int] {
  var counts: [String: Int] = [:]
  for source in sources {
    let tokens = lex(source)
    var depth = 0
    var skipping: Int?
    for (index, token) in tokens.enumerated() {
      switch token.text {
      case "{":
        if skipping == nil, index >= 2, tokens[index - 2].text == "extension",
          tokens[index - 1].text == "CallSite"
        {
          skipping = depth
        }
        depth += 1
      case "}":
        depth -= 1
        if skipping == depth { skipping = nil }
      default:
        if skipping == nil, names.contains(token.text), index + 1 < tokens.count,
          tokens[index + 1].text == "(", index == 0 || tokens[index - 1].text != "func"
        {
          counts[token.text, default: 0] += 1
        }
      }
    }
  }
  return counts
}

@Test func theComparisonsRefusalSitesAreTheLibrarysCalls() throws {
  let comparison = try read(repositoryRoot.appendingPathComponent("docs/comparison.md"))
  let sources = try ["Sources/CiderSite", "Sources/CiderConsole"].flatMap {
    try files(under: repositoryRoot.appendingPathComponent($0), suffix: ".swift")
      .filter { $0.lastPathComponent != "Kit.swift" }.map(read)
  }
  let written = try table(in: comparison, after: "Refusal sites").reduce(into: [String: Int]()) {
    let call = $1.key.trimmingCharacters(in: CharacterSet(charactersIn: "`"))
    $0[call] = $1.value[0]
  }
  #expect(written.count > 3, "read \(written)")
  #expect(callSites(in: sources, of: Set(written.keys)) == written)
}

@Test func aPlantedCallSiteIsCounted() {
  let source = """
    func linkTarget(_ url: URLValue) {}
    extension CallSite {
      func linkTarget(_ url: URLValue) { refuse("", into: &refused) }
    }
    struct A {
      init(site: CallSite) {
        let href = site.linkTarget("", named: "A href", refusing: &refused)
        site.refuse("x", into: &refused)
      }
    }
    """
  #expect(callSites(in: [source], of: ["linkTarget", "refuse"]) == ["linkTarget": 1, "refuse": 1])
}

@Test func theMarkupRulesCountsAreItsRows() throws {
  let comparison = try read(repositoryRoot.appendingPathComponent("docs/comparison.md"))
  let places = try checkRows(in: comparison, under: "## The markup checks' rules").map(\.place)
  let buckets = ["impossible", "ported", "dropped"]
  #expect(places.allSatisfy(buckets.contains), "a row of no bucket: \(places)")
  let counts = buckets.map { bucket in places.filter { $0 == bucket }.count } + [places.count]
  #expect(
    try table(in: comparison, after: "| | impossible | ported | dropped | total |")["rules"]
      == counts,
    "the rows give \(counts)")
}

/// Decision 77: a minor version of TypedHTML's may refuse what the last one took, and its lint judges this kit's sources
/// in a site's checkout, so an open range breaks the builds of sites on a kit already tagged.
@Test func theKitTakesNoMinorVersionOfTypedHTMLItWasNotMadeFor() throws {
  let manifest = try read(repositoryRoot.appendingPathComponent("Package.swift"))
  #expect(
    manifest.contains(#/typed-html\.git", \.upToNextMinor\(from: "[0-9.]+"\)\)/#),
    "Package.swift's range for TypedHTML goes past its next minor version: write .upToNextMinor(from: \"<version>\")"
  )
}

/// The targets of a manifest that no product takes, by itself or through another target, and whose settings are not
/// `gated`.
func targetsWithoutBackstop(manifest: String) -> [String] {
  let parts = manifest.split(separator: "\n  targets: [", maxSplits: 1)
  guard parts.count == 2 else { return ["no targets: list read in the manifest"] }
  var dependencies: [String: [String]] = [:]
  var settings: [String: String] = [:]
  for target in parts[1].split(separator: #/\n    \.(?=\w+\()/#) {
    let names = target.matches(of: #/"([^"]+)"/#).map { String($0.output.1) }
    guard let name = names.first else { continue }
    dependencies[name] = Array(names.dropFirst())
    settings[name] =
      target.hasPrefix("plugin(")
      ? "gated"
      : target.firstMatch(of: #/swiftSettings: (\w+)/#).map { String($0.output.1) } ?? "none"
  }
  var held = parts[0].matches(of: #/targets: \["([^"]+)"\]/#).map { String($0.output.1) }
  var read = 0
  while read < held.count {
    held += (dependencies[held[read]] ?? []).filter { !held.contains($0) }
    read += 1
  }
  return settings.filter { !held.contains($0.key) && $0.value != "gated" }.keys.sorted()
}

/// Decision 99.
@Test func aTargetNoProductHoldsHasTheTypeCheckersBackstop() throws {
  let manifest = try read(repositoryRoot.appendingPathComponent("Package.swift"))
  #expect(
    targetsWithoutBackstop(manifest: manifest) == [],
    "Package.swift: no product holds these targets: write swiftSettings: gated in each")
}

@Test func aPlantedTargetWithoutTheBackstopIsFound() {
  let manifest = """
      products: [
        .library(name: "Kit", targets: ["Kit"]),
        .plugin(name: "Lint", targets: ["Lint"]),
      ],
      targets: [
        .target(name: "Kit", dependencies: ["Base"], swiftSettings: library),
        .target(name: "Base", swiftSettings: library),
        .plugin(name: "Lint", capability: .buildTool(), dependencies: ["lint"]),
        .executableTarget(name: "lint", swiftSettings: strict),
        .target(name: "Reader", swiftSettings: strict),
        .testTarget(name: "KitTests", dependencies: ["Kit"]),
        .testTarget(name: "BaseTests", dependencies: ["Base"], swiftSettings: gated),
      ]
    """
  #expect(targetsWithoutBackstop(manifest: manifest) == ["KitTests", "Reader"])
}
