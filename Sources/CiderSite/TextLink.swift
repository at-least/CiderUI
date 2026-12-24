import CiderKit
public import TypedHTML

public struct TextLink: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    href: URLValue, id: ID? = nil, class: [Class] = [], children: [any Phrasing],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let href = href.named("TextLink href", at: site)
    let id = id?.named("TextLink id", at: site)
    let `class` = `class`.map { $0.named("TextLink class", at: site) }
    content = [
      A(
        href: href, id: id, class: [Kit.textLink] + `class`, children: children, fileID: fileID,
        line: line)
    ]
  }
}
