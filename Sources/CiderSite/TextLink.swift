import CiderKit
public import TypedHTML

public struct TextLink: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    href: URLValue, id: ID? = nil, class: [Class] = [], children: [any Phrasing],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let id = id?.named("TextLink id", at: site)
    var refused: [KitRefusal] = []
    let `class` = site.pageClasses(`class`, named: "TextLink class", refusing: &refused)
    content = [
      A(
        href: href, id: id, class: [Kit.textLink] + `class`, children: children, fileID: fileID,
        line: line),
      refused,
    ]
  }
}
