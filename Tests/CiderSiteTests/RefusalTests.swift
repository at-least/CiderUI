import Foundation
import Repository
import SourceRules
import Testing

@testable import generate

@Test func anInitIsReadWithItsTypesPathAndEachParameter() throws {
  var types: Set<String> = []
  let inits = try partInits(
    in: SourceFile(
      path: "Part.swift",
      text: #"""
        public struct Part: FlowPart {
          public init(
            content message: Content, label: Words = "a, \"b)", fileID: StaticString = #fileID,
            cell: @escaping @Sendable (Row) -> (any Flow)?
          ) {
          }

          public struct Item: Sendable {
            public init(href: URLValue, icon: [Class: (Int, Int)]) {
            }
          }
        }

        extension Part.Item {
          public init(action: Action) {
          }
        }
        """#), types: &types)
  #expect(types == ["Part", "Part.Item"])
  #expect(inits.map(\.type) == ["Part", "Part.Item", "Part.Item"])
  #expect(
    inits.first?.parameters == [
      Parameter(label: "content", type: "Content", defaultText: ""),
      Parameter(label: "label", type: "Words", defaultText: #" = "a, \"b)""#),
      Parameter(label: "fileID", type: "StaticString", defaultText: " = #fileID"),
      Parameter(label: "cell", type: "@escaping @Sendable (Row) -> (any Flow)?", defaultText: ""),
    ])
  #expect(inits.dropFirst().first?.parameters.map(\.type) == ["URLValue", "[Class: (Int, Int)]"])
}

/// As the compiler reads the literal, by scalars: U+0301 after a quote or a backslash makes it another `Character`.
@Test(
  arguments: [
    (#"a "b" \c"#, #""a \"b\" \\c""#),
    ("a \"\u{301}b", "\"a \\\"\u{301}b\""),
    ("a \\\u{301}b", "\"a \\\\\u{301}b\""),
  ])
func aSwiftLiteralOfATextEscapesEachQuoteAndBackslash(text: String, want: String) {
  let literal = swiftLiteral(text)
  #expect(Array(literal.unicodeScalars) == Array(want.unicodeScalars))
  let tokens = lex(literal)
  #expect(tokens.count == 1, "the literal ends before its text does: \(tokens.map(\.written))")
  let read = tokens.first?.literalSegments().map(\.text) ?? []
  #expect(read.map { Array($0.unicodeScalars) } == [Array(text.unicodeScalars)])
}

@Test func aClosureARawStringAndACommentInAnInitAreReadAsSwiftReadsThem() throws {
  var types: Set<String> = []
  let inits = try partInits(
    in: SourceFile(
      path: "Part.swift",
      text: ##"""
        public struct Part: FlowPart {
          public init(
            order: @Sendable (Row, Row) -> Bool = { a, b in a.rank < b.rank },  // by rank, then name
            label: Words = #"a "b", (c"#,
            map: Dictionary<String, [Int] > = [:]
          ) {
          }
        }
        """##), types: &types)
  #expect(
    inits.first?.parameters == [
      Parameter(
        label: "order", type: "@Sendable (Row, Row) -> Bool",
        defaultText: " = { a, b in a.rank < b.rank }"),
      Parameter(label: "label", type: "Words", defaultText: ##" = #"a "b", (c"#"##),
      Parameter(label: "map", type: "Dictionary<String, [Int] >", defaultText: " = [:]"),
    ])
}

@Test func aNestedTypesBareNameOfAnOuterTypeIsWrittenWhole() {
  let types: Set<String> = [
    "GlobalNav", "GlobalNav.Action", "GlobalNav.Link", "GlobalNav.Link.Kind",
  ]
  let action = Parameter(label: "action", type: "Action", defaultText: " = .link(\"Action\")")
  #expect(
    action.written(qualifying: "GlobalNav.Link", types: types)
      == #"action: GlobalNav.Action = .link("Action")"#)
  let kind = Parameter(label: "kind", type: "Kind?", defaultText: "")
  #expect(kind.written(qualifying: "GlobalNav.Link", types: types) == "kind: Kind?")
}

@Test func aNestedTypesOwnNameIsNotQualified() {
  let types: Set<String> = [
    "GlobalNav", "GlobalNav.Action", "GlobalNav.Link", "GlobalNav.Link.Action",
  ]
  let action = Parameter(label: "action", type: "Action", defaultText: "")
  #expect(action.written(qualifying: "GlobalNav.Link", types: types) == "action: Action")
}

@Test func anInitAfterANestedTypeIsTheOuterTypes() throws {
  var types: Set<String> = []
  let inits = try partInits(
    in: SourceFile(
      path: "Part.swift",
      text: """
        public struct Part: FlowPart {
          public struct Item: Sendable {
            public init(label: Words) {
            }
          }

          public init(items: [Item]) {
          }
        }
        """), types: &types)
  #expect(inits.map(\.type) == ["Part.Item", "Part"])
}

@Test func anInitOutsideATypeStopsTheGenerator() {
  var types: Set<String> = []
  #expect(throws: SpecError(description: "Part.swift:1: an init outside a type")) {
    try partInits(
      in: SourceFile(path: "Part.swift", text: "public init(label: Words) {\n}"), types: &types)
  }
}

@Test(arguments: [
  ("  public init<T>(label: T) {\n  }", 2, "it has generic parameters"),
  ("  public init?(label: Words) {\n  }", 2, "it is failable (init?)"),
  (
    "  #if os(Linux)\n    public init(label: Words) {\n    }\n  #endif", 3,
    "it is declared under #if"
  ),
])
func anInitTheReaderCannotReadStopsTheGenerator(declaration: String, line: Int, reason: String) {
  var types: Set<String> = []
  #expect(
    throws: SpecError(
      description:
        "Part.swift:\(line): a part's public init is not read, as \(reason), so its refusals would go unwritten: give it no generic parameters, no `?` and no #if, or make it not public"
    )
  ) {
    try partInits(
      in: SourceFile(path: "Part.swift", text: "public struct Part {\n\(declaration)\n}"),
      types: &types)
  }
}

@Test func aGenericTypeIsNamedWithoutItsParameters() throws {
  var types: Set<String> = []
  let inits = try partInits(
    in: SourceFile(
      path: "Table.swift",
      text: """
        public struct Table<Row>: FlowPart {
          public init(rows: [Row]) {
          }
        }
        """), types: &types)
  #expect(types == ["Table"])
  #expect(inits.map(\.type) == ["Table"])
}

private let pillRules = Refusals(
  module: "Kit", requiredPhrases: ["Pill.action": ".link(\"/path\")"],
  substitutions: [
    Substitution(
      type: "Pill", label: "action", written: [Parameter(label: "href", type: "URLValue")],
      message: "a pill links by action: .link(\"/path\")")
  ])

private let pillFile = SourceFile(
  path: "Pill.swift",
  text: """
    public struct Pill: FlowPart {
      public init(label: Words, action: Action) {
        self.label = label
      }
    }
    """)

@Test func eachMistakeOfAnInitIsAnUnavailableTwinUnderTheSetsImports() throws {
  #expect(
    try pillRules.source(files: [pillFile]) == #"""
      // Code generated by `swift run generate` from Sources/Kit's parts. DO NOT EDIT.

      public import TypedHTML

      extension Pill {
        @available(*, unavailable, message: \#(swiftLiteral(stringForWordsMessage(label: "label"))))
        public init(
          label: String,
          action: Action
        ) {
          fatalError("unavailable")
        }

        @available(*, unavailable, message: "Pill requires action: .link(\"/path\")")
        public init(
          label: Words
        ) {
          fatalError("unavailable")
        }

        @available(*, unavailable, message: "a pill links by action: .link(\"/path\")")
        public init(
          label: Words,
          href: URLValue
        ) {
          fatalError("unavailable")
        }
      }

      """#)
}

/// One mistake has one sentence, whether a part of the kit's or an element of TypedHTML's is given the `String`.
@Test func theSentenceOfAStringForWordsIsTypedHTMLs() throws {
  let path = ".build/checkouts/typed-html/Sources/TypedHTML/Elements.generated.swift"
  let theirs = try repositoryFile(path).split(separator: "\n")
    .first { $0.contains("message: \"title takes Words, not a String: ") }
  let ours = "message: \(swiftLiteral(stringForWordsMessage(label: "title"))))"
  #expect(
    theirs?.hasSuffix(ours) == true,
    "\(path) says \(theirs ?? "nothing of it under title"): write its words in stringForWordsMessage(label:) of Sources/generate/Refusals.swift, then npm run generate"
  )
}

/// The console's controls write it by hand, once for each function that takes one.
@Test func theSentenceOfAStringForAnAutocompleteIsTypedHTMLs() throws {
  let start = "\"autocomplete takes an Autocomplete, not a String: "
  func sentences(in path: String) throws -> [String] {
    try repositoryFile(path).split(separator: "\n").compactMap { line in
      line.range(of: start).map { String(line[$0.lowerBound...]) }
    }
  }
  let ours = swiftLiteral(autocompleteIsNoString)
  let path = ".build/checkouts/typed-html/Sources/TypedHTML/Elements.generated.swift"
  let theirs = Set(try sentences(in: path))
  #expect(
    theirs == [ours + ")"],
    "\(path) says \(theirs): write its words in autocompleteIsNoString of Sources/generate/Refusals.swift, then npm run generate"
  )
  let console = "Sources/CiderConsole/Refusals.swift"
  let controls = try sentences(in: console)
  #expect(
    controls == [ours, ours, ours],
    "\(console) says \(controls), where each of its three functions that take an autocomplete: String? is to say \(ours)"
  )
}

@Test func aCaseThatTakesWordsHasAStringTwinOfTheSameSentence() throws {
  let source = try Refusals(
    module: "Kit", requiredPhrases: [:], substitutions: [],
    wordsCases: [WordsCase(type: "Field.Validity", name: "error")]
  ).source(files: [])
  #expect(
    source.hasSuffix(
      """
      extension Field.Validity {
        @available(*, unavailable, message: \(swiftLiteral(stringForWordsMessage(label: "error"))))
        public static func error(_ text: String) -> Self {
          fatalError("unavailable")
        }
      }

      """), "\(source)")
}

private func twins(of text: String, phrases: [String: String] = [:]) throws -> String {
  try Refusals(module: "Kit", requiredPhrases: phrases, substitutions: [])
    .source(files: [SourceFile(path: "Part.swift", text: text)])
}

@Test(arguments: [
  ("Words", "label takes Words, not a String"), ("ID", "label takes an ID, not a String"),
  ("URLValue", "label takes a URLValue, not a String"),
  ("FormName", "label takes a FormName, not a String"),
  ("LanguageTag", "label takes a LanguageTag, not a String"),
])
func eachValueMadeFromALiteralHasAStringTwinNamingItsType(type: String, message: String) throws {
  let source = try twins(
    of: """
      public struct Part: FlowPart {
        public init(label: \(type)) {
        }
      }
      """)
  #expect(source.contains("message: \"\(message)"))
  #expect(source.contains("    label: String\n"))
}

@Test(arguments: [
  ("Words?", "text.flatMap { Words($0) }"), ("ID?", #"text.map { "\($0)" }"#),
  ("URLValue?", "text.map { URLValue($0) }"), ("FormName?", #"text.map { "\($0)" }"#),
  ("LanguageTag?", #"text.map { "\($0)" }"#),
])
func anOptionalValueHasAnOptionalStringTwinThatNamesTheFixOfOne(type: String, fix: String) throws {
  let source = try twins(
    of: """
      public struct Part: FlowPart {
        public init(label: \(type) = nil) {
        }
      }
      """)
  #expect(source.contains("    label: String?\n"))
  #expect(source.contains(String(swiftLiteral("; for a String?, " + fix).dropFirst()) + ")\n"))
}

/// Of the sentences in a set's refusals, each type's fix of a `String?` and the parameters it is said of.
private func optionalTextFixes(in refusals: String) -> [(labels: Set<String>, fix: String)] {
  var labels: [String: Set<String>] = [:]
  for line in refusals.split(separator: "\n") {
    let message = line.replacing("\\\"", with: "\"").replacing("\\\\", with: "\\")
    guard
      let said = message.firstMatch(
        of:
          #/message: "(\w+) takes (an? )?(\w+), not a String: .*(?:; for|, or, where text is) a String\?, (.+? \})(?:: nil where HTML has no such field)?"\)?$/#
      )
    else { continue }
    labels["\(said.3) \(said.4)", default: []].insert(String(said.1))
  }
  return labels.map { (labels: $1, fix: String($0.drop { $0 != " " }.dropFirst())) }
}

/// A fixture of Tests/CompileFail shows what is refused and not that the fix it is told compiles, which this does.
@Test func eachFixOfAnOptionalTextIsCompiledInACall() throws {
  let path = "Tests/AcceptanceTests/OptionalTextTests.swift"
  let calls = try repositoryFile(path)
  let generated = try refusals.map { try repositoryFile($0.generatedPath) }.joined()
  let fixes = optionalTextFixes(in: generated)
  #expect(fixes.count == 5, "read \(fixes)")
  for (labels, fix) in fixes {
    // an autocomplete's refusal is of a String alone, and no Substring has its words
    let ofASubstring = fix.replacing("text.", with: "text.map { String($0) }.", maxReplacements: 1)
    for written in labels == ["autocomplete"] ? [fix] : [fix, ofASubstring] {
      #expect(
        labels.contains { calls.contains("\($0): \(written)") },
        "\(path) gives none of \(labels.sorted()) \(written), which their refusal names: write a call that does, on one line"
      )
    }
  }
}

@Test func theFixOfASubstringIsSaidOfAnOptionalOneWhereOneIsTaken() throws {
  func several(_ type: String) throws -> String {
    try twins(
      of: """
        public struct Part: FlowPart {
          public init(label: Words, id: \(type) = "a") {
          }
        }
        """)
  }
  let start = "message: \"each of these that is given a String or a Substring takes another type "
  let ofOne = "(of a Substring, write String(text) where text stands here"
  #expect(try several("ID").contains(start + ofOne + "): label takes Words"))
  #expect(
    try several("ID?").contains(
      start + ofOne
        + #", and of a Substring?, text.map { String($0) } where it stands after \"for a String?\"): label takes Words"#
    ))
}

@Test func oneAtLeastWrittenAsOneListHasATwin() throws {
  let source = try twins(
    of: """
      public struct Nav: FlowPart {
        public init(link: Link, otherLinks: [Link] = []) {
        }
      }
      """, phrases: ["Nav.link": "the first Link"])
  #expect(
    source.contains(
      """
        @available(*, unavailable, message: "Nav takes link: the first and otherLinks: the rest, so it has one at least")
        public init(
          links: [Link]
        ) {
      """))
}

@Test func aParameterWithADefaultIsNotRequired() throws {
  let source = try twins(
    of: """
      public struct Part: FlowPart {
        public init(action: Action = .button()) {
        }
      }
      """)
  #expect(!source.contains("requires"))
}

@Test func aRequiredParameterAnotherInitTakesTheCallWithoutHasNoTwin() throws {
  let source = try twins(
    of: """
      public struct Part: FlowPart {
        public init(hx: Hx? = nil) {
        }
        public init(hx: Hx, confirm: Confirm) {
        }
      }
      """, phrases: ["Part.hx": "the request"])
  #expect(source.contains("Part requires hx: the request"))
  #expect(!source.contains("requires confirm"))
}

@Test func aRequiredParameterWithNoPhraseStopsTheGenerator() {
  let rules = Refusals(
    module: "Kit", requiredPhrases: [:],
    substitutions: pillRules.substitutions)
  #expect(
    throws: SpecError(
      description:
        "Pill.action is required: add to Kit's requiredPhrases how its value is written, for the refusal of a call without it"
    )
  ) { try rules.source(files: [pillFile]) }
}

@Test func aPhraseOrASubstitutionNoInitTakesStopsTheGenerator() {
  let phrase = Refusals(
    module: "Kit",
    requiredPhrases: pillRules.requiredPhrases.merging(["Pill.size": ".small"]) { $1 },
    substitutions: pillRules.substitutions)
  #expect(
    throws: SpecError(
      description: "Kit's requiredPhrases name no required parameter: [\"Pill.size\"]")
  ) { try phrase.source(files: [pillFile]) }
  let substitution = Refusals(
    module: "Kit", requiredPhrases: pillRules.requiredPhrases,
    substitutions: pillRules.substitutions + [
      Substitution(
        type: "Pill", label: "icon", written: [Parameter(label: "icon", type: "any Phrasing")],
        message: "")
    ])
  #expect(throws: SpecError(description: "Kit's substitutions name no parameter: [\"Pill.icon\"]"))
  {
    try substitution.source(files: [pillFile])
  }
}

@Test func aSubstitutionOfAnotherTypesLabelStopsTheGenerator() {
  let rules = Refusals(
    module: "Kit", requiredPhrases: pillRules.requiredPhrases,
    substitutions: pillRules.substitutions + [
      Substitution(
        type: "Badge", label: "label", written: [Parameter(label: "text", type: "String")],
        message: "")
    ])
  #expect(
    throws: SpecError(description: "Kit's substitutions name no parameter: [\"Badge.label\"]")
  ) {
    try rules.source(files: [pillFile])
  }
}
