import CiderKit
public import TypedHTML

public struct ConsoleTable<Row>: FlowPart {
  public let content: [any Flow]
  /// For a reply that swaps the rows.
  public let tbody: Tbody
  let columns: [ConsoleTableColumn<Row>]

  public init(
    column: ConsoleTableColumn<Row>, otherColumns: [ConsoleTableColumn<Row>] = [], rows: [Row],
    body: ConsoleTableBody = ConsoleTableBody(), fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let columns = [column] + otherColumns
    let site = CallSite(fileID: fileID, line: line)
    let head = Thead(
      rows: [
        Tr(
          cells: columns.map { column in
            Th(
              scope: .col, class: column.figureClass, children: [column.label],
              fileID: column.site.fileID, line: column.site.line)
          }, fileID: fileID, line: line)
      ], fileID: fileID, line: line)
    let tbody = Tbody(
      id: body.id, class: body.class, hx: body.hx,
      rows: rows.map { Self.row($0, columns: columns, site: site) }, fileID: body.site.fileID,
      line: body.site.line)
    content = [
      Table(
        class: [Kit.table],
        dataset: [DataAttribute(name: "stack", value: "", fileID: fileID, line: line)],
        head: head, rows: .bodies([tbody]), fileID: fileID, line: line),
      body.refused,
    ]
    self.tbody = tbody
    self.columns = columns
  }

  public func row(_ row: Row, fileID: StaticString = #fileID, line: UInt = #line) -> Tr {
    Self.row(row, columns: columns, site: CallSite(fileID: fileID, line: line))
  }

  private static func row(_ row: Row, columns: [ConsoleTableColumn<Row>], site: CallSite) -> Tr {
    Tr(
      cells: columns.enumerated().map { place, column in
        let dataset =
          place > 0
          ? [
            DataAttribute(
              name: "label", value: column.label, fileID: column.site.fileID,
              line: column.site.line)
          ] : []
        return Td(
          class: column.figureClass, dataset: dataset, children: [column.cell(row) ?? "—"],
          fileID: column.site.fileID, line: column.site.line)
      }, fileID: site.fileID, line: site.line)
  }
}

public struct ConsoleTableColumn<Row>: Sendable {
  let label: Words
  let isFigure: Bool
  let cell: @Sendable (Row) -> (any Flow)?
  let site: CallSite

  public init(
    label: Words, isFigure: Bool = false, fileID: StaticString = #fileID, line: UInt = #line,
    cell: @escaping @Sendable (Row) -> (any Flow)?
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let label = label.named("ConsoleTableColumn label", at: site)
    self.label = label
    self.isFigure = isFigure
    self.cell = cell
    self.site = site
  }

  var figureClass: [Class] {
    isFigure ? [Kit.tableFigure] : []
  }
}

public struct ConsoleTableBody: Sendable {
  let id: ID?
  let `class`: [Class]
  let hx: Hx?
  let site: CallSite
  /// Decision 131: the table writes them in its content.
  let refused: [KitRefusal]

  public init(
    id: ID? = nil, class: [Class] = [], hx: Hx? = nil, fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    var refused: [KitRefusal] = []
    self.id = id?.named("ConsoleTableBody id", at: site)
    self.class = site.pageClasses(`class`, named: "ConsoleTableBody class", refusing: &refused)
    self.hx = hx
    self.site = site
    self.refused = refused
  }
}

public struct ConsoleTableCell: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    label: String, href: URLValue? = nil, detail: Words? = nil, fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    var refused: [KitRefusal] = []
    let detail = site.optionalLine(detail, named: "ConsoleTableCell detail", refusing: &refused)
    var words: [any Phrasing] = []
    if let href {
      // Decision 74: a blank name still links, its words the table's mark for none (decision 97).
      let text: Words = Words(label) ?? "—"
      words.append(
        A(href: href, class: [Kit.tableLink], children: [text], fileID: fileID, line: line))
    } else if !label.isEmpty {
      words.append(label)
    }
    content = words + site.optionalSpan(Kit.tableDetail, words: detail) + refused
  }
}
