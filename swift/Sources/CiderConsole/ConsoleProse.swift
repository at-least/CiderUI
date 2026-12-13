import CiderKit
public import TypedHTML

public struct ConsoleProse: FlowPart {
  public let content: [any Flow]

  public init(children: [any Flow], fileID: StaticString = #fileID, line: UInt = #line) {
    content = [Div(class: [Kit.prose], children: children, fileID: fileID, line: line)]
  }
}
