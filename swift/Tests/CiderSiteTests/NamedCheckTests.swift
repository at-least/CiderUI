import Foundation
import Repository
import Testing

@testable import generate

/// Decision 94.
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
    let checked =
      parameter.type == "[Class]"
      ? text.contains("requirePageClasses(\(written), named:")
      : text.contains("check(\(written), named:")
    return checked ? nil : (parameter.label, written, parameter.type)
  }
}

@Test(arguments: ["CiderSite", "CiderConsole", "CiderIcons"])
func eachValueAPageGivesAPartIsCheckedUnderItsParametersName(module: String) throws {
  var misses: [String] = []
  for file in try readPartFiles(of: module, root: repositoryRoot) {
    var types: Set<String> = []
    for partInit in try partInits(in: file, types: &types) {
      for miss in try uncheckedParameters(of: partInit, in: file) {
        let fix =
          miss.type == "[Class]"
          ? "site.requirePageClasses(\(miss.name), named: \"\(partInit.type) \(miss.label)\")"
          : "site.check(\(miss.name), named: \"\(partInit.type) \(miss.label)\")"
        misses.append(
          "\(file.path):\(partInit.line): \(partInit.type)'s init checks no \(miss.label) (\(miss.type)): add `\(fix)` before it builds an element"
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

@Test func aValueOfACheckedTypeTheInitDoesNotCheckIsFound() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(label: Words, id: ID?, class: [Class] = [], href: URLValue) {
        site.check(label, named: "Part label")
      }
    }
    """)
  #expect(got == ["id", "class"])
}

@Test func aValueCheckedInTheInitOrAHelperItCallsIsNotFound() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(content message: Words, id: ID?, class: [Class] = []) {
        site.check(message, named: "Part content")
        site.requirePageClasses(`class`, named: "Part class")
        Self.checkID(id)
      }

      static func checkID(_ id: ID?) {
        site.check(id, named: "Part id")
      }
    }
    """)
  #expect(got == [])
}
