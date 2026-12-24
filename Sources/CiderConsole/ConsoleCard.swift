public import TypedHTML

public struct ConsoleCard: FlowPart {
  public let content: [any Flow]

  public init(
    title: [any Phrasing] = [], actions: [any Phrasing] = [], children: [any Flow] = [],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    guard !title.isEmpty || !actions.isEmpty || !children.isEmpty else {
      content = []
      return
    }
    var blocks: [any Flow] = []
    if !title.isEmpty || !actions.isEmpty {
      var head: [any Flow] = []
      if !title.isEmpty {
        head.append(P(class: [Kit.cardTitle], children: title, fileID: fileID, line: line))
      }
      head += actions.map { $0 as any Flow }
      blocks.append(Div(class: [Kit.cardHeader], children: head, fileID: fileID, line: line))
    }
    content = [Div(class: [Kit.card], children: blocks + children, fileID: fileID, line: line)]
  }
}
