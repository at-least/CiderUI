import CiderKit
public import TypedHTML

public struct ConsoleTable<Row>: FlowPart {
  public let content: [any Flow]
  /// For a reply that swaps the rows, beside whatever else it holds: the body by its id, out of band, in a
  /// `<template>`. It keeps every trigger of the body's `hx:`, and htmx fires `load` on each body it swaps in, `revealed`
  /// and `intersect` on each that is in view, so one with `.load`, `.revealed` or `.intersect` asks again after each swap:
  /// give the table made for the reply a `ConsoleTableBody` whose `hx:` has none of the three.
  public let bodySwap: ConsoleTableBodySwap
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
    let rows = rows.map { Self.row($0, columns: columns, site: site) }
    content = [
      Table(
        class: [Kit.table],
        dataset: [DataAttribute(name: "stack", value: "", fileID: fileID, line: line)],
        head: head, rows: .bodies([body.tbody(rows: rows, hx: body.hx)]), fileID: fileID, line: line
      ),
      body.refused,
    ]
    bodySwap = ConsoleTableBodySwap(body, rows: rows, tableSite: site)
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
  /// Decision 131: the table and its body's swap write them in their content.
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

  func tbody(rows: [Tr], hx: Hx?) -> Tbody {
    Tbody(id: id, class: `class`, hx: hx, rows: rows, fileID: site.fileID, line: site.line)
  }
}

/// Decision 124: a table's rows for a reply that swaps them, which the table makes as its `bodySwap`. HTML's parser drops
/// a `<tbody>` that follows another element, and keeps one in a `<template>`, which htmx takes out of the reply.
public struct ConsoleTableBodySwap: FlowPart {
  public let content: [any Flow]

  init(_ body: ConsoleTableBody, rows: [Tr], tableSite: CallSite) {
    let swap =
      body.hx?.swappingOOB(.replace, fileID: body.site.fileID, line: body.site.line)
      ?? Hx(swapOOB: .replace)
    guard let id = body.id else {
      // at the table's line, as a body the page gave none of has the kit's
      var refused = body.refused
      tableSite.refuse(
        "ConsoleTable bodySwap: the table's body has no id, by which htmx finds the body to swap: give the table body: ConsoleTableBody(id:), of one id in the page and in the reply",
        into: &refused)
      content = [refused, Self.refusals(of: body, swap: swap)]
      return
    }
    // htmx makes the selector # of an empty id, which throws before it writes what else the reply holds
    guard id != "" else {
      content = [KitRefusal(refusing: id), body.refused, Self.refusals(of: body, swap: swap)]
      return
    }
    content = [
      Template(
        children: [body.tbody(rows: rows, hx: swap)], fileID: tableSite.fileID,
        line: tableSite.line),
      body.refused,
    ]
  }

  /// Decision 131: what TypedHTML refuses of a body that is not written, which no element takes.
  private static func refusals(of body: ConsoleTableBody, swap: Hx) -> [KitRefusal] {
    body.class.map { KitRefusal(refusing: $0) }
      + [KitRefusal(refusing: swap, fileID: body.site.fileID, line: body.site.line)]
  }
}

public struct ConsoleTableCell: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    label: String, href: URLValue? = nil, detail: Words? = nil, fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let detail = detail?.named("ConsoleTableCell detail", at: site)
    var words: [any Phrasing] = []
    if let href {
      // Decision 74: a blank name still links, its words the table's mark for none (decision 97).
      let text: Words = Words(label) ?? "—"
      words.append(
        A(href: href, class: [Kit.tableLink], children: [text], fileID: fileID, line: line))
    } else if !label.isEmpty {
      words.append(label)
    }
    content = words + site.optionalSpan(Kit.tableDetail, words: detail)
  }
}
