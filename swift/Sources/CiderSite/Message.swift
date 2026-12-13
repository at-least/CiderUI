import CiderKit
public import TypedHTML

/// Its content may be none: a `role="status"` message is announced when a script writes it.
public struct Message: FlowPart {
  public let content: [any Flow]

  public init(
    content: Content, isError: Bool = false, id: ID? = nil, class: [Class] = [],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let id = id?.named("Message id", at: site)
    var refused: [KitRefusal] = []
    let `class` = site.pageClasses(`class`, named: "Message class", refusing: &refused)
    let dataset =
      isError ? [DataAttribute(name: "state", value: "error", fileID: fileID, line: line)] : []
    let classes = [Kit.message] + `class`
    let role: Role = isError ? .alert : .status
    switch content {
    case .line(let children):
      self.content = [
        P(
          id: id, class: classes, role: role, dataset: dataset, children: children,
          fileID: fileID, line: line),
        refused,
      ]
    case .blocks(let children):
      self.content = [
        Div(
          id: id, class: classes, role: role, dataset: dataset, children: children,
          fileID: fileID, line: line),
        refused,
      ]
    }
  }

  public enum Content: Sendable {
    case line([any Phrasing])
    case blocks([any Flow])
  }
}
