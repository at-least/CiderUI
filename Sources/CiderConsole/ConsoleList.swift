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
          if !row.title.isEmpty {
            words.append(
              Span(
                class: [Kit.listTitle], children: [row.title], fileID: row.site.fileID,
                line: row.site.line))
          }
          words += row.site.optionalSpan(Kit.listDetail, words: row.detail)
          return Div(
            class: [Kit.listRow], children: words.map { $0 as any Flow } + row.children,
            fileID: row.site.fileID, line: row.site.line)
        }, fileID: fileID, line: line),
      rows.flatMap(\.refused),
    ]
  }

  public struct Row: Sendable {
    let title: String
    let detail: Words?
    let children: [any Flow]
    let site: CallSite
    /// Decision 131: the list writes them in its content.
    let refused: [KitRefusal]

    public init(
      title: String, detail: Words? = nil, children: [any Flow] = [],
      fileID: StaticString = #fileID, line: UInt = #line
    ) {
      let site = CallSite(fileID: fileID, line: line)
      var refused: [KitRefusal] = []
      self.title = title
      self.detail = site.optionalLine(detail, named: "ConsoleList.Row detail", refusing: &refused)
      self.children = children
      self.site = site
      self.refused = refused
    }
  }
}
