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
    // TypedHTML refuses an id that is no name in CSS beside preserve: under the name of the element that takes both, which
    // the page did not write, so an element of both is asked. One that is no ID at all is refused where the message
    // takes it.
    let isID = KitRefusal(refusing: preservedID).render().refusals.isEmpty
    let asked = Span(id: preservedID, hx: Hx(preserve: true), children: []).render().refusals
    let refused = (isID ? asked : []).compactMap(\.value).map {
      KitRefusal(
        "ConsoleMessage preservedID", value: $0,
        rule:
          "CSS takes it for no name, and htmx finds the place of the message it keeps by \"#\" and this id, so each later swap fails: give an id of letters, digits, \"-\" and \"_\" that begins with a letter, as \"grant-result\", the same in the page and in each reply",
        fileID: fileID, line: line)
    }
    let preservedID = preservedID.named("ConsoleMessage preservedID", at: site)
    content =
      Self.content(
        message, isError: isError, id: preservedID, preserve: refused.isEmpty, class: `class`,
        site: site) + [refused]
  }

  private static func content(
    _ message: Content, isError: Bool, id: ID?, preserve: Bool, class: [Class], site: CallSite
  ) -> [any Flow] {
    let `class` = `class`.map { $0.named("ConsoleMessage class", at: site) }
    let (fileID, line) = (site.fileID, site.line)
    let state =
      isError ? [DataAttribute(name: "state", value: "error", fileID: fileID, line: line)] : []
    let hx = preserve ? Hx(preserve: true, fileID: fileID, line: line) : nil
    let classes = [Kit.message] + `class`
    let role: Role = isError ? .alert : .status
    switch message {
    case .line(let children):
      return [
        P(
          id: id, class: classes, role: role, hx: hx, dataset: state, children: children,
          fileID: fileID, line: line)
      ]
    case .blocks(let children):
      return [
        Div(
          id: id, class: classes, role: role, hx: hx, dataset: state, children: children,
          fileID: fileID, line: line)
      ]
    }
  }

  public enum Content: Sendable {
    case line([any Phrasing])
    case blocks([any Flow])
  }
}
