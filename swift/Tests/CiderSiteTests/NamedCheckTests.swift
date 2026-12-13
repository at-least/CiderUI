import Foundation
import Repository
import Testing

@testable import generate

/// Decision 94: each value a page gives a part is named for the element that takes it.
private let checkedTypes: Set<String> = [
  "Words", "Words?", "ID", "ID?", "FormName", "FormName?", "LanguageTag", "[Class]",
]

func uncheckedParameters(of partInit: PartInit, in file: SourceFile) throws -> [(
  label: String, name: String, type: String
)] {
  let lines = file.text.split(separator: "\n", omittingEmptySubsequences: false)
  var text = partInit.text
  for call in partInit.text.matches(of: #/Self\.(\w+)\(/#) {
    let opener = "static func \(call.output.1)("
    if let place = lines.firstIndex(where: { $0.contains(opener) }) {
      text += "\n" + (try declaration(in: lines, at: place, path: file.path))
    }
  }
  return try partInit.parameters.filter { checkedTypes.contains($0.type) }.compactMap { parameter in
    let signature = partInit.text.firstMatch(
      of: try Regex(
        "\\b\(parameter.label) (\\w+): \(NSRegularExpression.escapedPattern(for: parameter.type))"))
    let name = signature.flatMap { $0.output[1].substring.map(String.init) } ?? parameter.label
    let written = name == "class" ? "`class`" : name
    // the parameter's name, as `.named(_:at:)` and `pageClasses(_:named:refusing:)` take it
    let checked = text.contains("\"\(partInit.type) \(parameter.label)\"")
    return checked ? nil : (parameter.label, written, parameter.type)
  }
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

/// Decision 131: `everyPartWrittenFromBlankDataIsWrittenAndListsEachRefusal` writes each public type of both sets.
@Test func theBlankDataTestWritesEveryPublicType() throws {
  let path = "swift/Tests/AcceptanceTests/BlankDataTests.swift"
  let test = try repositoryFile(path)
  var misses: [String] = []
  for module in ["CiderSite", "CiderConsole"] {
    for file in try readPartFiles(of: module) {
      for match in file.text.matches(of: #/(?m)^public struct (\w+)/#) {
        let name = String(match.output.1)
        if test.firstMatch(of: try Regex("\\b\(name)(<\\w+>)?\\(")) == nil {
          misses.append("\(file.path): \(path) writes no \(name): add it to everyPart(of:)")
        }
      }
    }
  }
  #expect(misses == [], "\(misses.joined(separator: "\n"))")
}
