import CiderKit
public import TypedHTML

public struct ConsoleLink: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    href: URLValue, download: String? = nil, id: ID? = nil, class: [Class] = [],
    children: [any Phrasing], fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let href = href.named("ConsoleLink href", at: site)
    let id = id?.named("ConsoleLink id", at: site)
    let `class` = `class`.map { $0.named("ConsoleLink class", at: site) }
    content = [
      A(
        href: href, download: download, id: id, class: [Kit.link] + `class`, children: children,
        fileID: fileID,
        line: line)
    ]
  }
}
