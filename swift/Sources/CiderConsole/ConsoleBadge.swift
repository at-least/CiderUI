import CiderKit
public import TypedHTML

public struct ConsoleBadge: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    label: String, color: ConsoleColor? = nil, fileID: StaticString = #fileID, line: UInt = #line
  ) {
    guard !label.isEmpty else {
      content = []
      return
    }
    content = [
      Span(
        class: [Kit.badge],
        dataset: color.map {
          [DataAttribute(name: "color", value: $0.value, fileID: fileID, line: line)]
        }
          ?? [], children: [label], fileID: fileID, line: line)
    ]
  }
}
