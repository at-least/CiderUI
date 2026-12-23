import CiderKit
public import TypedHTML

public struct ConsoleStatus: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    label: String, detail: Words? = nil, color: ConsoleColor, fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    var refused: [KitRefusal] = []
    let detail = site.optionalLine(detail, named: "ConsoleStatus detail", refusing: &refused)
    var status: [any Phrasing] = [Span(class: [Kit.statusMark], fileID: fileID, line: line)]
    if !label.isEmpty {
      status.append(label)
    }
    content =
      [
        Span(
          class: [Kit.status],
          dataset: [DataAttribute(name: "color", value: color.value, fileID: fileID, line: line)],
          children: status, fileID: fileID, line: line)
      ] + site.optionalSpan(Kit.statusDetail, words: detail) + refused
  }
}
