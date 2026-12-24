import CiderKit
public import TypedHTML

public struct ConsoleList: FlowPart {
  public let content: [any Flow]

  public init(rows: [Row], fileID: StaticString = #fileID, line: UInt = #line) {
    guard !rows.isEmpty else {
      content = []
      return
    }
    content = [
      Div(
        class: [Kit.list],
        children: rows.map { row in
          var words: [any Phrasing] = []
          if let title = Words(row.title) {
            words.append(
              Span(
                class: [Kit.listTitle], children: [title], fileID: row.site.fileID,
                line: row.site.line))
          }
          words += row.site.optionalSpan(Kit.listDetail, words: row.detail)
          return Div(
            class: [Kit.listRow], children: words.map { $0 as any Flow } + row.children,
            fileID: row.site.fileID, line: row.site.line)
        }, fileID: fileID, line: line)
    ]
  }

  public struct Row: Sendable {
    let title: String
    let detail: Words?
    let children: [any Flow]
    let site: CallSite

    public init(
      title: String, detail: Words? = nil, children: [any Flow] = [],
      fileID: StaticString = #fileID, line: UInt = #line
    ) {
      let site = CallSite(fileID: fileID, line: line)
      self.title = title
      self.detail = detail?.named("ConsoleList.Row detail", at: site)
      self.children = children
      self.site = site
    }
  }
}
