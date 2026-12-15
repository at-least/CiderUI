import CiderKit
public import TypedHTML

public struct ConsoleLink: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    href: URLValue, download: String? = nil, id: ID? = nil, class: [Class] = [],
    children: [any Phrasing], fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let id = id?.named("ConsoleLink id", at: site)
    var refused: [KitRefusal] = []
    let `class` = site.pageClasses(`class`, named: "ConsoleLink class", refusing: &refused)
    content = [
      A(
        href: href, download: download, id: id, class: [Kit.link] + `class`, children: children,
        fileID: fileID,
        line: line),
      refused,
    ]
  }
}
