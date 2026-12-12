import Foundation
import Repository
import Testing

@testable import generate

@Test(arguments: refusals.map(\.module))
func theRefusalsAreWhatTheGeneratorWritesNow(module: String) throws {
  let refusal = try #require(refusals.first { $0.module == module })
  let got = try repositoryFile(refusal.generatedPath)
  // a Bool, so a failure prints the fix and not both files
  let isFresh =
    try got == refusal.source(files: readPartFiles(of: refusal.module, root: repositoryRoot))
  #expect(
    isFresh,
    "\(refusal.generatedPath) is stale: run swift run generate (in a new checkout after npm ci and npm run dist)"
  )
}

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
  #expect(throws: SpecError(description: "an init outside a type: public init(label: Words) {")) {
    try partInits(
      in: SourceFile(path: "Part.swift", text: "public init(label: Words) {\n}"), types: &types)
  }
}

@Test(arguments: ["public init<T>(label: T) {", "public init?(label: Words) {"])
func anInitTheReaderCannotReadStopsTheGenerator(line: String) {
  var types: Set<String> = []
  #expect(
    throws: SpecError(
      description:
        "Part.swift:2: a part's public init is read as `public init(` on one line, so its refusals are written: give it no generic parameters and no `?`, or make it not public"
    )
  ) {
    try partInits(
      in: SourceFile(path: "Part.swift", text: "public struct Part {\n  \(line)\n  }\n}"),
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

@Test func aDeclarationWithNoClosingBraceAtItsIndentationIsRefused() {
  let file = SourceFile(
    path: "Part.swift",
    text: """
      public struct Part: FlowPart {
        public init(label: Words) {
          self.label = label
      }
      """)
  var types: Set<String> = []
  #expect(
    throws: SpecError(
      description:
        "Part.swift:2: the declaration has no closing brace at its indentation, a line of its own that is }, as swift-format writes it: run swift/scripts/swift-format.sh format"
    )
  ) { try partInits(in: file, types: &types) }
}

private let pillRules = Refusals(
  module: "Kit", imports: ["CiderIcons", "TypedHTML"],
  requiredPhrases: ["Pill.action": ".link(\"/path\")"],
  substitutions: [
    Substitution(
      type: "Pill", label: "action", written: ["href: URLValue"],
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
      // Code generated by `swift run generate` from swift/Sources/Kit's parts. DO NOT EDIT.

      import CiderIcons
      import TypedHTML

      extension Pill {
        @available(*, unavailable, message: "label takes Words, not a String: pass along the Words the text was made as, or write \"\\(text)\" for a String known never to be empty")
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

private func twins(of text: String, phrases: [String: String] = [:]) throws -> String {
  try Refusals(module: "Kit", imports: [], requiredPhrases: phrases, substitutions: [])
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

@Test func anOptionalValueHasAnOptionalStringTwin() throws {
  let source = try twins(
    of: """
      public struct Part: FlowPart {
        public init(label: Words? = nil) {
        }
      }
      """)
  #expect(source.contains("    label: String?\n"))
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
    module: "Kit", imports: ["TypedHTML"], requiredPhrases: [:],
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
    module: "Kit", imports: ["TypedHTML"],
    requiredPhrases: pillRules.requiredPhrases.merging(["Pill.size": ".small"]) { $1 },
    substitutions: pillRules.substitutions)
  #expect(
    throws: SpecError(
      description: "Kit's requiredPhrases name no required parameter: [\"Pill.size\"]")
  ) { try phrase.source(files: [pillFile]) }
  let substitution = Refusals(
    module: "Kit", imports: ["TypedHTML"], requiredPhrases: pillRules.requiredPhrases,
    substitutions: pillRules.substitutions + [
      Substitution(type: "Pill", label: "icon", written: ["icon: any Phrasing"], message: "")
    ])
  #expect(throws: SpecError(description: "Kit's substitutions name no parameter: [\"Pill.icon\"]"))
  {
    try substitution.source(files: [pillFile])
  }
}

@Test func aSubstitutionOfAnotherTypesLabelStopsTheGenerator() {
  let rules = Refusals(
    module: "Kit", imports: ["TypedHTML"], requiredPhrases: pillRules.requiredPhrases,
    substitutions: pillRules.substitutions + [
      Substitution(type: "Badge", label: "label", written: ["text: String"], message: "")
    ])
  #expect(
    throws: SpecError(description: "Kit's substitutions name no parameter: [\"Badge.label\"]")
  ) {
    try rules.source(files: [pillFile])
  }
}
