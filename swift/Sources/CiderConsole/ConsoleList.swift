import CiderKit
public import TypedHTML

public struct ConsoleList: FlowPart {
  public let content: [any Flow]

  public init(rows: [Row], fileID: StaticString = #fileID, line: UInt = #line) {
    guard !rows.isEmpty else {
      content = []
      return
    }
    let site = CallSite(fileID: fileID, line: line)
    content = [
      Div(
        class: [Kit.list],
        children: rows.map { row in
          let words =
            site.optionalSpan(Kit.listTitle, words: row.title)
            + site.optionalSpan(Kit.listDetail, words: row.detail)
          return Div(
            class: [Kit.listRow], children: words.map { $0 as any Flow } + row.children,
            fileID: fileID, line: line)
        }, fileID: fileID, line: line)
    ]
  }

  public struct Row: Sendable {
    let title: String
    let detail: String?
    let children: [any Flow]

    public init(title: String, detail: String? = nil, children: [any Flow] = []) {
      self.title = title
      self.detail = detail
      self.children = children
    }
  }
}
