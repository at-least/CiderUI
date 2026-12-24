import CiderKit
public import TypedHTML

public struct ConsoleStatus: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    label: String, detail: Words? = nil, color: ConsoleColor, fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let detail = detail?.named("ConsoleStatus detail", at: site)
    var status: [any Phrasing] = [Span(class: [Kit.statusMark], fileID: fileID, line: line)]
    if let label = Words(label) {
      status.append(label)
    }
    content =
      [
        Span(
          class: [Kit.status],
          dataset: [DataAttribute(name: "color", value: color.value, fileID: fileID, line: line)],
          children: status, fileID: fileID, line: line)
      ] + site.optionalSpan(Kit.statusDetail, words: detail)
  }
}
