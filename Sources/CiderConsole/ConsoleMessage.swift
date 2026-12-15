import CiderKit
public import TypedHTML

/// Its content may be none: a `role="status"` message is announced when a script writes it.
public struct ConsoleMessage: FlowPart {
  public let content: [any Flow]

  public init(
    content message: Content, isError: Bool = false, id: ID? = nil, class: [Class] = [],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let id = id?.named("ConsoleMessage id", at: site)
    content = Self.content(
      message, isError: isError, id: id, preserve: false, class: `class`, site: site)
  }

  public init(
    content message: Content, isError: Bool = false, preservedID: ID, class: [Class] = [],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let preservedID = preservedID.named("ConsoleMessage preservedID", at: site)
    content = Self.content(
      message, isError: isError, id: preservedID, preserve: true, class: `class`, site: site)
  }

  private static func content(
    _ message: Content, isError: Bool, id: ID?, preserve: Bool, class: [Class], site: CallSite
  ) -> [any Flow] {
    var refused: [KitRefusal] = []
    let `class` = site.pageClasses(`class`, named: "ConsoleMessage class", refusing: &refused)
    let (fileID, line) = (site.fileID, site.line)
    let state =
      isError ? [DataAttribute(name: "state", value: "error", fileID: fileID, line: line)] : []
    // TypedHTML's Hx has no hx-preserve (decision 92)
    let attributes =
      preserve ? [Attribute(name: "hx-preserve", value: "true", fileID: fileID, line: line)] : []
    let classes = [Kit.message] + `class`
    let role: Role = isError ? .alert : .status
    switch message {
    case .line(let children):
      return [
        P(
          id: id, class: classes, role: role, dataset: state, attributes: attributes,
          children: children, fileID: fileID, line: line),
        refused,
      ]
    case .blocks(let children):
      return [
        Div(
          id: id, class: classes, role: role, dataset: state, attributes: attributes,
          children: children, fileID: fileID, line: line),
        refused,
      ]
    }
  }

  public enum Content: Sendable {
    case line([any Phrasing])
    case blocks([any Flow])
  }
}
