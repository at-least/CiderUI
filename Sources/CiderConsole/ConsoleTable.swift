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
      )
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

  public init(
    id: ID? = nil, class: [Class] = [], hx: Hx? = nil, fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    self.id = id?.named("ConsoleTableBody id", at: site)
    self.class = `class`.map { $0.named("ConsoleTableBody class", at: site) }
    self.hx = hx
    self.site = site
  }

  /// The body's `hx:` with the swap. htmx loses a body that it is told both to keep and to replace, and TypedHTML's
  /// refusal names a `Tbody` and a swap, which the page did not write. An `Hx` tells no kit whether it holds `preserve:`,
  /// nor gives itself without it (decision 92), so an element that takes the swap alone is asked, which refuses more than
  /// the `Hx` itself is refused for where it does, and the swap is then all that is written of the `hx:`.
  func swap(refusing refused: inout [KitRefusal]) -> Hx {
    guard let hx else { return Hx(swapOOB: .replace) }
    let swap = hx.swappingOOB(.replace, fileID: site.fileID, line: site.line)
    let ofTheHx = KitRefusal(refusing: swap, fileID: site.fileID, line: site.line)
    let ofItsElement = Span(id: "asked", hx: swap, children: []).render().refusals
    guard ofItsElement.count > ofTheHx.render().refusals.count else { return swap }
    site.refuse(
      "ConsoleTableBody hx gives preserve: true, by which htmx keeps the page's body, and the table's bodySwap replaces that body: leave preserve: out of the body given to the table made for the reply; to keep the page's body, leave bodySwap out of the reply",
      into: &refused)
    refused.append(ofTheHx)
    return Hx(swapOOB: .replace)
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
    var refused: [KitRefusal] = []
    let swap = body.swap(refusing: &refused)
    guard body.id != nil else {
      // at the table's line, as a body the page gave none of has the kit's
      tableSite.refuse(
        "ConsoleTable bodySwap: the table's body has no id, by which htmx finds the body to swap: give the table body: ConsoleTableBody(id:), of one id in the page and in the reply",
        into: &refused)
      content = [refused, Self.refusals(of: body, swap: swap)]
      return
    }
    content = [
      refused,
      Template(
        children: [body.tbody(rows: rows, hx: swap)], fileID: tableSite.fileID,
        line: tableSite.line),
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
    if let href = href?.named("ConsoleTableCell href", at: site) {
      // Decision 74: a blank name still links, its words the table's mark for none (decision 97).
      let text: Words = Words(label) ?? "—"
      words.append(
        A(href: href, class: [Kit.tableLink], children: [text], fileID: fileID, line: line))
    } else if let label = Words(label) {
      words.append(label)
    }
    content = words + site.optionalSpan(Kit.tableDetail, words: detail)
  }
}
