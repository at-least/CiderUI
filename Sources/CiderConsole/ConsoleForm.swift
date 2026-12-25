import CiderKit
public import TypedHTML

/// Decision 132: a form that asks before its request, the question and the dialog's data written together.
public struct ConsoleForm: FlowPart {
  public let content: [any Flow]

  public init(
    hx: Hx, confirm: ConsoleConfirm, id: ID? = nil, class: [Class] = [], children: [any Flow],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let id = id?.named("ConsoleForm id", at: site)
    let `class` = `class`.map { $0.named("ConsoleForm class", at: site) }
    let hx = hx.named("ConsoleForm hx", at: site)
    content = [
      Form(
        id: id, class: `class`, hx: confirm.asking(hx, fileID: fileID, line: line),
        dataset: confirm.attributes, children: children, fileID: fileID, line: line)
    ]
  }
}
