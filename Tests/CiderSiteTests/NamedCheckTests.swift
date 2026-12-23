import Foundation
import Repository
import SourceRules
import Testing

@testable import generate

/// Decision 94: each value a page gives a part is named for the element that takes it.
private let checkedTypes: Set<String> = [
  "Words", "Words?", "ID", "ID?", "FormName", "FormName?", "LanguageTag", "[Class]",
]

func uncheckedParameters(of partInit: PartInit, in file: SourceFile) throws -> [(
  label: String, name: String, type: String
)] {
  let fileTokens = lex(file.text)
  let initTokens = lex(partInit.declaration)
  // the strings of the init and of each `Self.helper(` it calls
  var strings = initTokens
  for index in initTokens.indices.dropLast(3)
  where initTokens[index].text == "Self" && initTokens[index + 1].text == "."
    && initTokens[index + 3].text == "("
  {
    strings += body(ofFunction: initTokens[index + 2].text, in: fileTokens)
  }
  let named = Set(strings.filter { $0.kind == .string }.map(\.text))
  return try partInit.parameters.filter { checkedTypes.contains($0.type) }.compactMap { parameter in
    let signature = partInit.declaration.firstMatch(
      of: try Regex(
        "\\b\(parameter.label) (\\w+): \(NSRegularExpression.escapedPattern(for: parameter.type))"))
    let name = signature.flatMap { $0.output[1].substring.map(String.init) } ?? parameter.label
    let written = name == "class" ? "`class`" : name
    // the parameter's name, as `.named(_:at:)` and `pageClasses(_:named:refusing:)` take it
    return named.contains("\(partInit.type) \(parameter.label)")
      ? nil : (parameter.label, written, parameter.type)
  }
}

/// The tokens of `func <name>(` through its body's closing brace, matched by SourceRules' lexer: a default in its
/// signature counts.
private func body(ofFunction name: String, in tokens: [Token]) -> ArraySlice<Token> {
  guard
    let start = tokens.indices.dropLast().first(where: {
      tokens[$0].text == "func" && tokens[$0 + 1].text == name
    }),
    let open = tokens[start...].firstIndex(where: { $0.text == "{" })
  else { return [] }
  var depth = 0
  for index in open..<tokens.count {
    if tokens[index].text == "{" { depth += 1 }
    if tokens[index].text == "}" { depth -= 1 }
    if depth == 0 { return tokens[start...index] }
  }
  return tokens[start...]
}

@Test(arguments: ["CiderSite", "CiderConsole", "CiderIcons"])
func eachValueAPageGivesAPartIsNamedForItsParameter(module: String) throws {
  var misses: [String] = []
  for file in try readPartFiles(of: module) {
    var types: Set<String> = []
    for partInit in try partInits(in: file, types: &types) {
      for miss in try uncheckedParameters(of: partInit, in: file) {
        let fix =
          miss.type == "[Class]"
          ? "let \(miss.name) = site.pageClasses(\(miss.name), named: \"\(partInit.type) \(miss.label)\", refusing: &refused)"
          : "\(miss.name).named(\"\(partInit.type) \(miss.label)\", at: site)"
        misses.append(
          "\(file.path):\(partInit.line): \(partInit.type)'s init names no \(miss.label) (\(miss.type)): pass the element `\(fix)`"
        )
      }
    }
  }
  #expect(misses == [], "\(misses.joined(separator: "\n"))")
}

private func unchecked(_ text: String) throws -> [String] {
  let file = SourceFile(path: "Part.swift", text: text)
  var types: Set<String> = []
  return try partInits(in: file, types: &types).flatMap {
    try uncheckedParameters(of: $0, in: file).map(\.label)
  }
}

@Test func aValueOfANamedTypeTheInitDoesNotNameIsFound() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(label: Words, id: ID?, class: [Class] = [], href: URLValue) {
        A(children: [label.named("Part label", at: site)])
      }
    }
    """)
  #expect(got == ["id", "class"])
}

@Test func aValueNamedInTheInitOrAHelperItCallsIsNotFound() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(content message: Words, id: ID?, class: [Class] = []) {
        let message = message.named("Part content", at: site)
        let `class` = site.pageClasses(`class`, named: "Part class", refusing: &refused)
        Self.namedID(id)
      }

      static func namedID(_ id: ID?) -> ID? {
        id?.named("Part id", at: site)
      }
    }
    """)
  #expect(got == [])
}

/// The labels whose `""` is a value of HTML's own, apart from nil: an input's empty value, a pattern of nothing, a
/// download named by its URL.
private let labelsWhoseEmptyTextIsAValue: Set<String> = ["value", "pattern", "download"]

/// nil and `""` would both mean none, and `" "` an empty line drawn.
private func optionalStrings(in file: SourceFile) throws -> [String] {
  var types: Set<String> = []
  return try partInits(in: file, types: &types).flatMap { partInit in
    partInit.parameters.filter {
      $0.type == "String?" && !labelsWhoseEmptyTextIsAValue.contains($0.label)
    }.map {
      "\(file.path):\(partInit.line): \(partInit.type)'s \($0.label) is a String?, whose nil and \"\" are two ways to give none: write it \($0.label): Words? = nil, or, where \"\" is a value of its own, add \"\($0.label)\" to labelsWhoseEmptyTextIsAValue in Tests/CiderSiteTests/NamedCheckTests.swift"
    }
  }
}

@Test(arguments: ["CiderSite", "CiderConsole", "CiderIcons"])
func noPublicInitTakesAnOptionalStringForALineOfWords(module: String) throws {
  let found = try readPartFiles(of: module).flatMap(optionalStrings(in:))
  #expect(found == [], "\(found.joined(separator: "\n"))")
}

@Test func anOptionalStringOfAnInitIsRefusedNamingWordsButOneWhoseEmptyTextIsAValue() throws {
  let found = try optionalStrings(
    in: SourceFile(
      path: "Part.swift",
      text: """
        public struct Part: FlowPart {
          public init(title: String, detail: String? = nil, value: String? = nil, help: Words? = nil) {
          }
        }
        """))
  #expect(found.count == 1)
  #expect(
    found.first?.hasPrefix(
      "Part.swift:2: Part's detail is a String?, whose nil and \"\" are two ways to give none: write it detail: Words? = nil"
    ) == true, "\(found)")
}

/// Decision 131: `everyPartWrittenFromBlankDataIsWrittenAndListsEachRefusal` writes each type of both sets that has a
/// public init, one declared inside another by its whole path (`ConsoleSidebar.Section`).
@Test func theBlankDataTestWritesEveryPublicType() throws {
  let path = "Tests/AcceptanceTests/BlankDataTests.swift"
  let test = try repositoryFile(path)
  var misses: [String] = []
  for module in ["CiderSite", "CiderConsole"] {
    for file in try readPartFiles(of: module) {
      var types: Set<String> = []
      for name in Set(try partInits(in: file, types: &types).map(\.type)).sorted() {
        let written = NSRegularExpression.escapedPattern(for: name)
        if test.firstMatch(of: try Regex("\\b\(written)(<\\w+>)?\\(")) == nil {
          misses.append("\(file.path): \(path) writes no \(name): add it to everyPart(of:)")
        }
      }
    }
  }
  #expect(misses == [], "\(misses.joined(separator: "\n"))")
}
