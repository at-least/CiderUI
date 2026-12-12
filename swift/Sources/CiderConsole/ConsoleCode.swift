import CiderKit
import TypedHTML

public struct ConsoleCode: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    id: ID? = nil, class: [Class] = [], scriptData: [ScriptData] = [], children: [any Phrasing],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    site.check(id, named: "ConsoleCode id")
    site.requirePageClasses(`class`, named: "ConsoleCode class")
    content = [
      Code(
        id: id, class: [Kit.code] + `class`, dataset: scriptData.map(\.attribute),
        children: children, fileID: fileID, line: line)
    ]
  }

  /// Refuses no name: console-code.css selects no `data-*`.
  public struct ScriptData: Sendable {
    let attribute: DataAttribute

    public init(
      name: StaticString, value: String, fileID: StaticString = #fileID, line: UInt = #line
    ) {
      attribute = DataAttribute(name: name, value: value, fileID: fileID, line: line)
    }
  }
}
