import CiderKit
import TypedHTML

public struct Accordion: FlowPart {
  public let content: [any Flow]

  public init(items: [Item], fileID: StaticString = #fileID, line: UInt = #line) {
    let site = CallSite(fileID: fileID, line: line)
    content = items.map { item in
      Details(
        class: [Kit.accordionItem],
        summary: Summary(
          class: [Kit.accordionTitle], children: [item.title, Glyph.disclosure(site)],
          fileID: fileID, line: line),
        children: [
          Div(
            class: [Kit.accordionAnswer], children: item.children, fileID: fileID, line: line)
        ],
        fileID: fileID, line: line)
    }
  }

  public struct Item: Sendable {
    let title: Words
    let children: [any Flow]

    public init(
      title: Words, children: [any Flow], fileID: StaticString = #fileID, line: UInt = #line
    ) {
      CallSite(fileID: fileID, line: line).check(title, named: "Accordion.Item title")
      self.title = title
      self.children = children
    }
  }
}
