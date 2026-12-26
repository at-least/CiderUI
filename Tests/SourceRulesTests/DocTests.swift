import Foundation
import Repository
import SourceRules
import Testing

private func readSwiftSources() throws -> [String] {
  // the compile-fail snippets hold names that do not compile, so a removed one would stay found
  let sources = try ["Sources", "Tests", ".build/checkouts/typed-html/Sources"].flatMap {
    try files(under: $0, suffix: ".swift").filter { !$0.contains("/CompileFail/") }
      .map(repositoryFile)
  }
  return try sources + [repositoryFile("Package.swift")]
}

/// Decision 100.
private func readOtherNames(refused: SwiftNames) throws -> OtherNames {
  let typeScript = try files(under: "", suffix: ".ts").map {
    try repositoryFile($0).replacing(#/\/\*(?s:.*?)\*\/|\/\/[^\n]*/#, with: "")
  }
  let stylesheets = try files(under: "", suffix: ".css").filter {
    !$0.hasPrefix("dist/")
  }
  .map { try repositoryFile($0).replacing(#/\/\*(?s:.*?)\*\//#, with: "") }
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
    typeScriptStrings: Set(
      typeScript.flatMap {
        $0.matches(of: #/(["'`])([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)+)\1/#).map {
          String($0.output.2)
        }
      }),
    stylesheets: Set(
      stylesheets.flatMap {
        $0.matches(of: #/[A-Za-z_][A-Za-z0-9_-]*(?:\.[A-Za-z_][A-Za-z0-9_-]*)*/#).map {
          String($0.output)
        }
      }),
    rootFiles: Set(try FileManager.default.contentsOfDirectory(atPath: repositoryRoot.path)),
    refused: refused)
}

/// Read once for every document.
private let repositoryNames = Result {
  let sources = try readSwiftSources()
  return (
    swift: SwiftNames(sources: sources),
    other: try readOtherNames(refused: SwiftNames(refusedIn: sources))
  )
}

func documents() throws -> [String] {
  try ["DESIGN.md", "README.md", "AGENTS.md", "docs/compile-errors.md"]
    + files(under: ".claude/rules", suffix: ".md")
}

@Test(arguments: try documents())
func everyNameADocumentCitesExists(document: String) throws {
  let names = try repositoryNames.get()
  let text = try repositoryFile(document)
  let refused = codeSpans(in: text).refused.map { "\(document):\($0.line): \($0.problem)" }
  #expect(refused == [])
  let stale = staleNames(in: text, swift: names.swift, other: names.other)
  #expect(
    stale.map(\.description) == [],
    """
    \(document) cites names the code lacks: write each as the code has it, a member after the type that declares it. A name that is gone stays in backquotes only \
    where the kit declares it `@available(*, unavailable, …)` and its clause says withdrawn, gone or unavailable; any other is taken out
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

    | Part | Before |
    |---|---|
    | `PillButton` | `Pill`, gone |

    1. **A live decision** names `Pill` and `site.PillButton`. The unavailable `Pill` went, `Pill` is gone, `NoSuchThing` too.
    2. **Withdrawn by decision 1.** `Pill` and `NoSuchThing`.
       Still withdrawn: `NoSuchThing`.
    3. **Live again**: `Pill`; the unavailable `Pill`; `Pill` (gone), `Pill`.
    4. **Clauses**: (An unavailable `Pill`.) Then `Pill`. Of those gone: `Pill`! Withdrawn `Pill`? An unavailable `Pill`
    - `Pill` alone in a list item.
    5. **Withdrawn by decision 2**: `Pill`.

    `Pill` after a blank line.
    6. **Withdrawn by decision 3**: `Pill`.
    ## A heading `Pill`

    7. **Others**: `runCase` and `getBBox()`, `Driver`; not `runCase(of:)`, `Runner`, `.none` or `License`;
    `CIDERUI_FIREFOX`, `PillButton.swift`, `GrayText`, `section.footnotes`, `LICENSE`.

    ```text
    `NoSuchThing`
    ```
    8. **A span over a list line**: `Pill
    - Button`.
    9. Gone: `Pill` (and `Pill`); `Pill`. Then `Pill`.
    10. Names (the unavailable `Pill`) and `Pill`.
    11. **Refused**: `Pill` is unavailable; `Pill` alone, and `PillButton(words:)`.
    12. **Gone**: `PillButton(words:)` and `Pill(label:)`.
    """
  let other = OtherNames(
    typeScriptWords: ["runCase", "getBBox", "Runner"], typeScriptDeclared: ["Driver"],
    typeScriptStrings: [],
    stylesheets: ["GrayText", "none", "section.footnotes"], rootFiles: ["LICENSE"],
    refused: SwiftNames(refusedIn: [
      """
      @available(*, unavailable, renamed: "PillButton")
      public typealias Pill = PillButton
      extension PillButton {
        @available(*, unavailable, message: "label takes Words")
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
      "8: `Pill`", "10: `Pill`", "10: `site.PillButton`", "10: `NoSuchThing`",
      "13: `Pill`", "13: `Pill`", "13: `Pill`", "14: `Pill`", "15: `Pill`", "18: `Pill`",
      "20: `Pill`",
      "22: `runCase(of:)`", "22: `Runner`", "22: `.none`: no type has a member none to use",
      "22: `License`", "28: `Pill\n- Button`",
      "30: `Pill`",
      "31: `Pill`",
      "32: `Pill`", "32: `PillButton(words:)`",
    ])
}

private let noOtherNames = OtherNames(
  typeScriptWords: [], typeScriptDeclared: [], typeScriptStrings: [], stylesheets: [],
  rootFiles: [],
  refused: SwiftNames(refusedIn: []))

private let memberSources = [
  #"""
  public protocol Node {}
  extension Node {
    public func render() {}
  }
  public protocol FlowPart: Node, Sendable {
    associatedtype Content
    var content: Content { get }
  }
  public struct Chart: FlowPart {
    public var content: [Int] {
      let peak = 1
      return [peak]
    }
    let start = 0, end: Int = 1
    public struct Bar: Hashable { let `class`: Class }
    public enum Scale: String, CaseIterable, ~Copyable {
      case linear, none
      case log(base: Int)
      static let usual = Scale.linear
      func label() { switch self { case .other: fatalError() } }
    }
  }
  extension Chart.Bar { public func drawn() {} }
  extension String { func trimmed() {} }
  struct List<Row: Sendable>: Sequence { let rows: [Row] }
  enum Sheet { static let path = "servedFiles" }
  func servedFiles(other: Int, allCases: Int, type: Chart.Type) { chart.content.class.Bar }
  """#
]

@Test(arguments: [
  ("Chart.servedFiles", "Chart has no servedFiles"), ("Chart.peak", "Chart has no peak"),
  ("Chart.usual", "Chart has no usual"), ("Chart.allCases", "Chart has no allCases"),
  ("Bar.rows", "Bar has no rows"), ("Chart.Bar.content", "Chart.Bar has no content"),
  ("Chart.Scale.other", "Chart.Scale has no other"), ("Sheet.start", "Sheet has no start"),
  ("Chart.Sheet", "Chart has no Sheet"), ("Chart.trimmed()", "Chart has no trimmed"),
  ("Chart.render.servedFiles", nil),
])
func aMemberOfAnotherTypeIsFound(span: String, absent: String?) {
  let stale = staleNames(
    in: "Cites `\(span)`.", swift: SwiftNames(sources: memberSources), other: noOtherNames)
  #expect(stale.map(\.description) == (absent.map { ["1: `\(span)`: \($0)"] } ?? []))
}

/// Of the type's own, of an extension, a case, a nested type, a static one, a protocol's and one the standard library
/// gives; then what the check cannot know: a type of an unread protocol, one that is only extended here, and a value.
@Test(arguments: [
  "Chart.content", "Chart.start", "Chart.end", "Chart.Bar.drawn()", "Chart.Bar.class",
  "Chart.Scale.log(base:)", "Scale.none", "Chart.Scale.usual", "Chart.render()", "Chart.Content",
  "Chart.Scale.allCases", "Chart.Scale.linear.label()", "List.servedFiles", "String.path",
  "chart.servedFiles", ".usual", ".linear.label()", ".allCases", ".trimmed()", "Chart.Type",
  "Chart.self",
])
func aMemberOfItsTypeOrOneTheCheckCannotKnowIsNotRefused(span: String) {
  let stale = staleNames(
    in: "Cites `\(span)`.", swift: SwiftNames(sources: memberSources), other: noOtherNames)
  #expect(stale.map(\.description) == [])
}

/// `servedFiles` is a function's name, `peak` a value's in a body, `other` a pattern's and `path` one type's, refused by
/// another: a word of the Swift each.
@Test func aNameWithALeadingDotIsAMemberSomeTypeHasForUse() {
  let refusing = """
    extension Chart {
      @available(*, unavailable) static var medium: Chart { fatalError() }
      @available(*, unavailable) static var path: Chart { fatalError() }
      func sized(medium: Int) {}
    }
    """
  var other = noOtherNames
  other.refused = SwiftNames(refusedIn: [refusing])
  let stale = staleNames(
    in: "Cites `.servedFiles`, `.peak`, `.other`, `.medium`, `.path`. The unavailable `.medium`.",
    swift: SwiftNames(sources: memberSources + [refusing]), other: other)
  #expect(
    stale.map(\.description)
      == ["servedFiles", "peak", "other", "medium"].map {
        "1: `.\($0)`: no type has a member \($0) to use"
      })
}

/// `servedFiles` is a function's name, `rows` a value's, `on` a pattern's label and `step` a parameter's name inside its
/// function; `figure` is a label the kit refuses.
@Test func aLabelCitedAloneIsOneThatAFunctionAnInitOrACaseTakes() {
  let sources = [
    """
    struct Column {
      let rows: Int
      init(label: String, isFigure: Bool = false, fileID: StaticString = #fileID, line: UInt = #line) {}
      func servedFiles(by step: Int) { switch self { case shown(on: 1): return } }
      enum Kind { case dated(day: Int) }
    }
    """
  ]
  let refusing = """
    extension Column {
      @available(*, unavailable) init(label: String, figure: Bool) {}
    }
    """
  var other = noOtherNames
  other.refused = SwiftNames(refusedIn: [refusing])
  let stale = staleNames(
    in: """
      Cites `label:`, `isFigure:`, `by:`, `day:`, `label:isFigure:`, `line:`, `data:` and `Gate:`.
      Stale: `figure:`, `rows:`, `servedFiles:`, `on:`, `step:`, `isFigure:label:`, `label:figure:`.
      The unavailable `figure:`. The unavailable `rows:`.
      """, swift: SwiftNames(sources: sources + [refusing]), other: other)
  #expect(
    stale.map(\.description)
      == [
        "2: `figure:`", "2: `rows:`", "2: `servedFiles:`", "2: `on:`", "2: `step:`",
        "2: `isFigure:label:`", "2: `label:figure:`", "3: `rows:`",
      ].map {
        "\($0): no function, init or case takes it: write a label as the code has it; a text that is no label (`mailto:`) is added to prefixesThatAreNoLabel in Tests/SourceRulesTests/DocNames.swift"
      })
}

/// The first four are the repository's: an `Input` with `click` in browser/harness/plan.ts, and TypedHTML's `Input`.
@Test(
  arguments: [
    ("Input.click", nil), ("Example.part", nil), ("Page.url", nil), ("Rect.top", nil),
    ("Page.click()", nil), ("Page.click(url:)", nil), ("Input.clicked", ""), ("Page(url:)", ""),
    ("ConsoleChart.draw(part:)", nil), ("ConsoleChart.draw(url:)", ""),
    ("ConsoleChart.draw()", nil),
    ("ConsoleChart.click()", ": ConsoleChart has no click"),
    ("ConsoleChart.servedFiles", ": ConsoleChart has no servedFiles"),
  ] as [(String, String?)])
func aMemberOfATypeTheTypeScriptDeclaresTooIsLookedUpByItsWordAlone(span: String, refusal: String?)
{
  let swift = SwiftNames(sources: [
    """
    struct Input {}
    struct Example {}
    struct Page {}
    struct Rect {}
    struct ConsoleChart { func draw(part: Int) {} }
    func click(part: Int, url: Int, top: Int, servedFiles: Int) {}
    """
  ])
  var other = noOtherNames
  other.typeScriptDeclared = ["Input", "Example", "Page", "Rect"]
  let stale = staleNames(in: "Cites `\(span)`.", swift: swift, other: other)
  #expect(stale.map(\.description) == (refusal.map { ["1: `\(span)`\($0)"] } ?? []))
}

@Test func eachCaseOfOneLineHasItsOwnLabels() {
  let swift = SwiftNames(sources: [
    """
    enum Mark {
      case plain, dated(day: Int, String), named(by: Int)
      func label() { switch self { case plain, shown(on: 1): return } }
    }
    """
  ])
  let stale = staleNames(
    in: "Cites `.dated(day:_:)`, `Mark.named(by:)`, `.named(day:)`, `.plain(by:)`.", swift: swift,
    other: noOtherNames)
  #expect(stale.map(\.description) == ["1: `.named(day:)`", "1: `.plain(by:)`"])
  #expect(
    swift.signatures == [
      "Mark.plain": [[]], "Mark.dated": [["day", "_"]], "Mark.named": [["by"]], "Mark.label": [[]],
    ])
}

@Test func twoSetsOfNamesMergedHoldTheTypesTheMembersAndTheLabelsOfBoth() {
  let merged = SwiftNames(sources: ["struct Part { init(label: Int) {} }"]).merged(
    with: SwiftNames(sources: ["struct Row {}\nextension Part { init(words: Int) {} }"]))
  #expect(merged.types == ["Part", "Row"])
  #expect(merged.signatures == ["Part.init": [["label"], ["words"]]])
}

@Test func aDottedNameThatIsAWholeStringOfTheTypeScriptIsOneTheCodeHas() {
  var other = noOtherNames
  other.typeScriptStrings = ["tile.link"]
  let stale = staleNames(
    in: "Cites `tile.link`, `tile.button`.", swift: SwiftNames(sources: memberSources), other: other
  )
  #expect(stale.map(\.description) == ["1: `tile.button`"])
}

@Test func aMemberTheKitRefusesIsCitedOnlyWhereItsClauseSaysItIsGone() {
  var other = noOtherNames
  other.refused = SwiftNames(refusedIn: [
    "extension Chart {\n  @available(*, unavailable) typealias path = Int\n}"
  ])
  let stale = staleNames(
    in: "Cites `Chart.path`. The unavailable `Chart.path` and `Chart.start`; gone: `Chart.rows`.",
    swift: SwiftNames(sources: memberSources), other: other)
  #expect(
    stale.map(\.description) == [
      "1: `Chart.path`: Chart has no path", "1: `Chart.rows`: Chart has no rows",
    ])
}

/// Each form a refusal is declared in, beside a name of the same type that is declared for use; `sent` and `Row` are both.
private let facesSource = #"""
  public enum Faces {
    public static let servedFiles = 1
    @available(
      *, unavailable, message: "a face is a file of servedFiles, its bytes } the response's"
    )
    public var bytes: [UInt8] { fatalError("unavailable") }
    public var kept: Int { 1 }
    @available(*, unavailable, message: "to: is gone") @_disfavoredOverload
    public static func sent(
      to path: String, by step: (Int) -> Int = { $0 }
    )
      -> Int
    { fatalError("unavailable") }
    public static func sent(at place: Int) {}
    @available(*, unavailable) case plain
    case dated(day: Int)
    @available(*, unavailable) public typealias Old = Int
    public struct Row {}
    @available(*, unavailable) public init(words: String) {}
    public init(label: String) {}
    @available(macOS 15, *) func newer() {}
    @available(iOS, unavailable) func desktop() {}
  }
  @available(*, unavailable)
  extension Faces: ExpressibleByStringLiteral {
    public struct Nested { public var depth: Int { 1 } }
    public init(stringLiteral value: String) {}
  }
  @available(*, unavailable) public struct Row { public struct Cell {} }
  public struct Last {}
  """#

@Test(arguments: [
  ("Faces.bytes", "Faces has no bytes"), ("Faces.plain", "Faces has no plain"),
  ("Faces.Old", "Faces has no Old"), ("Faces.Nested", "Faces has no Nested"),
  ("Faces.sent(to:)", ""), ("Faces(words:)", ""), ("Faces(stringLiteral:)", ""), ("Cell", ""),
  ("Nested.depth", ""),
])
func aNameDeclaredOnlyToRefuseItIsCitedOnlyAsGoneWhateverFileDeclaresIt(
  span: String, absent: String
) {
  var other = noOtherNames
  other.refused = SwiftNames(refusedIn: [facesSource])
  let words =
    "enum Local { static let words = (bytes, plain, Old, Nested, to, words, stringLiteral) }"
  let swift = SwiftNames(sources: [facesSource, words])
  let refusal = "1: `\(span)`\(absent.isEmpty ? "" : ": \(absent)")"
  #expect(
    staleNames(in: "A route sends `\(span)`.", swift: swift, other: other).map(\.description)
      == [refusal])
  #expect(staleNames(in: "Gone: `\(span)`.", swift: swift, other: other) == [])
}

@Test(arguments: [
  "Faces.servedFiles", "Faces.kept", "Faces.sent(at:)", "Faces.dated(day:)", "Faces(label:)",
  "Faces.newer()", "Faces.desktop()", "Faces.Row", "Row", "Last",
])
func aNameDeclaredForUseBesideARefusedOneExists(span: String) {
  var other = noOtherNames
  other.refused = SwiftNames(refusedIn: [facesSource])
  let stale = staleNames(
    in: "A route sends `\(span)`.", swift: SwiftNames(sources: [facesSource]), other: other)
  #expect(stale == [])
}

@Test func aTablesRowInAWithdrawnDecisionIsNotReadUpToABlankLine() {
  let document = """
    1. **Withdrawn by decision 2**: `NoSuchThing`.
    | `NoSuchThing` |
    2. **Live**:
    | `NoSuchPart` |
    3. **Withdrawn by decision 2**: `NoSuchThing`.

    | `NoSuchRow` |
    """
  let stale = staleNames(in: document, swift: SwiftNames(sources: []), other: noOtherNames)
  #expect(stale.map(\.description) == ["4: `NoSuchPart`", "7: `NoSuchRow`"])
}

func publicTypes(in source: String) -> [String] {
  let tokens = lex(source)
  var names: [String] = []
  var depth = 0
  for (index, token) in tokens.enumerated() {
    switch token.code {
    case "{": depth += 1
    case "}": depth -= 1
    case "public":
      let declaration = ["struct", "enum", "class", "protocol", "typealias", "actor"]
      var next = index + 1
      while next < tokens.count, ["final", "indirect"].contains(tokens[next].code) { next += 1 }
      if depth == 0, next + 1 < tokens.count, let keyword = tokens[next].code,
        declaration.contains(keyword), let name = tokens[next + 1].code
      {
        names.append(name)
      }
    default: break
    }
  }
  return names
}

@Test func aStringThatIsABraceOrAKeywordOpensAndDeclaresNothingADocumentCites() {
  let swift = SwiftNames(sources: [
    #"""
    public struct Reader {
      let close = "}"
      let extra = "}"
      public func read(by step: Int) {}
      let first = word == "init" ? made(by: 1) : nil
    }
    let open = "{"
    public struct Part {
      let list = ["func", "(", "case"]
      public init(marks: [String] = ["(", ")", ","], label: Words) {}
    }
    """#
  ])
  #expect(swift.signatures == ["Reader.read": [["by"]], "Part.init": [["marks", "label"]]])
  #expect(swift.types == ["Reader", "Part"])
}

@Test(arguments: [
  ("Cites ``NoSuchThing``.", ["1: `NoSuchThing`"]),
  ("| `NoSuchThing` |\n|---|\n| `a|b` or `NoSuchPart` |", ["1: `NoSuchThing`", "3: `NoSuchPart`"]),
  ("Cites `PillButton(label:label:)`.", ["1: `PillButton(label:label:)`"]),
])
func aSpansFormIsReadAsMarkdownWritesIt(document: String, stale: [String]) {
  let swift = SwiftNames(sources: ["public struct PillButton {\n  public init(label: Words) {}\n}"])
  #expect(staleNames(in: document, swift: swift, other: noOtherNames).map(\.description) == stale)
}

/// By the line of the one left over: which of a paragraph's was to be closed is nothing its text says.
@Test(arguments: [
  ("Cites `Words and `NoSuchThing`.", [1]),
  ("Cites `Words`\nand `NoSuchThing.\n\nThen `Words`.", [2]),
  ("| `Words | `NoSuchThing` |\n| `Words` |\n| `Words |", [1, 3]),
  ("1. **Withdrawn by decision 2**: `NoSuchThing.\n2. **Live**: `NoSuchThing`.", [2]),
  ("Cites ``NoSuchThing`.", [1]),
  ("Cites ``a`b`` and `Words`.\n```text\n`\n```\n", []),
])
func aBacktickThatNoOtherClosesIsFoundByItsLine(document: String, lines: [Int]) {
  #expect(codeSpans(in: document).refused.map(\.line) == lines)
}

@Test(arguments: [
  ("Cites ```Words``` and ```NoSuchThing```.", ["1: `NoSuchThing`"]),
  (
    "```Words``` and `NoSuchThing`,\nthen ```Words``` and `NoSuchPart`.",
    ["1: `NoSuchThing`", "2: `NoSuchPart`"]
  ),
  ("Cites ``a```b`` and `NoSuchThing`.", ["1: `NoSuchThing`"]),
  ("````text\n```swift\n`NoSuchPart`\n```\n````\nCites `NoSuchThing`.", ["6: `NoSuchThing`"]),
])
func aSpanOrABlockEndsAtAsManyBackticksAsItBeganWith(document: String, stale: [String]) {
  let swift = SwiftNames(sources: ["struct Words {}"])
  #expect(codeSpans(in: document).refused.map(\.line) == [])
  #expect(staleNames(in: document, swift: swift, other: noOtherNames).map(\.description) == stale)
}

@Test(arguments: [
  (
    "Cites `Words`.\n\n```text\nCites `NoSuchThing`.\n",
    "3: a block of code that no fence closes: the lines after it are not read; write ``` on a line of its own after its last line, or, where this line was to close a block, give an earlier one the end it lacks"
  ),
  (
    "```text\na\n\nCites `NoSuchThing`.\n\n```swift\nb\n```\n",
    "6: a fence with a language in the block of code that began at line 1: the names between them are not read; close that block with ``` on a line of its own, or, where this line is its text, open and close it with one backtick more"
  ),
  (
    "Cites `Words`,\n\\` and `NoSuchThing`.",
    "2: a backtick after a backslash, which is not read as an escape: the names after it are not read; write the backtick as `` ` ``"
  ),
])
func aDocumentsFormThatWouldHideNamesIsRefusedByItsLine(document: String, refusal: String) {
  #expect(codeSpans(in: document).refused.map { "\($0.line): \($0.problem)" } == [refusal])
}

@Test func aBacktickAfterABackslashInASpanIsTheSpansEnd() {
  let read = codeSpans(in: "A `\\` ends the line, then `Words`.")
  #expect(read.refused.isEmpty)
  #expect(read.spans.map(\.span) == ["\\", "Words"])
}

@Test func everyPublicConsoleTypeIsNamedForTheSet() throws {
  let sources = try files(under: "Sources/CiderConsole", suffix: ".swift")
  let names = try sources.flatMap { try publicTypes(in: repositoryFile($0)) }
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

@Test func aStringThatIsABraceOrAKeywordHidesAndMakesNoPublicType() {
  let source = #"""
    let open = "{"
    public struct Badge {}
    let word = "public"
    struct Hidden {}
    let close = "}"
    public struct ConsoleRow {
      public struct Item {}
    }
    """#
  #expect(publicTypes(in: source) == ["Badge", "ConsoleRow"])
}

/// Decision 77: a minor version of TypedHTML's may refuse what the last one took, and its lint judges this kit's sources
/// in a site's checkout, so an open range breaks the builds of sites on a kit already tagged.
@Test func theKitTakesNoMinorVersionOfTypedHTMLItWasNotMadeFor() throws {
  #expect(
    takesTypedHTMLToItsNextMinor(manifest: try repositoryFile("Package.swift")),
    "Package.swift's range for TypedHTML goes past its next minor version: write .upToNextMinor(from: \"<version>\")"
  )
}

/// Decision 91: scripts/oldest-swift.sh builds a site with the version of the manifest's first line.
@Test func readmePromisesTheOldestSwiftThatPackageSwiftNames() throws {
  let first = try repositoryFile("Package.swift").prefix { $0 != "\n" }
  let named = try #require(
    first.wholeMatch(of: #/\/\/ swift-tools-version: ([0-9]+\.[0-9]+)/#), "\(first)"
  ).output.1
  let promised = try repositoryFile("README.md")
    .matches(of: #/with Swift ([0-9]+(?:\.[0-9]+)*)/#).map(\.output.1)
  #expect(
    promised == [named],
    "README.md is to say once \"with Swift \(named)\", the oldest that Package.swift's first line takes"
  )
}

func takesTypedHTMLToItsNextMinor(manifest: String) -> Bool {
  let asked = requirements(ofPackageAt: "/typed-html.git", in: manifest)
  return !asked.isEmpty
    && asked.allSatisfy { requirement in
      let version = requirement.first { $0.kind == .string }
      return requirement.map(\.code) == [".", "upToNextMinor", "(", "from", ":", nil, ")"]
        && version?.literal?.wholeMatch(of: #/[0-9]+\.[0-9]+\.[0-9]+/#) != nil
    }
}

@Test(arguments: [
  (#".package(url: "https://a.example/typed-html.git", .upToNextMinor(from: "0.16.0"))"#, true),
  (
    #"""
    // .package(url: "https://a.example/typed-html.git", .upToNextMinor(from: "0.16.0"))
    .package(url: "https://a.example/typed-html.git", from: "0.16.0")
    """#, false
  ),
  (
    #"""
    .package(url: "https://a.example/other.git", .upToNextMinor(from: "0.16.0")),
    .package(url: "https://a.example/typed-html.git", .upToNextMajor(from: "0.16.0"))
    """#, false
  ),
  (#"// .package(url: "https://a.example/typed-html.git", .upToNextMinor(from: "0.16.0"))"#, false),
])
func theRangeForTypedHTMLIsReadFromTheManifestsTokens(dependencies: String, holds: Bool) {
  let manifest = "let package = Package(name: \"Kit\", dependencies: [\n\(dependencies)\n])"
  #expect(takesTypedHTMLToItsNextMinor(manifest: manifest) == holds)
}

/// The targets of a manifest that no product takes, by itself or through another target, and whose settings are not
/// `gated`.
func targetsWithoutBackstop(manifest: String) throws -> [String] {
  let calls = try manifestCalls(in: manifest)
  let products = calls.filter(\.isProduct)
  let targets = calls.filter { !$0.isProduct }
  guard !products.isEmpty, !targets.isEmpty else {
    return ["read \(products.count) products and \(targets.count) targets in the manifest"]
  }
  // a site's build compiles the plugins a held target applies, and their tools
  let held = try targetsHeld(
    by: products, among: targets, through: ["dependencies", "plugins"])
  return targets.filter {
    $0.kind != "plugin" && !held.contains($0.name)
      && $0.arguments["swiftSettings"]?.first?.code != "gated"
  }.map(\.name).sorted()
}

/// Decision 99.
@Test func aTargetNoProductHoldsHasTheTypeCheckersBackstop() throws {
  let manifest = try repositoryFile("Package.swift")
  #expect(
    try targetsWithoutBackstop(manifest: manifest) == [],
    "Package.swift: no product holds these targets: write swiftSettings: gated in each")
  #expect(
    gatedHasTheBackstop(manifest: manifest),
    "Package.swift: gated must add .unsafeFlags([\"-Xfrontend\", \"\(backstop)\"]): write let gated = strict + [.unsafeFlags([\"-Xfrontend\", \"\(backstop)\"])]"
  )
}

private let backstop = "-warn-long-expression-type-checking=500"

/// Whether what the manifest names `gated` gives the compiler the flag, whatever else is in it.
func gatedHasTheBackstop(manifest: String) -> Bool {
  let wanted = lex(".unsafeFlags([\"-Xfrontend\", \"\(backstop)\"])").map(\.written)
  let written = (value(ofConstant: "gated", in: lex(manifest)[...]) ?? []).map(\.written)
  return written.indices.contains { written[$0...].starts(with: wanted) }
}

@Test(arguments: [
  (
    #"let gated = strict + [.unsafeFlags(["-Xfrontend", "-warn-long-expression-type-checking=500"])]"#,
    true
  ),
  ("let gated = strict", false),
  ("let gated: [SwiftSetting] = strict  // -warn-long-expression-type-checking=500", false),
  (
    #"let gated = strict + [.unsafeFlags(["-Xfrontend", "-warn-long-expression-type-checking=5000"])]"#,
    false
  ),
  (#"let gated = strict + [.unsafeFlags(["-warn-long-expression-type-checking=500"])]"#, false),
  (
    #"""
    let gated = strict
    let other = strict + [.unsafeFlags(["-Xfrontend", "-warn-long-expression-type-checking=500"])]
    """#, false
  ),
  (
    #"let gated = strict, other = [.unsafeFlags(["-Xfrontend", "-warn-long-expression-type-checking=500"])]"#,
    false
  ),
  (
    #"let gated = [.define("A"), .unsafeFlags(["-Xfrontend", "-warn-long-expression-type-checking=500"])], other = strict"#,
    true
  ),
  (
    #"let other = strict + [.unsafeFlags(["-Xfrontend", "-warn-long-expression-type-checking=500"])]"#,
    false
  ),
])
func whatGatedHoldsIsReadFromTheManifestsTokens(settings: String, holds: Bool) {
  let manifest =
    "let strict: [SwiftSetting] = []\n\(settings)\nlet package = Package(name: \"Kit\")"
  #expect(gatedHasTheBackstop(manifest: manifest) == holds)
}

@Test func aPlantedTargetWithoutTheBackstopIsFound() throws {
  let manifest = """
    let package = Package(
      products: [
        // not "KitTests"
        .library(name: "Kit", targets: ["Kit", "Second"]),
        .plugin(name: "Lint", targets: ["Lint"]),
      ],
      dependencies: [
        .package(name: "one", path: "../one"),
        .package(url: "https://example.com/two.git", from: "1.0.0"),
      ],
      targets: [
        .target(name: "Kit", dependencies: ["Base"], swiftSettings: library),
        .target(name: "Base", swiftSettings: library, plugins: [.plugin(name: "Draw")]),
        .plugin(name: "Draw", capability: .buildTool(), dependencies: ["draw"]),
        .executableTarget(name: "draw", swiftSettings: strict),
        .target(
          name: "Second",
          dependencies: [.target(name: "Third"), .product(name: "Other", package: "other")],
          swiftSettings: library),
        .target(name: "Third", swiftSettings: library),
        // unlike "Reader" and "Other"
        .target(name: "Other", swiftSettings: strict),
        .plugin(name: "Lint", capability: .buildTool(), dependencies: ["lint"]),
        .executableTarget(
          name: "lint", swiftSettings: strict),  // unlike "Reader"
        .target(name: "Reader", swiftSettings: strict),
        .testTarget(name: "KitTests", dependencies: ["Kit"]),
        .testTarget(name: "BaseTests", dependencies: ["Base"], swiftSettings: gated),
      ]
    )
    """
  #expect(try targetsWithoutBackstop(manifest: manifest) == ["KitTests", "Other", "Reader"])
}

/// A constant names a target that another depends on, or the plugin it applies, and declares neither.
@Test(arguments: [
  #"let helper: Target.Dependency = .target(name: "Helper")"#,
  #"let helper: Target.Dependency = .byName(name: "Helper")"#,
  #"let below: [Target.Dependency] = [.target(name: "Helper")], helper = below[0]"#,
  #"let helper = Target.Dependency.target(name: "Helper")"#,
])
func aConstantThatNamesATargetToDependOnIsNoTargetWithoutTheBackstop(constant: String) throws {
  let manifest = """
    \(constant)
    let package = Package(
      products: [.library(name: "Kit", targets: ["Kit"])],
      targets: [
        .target(name: "Kit"),
        .target(name: "Helper", swiftSettings: gated),
        .testTarget(name: "KitTests", dependencies: [helper], swiftSettings: gated),
      ]
    )
    """
  #expect(try targetsWithoutBackstop(manifest: manifest) == [])
}
