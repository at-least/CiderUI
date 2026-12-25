import CiderKit
public import TypedHTML

/// No `open` parameter: an open dialog shows no backdrop and Escape does not close it. `showModal()` or
/// `.command(.showModal, for: id)` opens it.
public struct ConsoleDialog: FlowPart {
  public let content: [any Flow]

  public init(
    id: ID, title: Words, children: [any Flow] = [], action: ConsoleButton,
    otherActions: [ConsoleButton] = [], class: [Class] = [], hx: Hx? = nil,
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let id = id.named("ConsoleDialog id", at: site)
    var refused: [KitRefusal] = []
    // TypedHTML's refusal of blank Words cannot name the confirm dialog, whose title the kit's script writes, so the
    // kit's stands alone
    let isBlank = title.isBlank
    if isBlank {
      site.refuse(
        "ConsoleDialog title is blank: the confirm dialog, whose title the kit's script writes, is ConsolePage(confirmDialog:)",
        into: &refused)
    }
    content = Self.content(
      id: id, title: isBlank ? nil : title.named("ConsoleDialog title", at: site),
      refused: refused, children: children, action: action, otherActions: otherActions,
      class: `class`, hx: hx, dataset: [], site: site)
  }

  /// The heading's id is the dialog's extended by it (`aria-labelledby`).
  package static let titleSuffix = "-title"

  static func content(
    id: ID, title: Words?, refused: [KitRefusal], children: [any Flow], action: ConsoleButton,
    otherActions: [ConsoleButton], class: [Class], hx: Hx?, dataset: [DataAttribute], site: CallSite
  ) -> [any Flow] {
    let (fileID, line) = (site.fileID, site.line)
    let `class` = `class`.map { $0.named("ConsoleDialog class", at: site) }
    let hx = hx?.named("ConsoleDialog hx", at: site)
    let titleID = id.extended(by: "\(titleSuffix)", fileID: fileID, line: line)
    let bodyID = id.extended(by: "-body", fileID: fileID, line: line)
    var inside: [any Flow] = [
      H2(
        id: titleID, class: [Kit.dialogTitle], children: [title].compactMap { $0 }, fileID: fileID,
        line: line)
    ]
    if !children.isEmpty {
      inside.append(Div(id: bodyID, children: children, fileID: fileID, line: line))
    }
    inside.append(
      Form(
        method: .dialog, class: [Kit.dialogActions],
        children: ([action] + otherActions).map { $0 as any Flow }, fileID: fileID, line: line))
    return [
      Dialog(
        id: id, class: [Kit.dialog] + `class`,
        aria: ARIA(
          describedby: children.isEmpty ? [] : [bodyID], labelledby: [titleID], fileID: fileID,
          line: line), hx: hx, dataset: dataset, children: inside, fileID: fileID, line: line),
      refused,
    ]
  }
}
