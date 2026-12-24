import CiderKit
public import TypedHTML

/// Each term and its value in a `<div>`: description-list.css selects `dl > div > dt`.
public struct DescriptionList: FlowPart {
  public let content: [any Flow]

  public init(
    items: [Item], id: ID? = nil, class: [Class] = [], fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let id = id?.named("DescriptionList id", at: site)
    let `class` = `class`.map { $0.named("DescriptionList class", at: site) }
    let rows = items.map { item in
      DlDiv(
        group: DlGroup(
          term: Dt(children: [item.term], fileID: fileID, line: line),
          detail: Dd(children: item.details, fileID: fileID, line: line)),
        fileID: fileID, line: line)
    }
    content = [
      Dl(
        id: id, class: [Kit.descriptionList] + `class`, groups: .divs(rows), fileID: fileID,
        line: line)
    ]
  }

  public struct Item: Sendable {
    let term: String
    let details: [any Flow]

    public init(term: String, details: [any Flow]) {
      self.term = term
      self.details = details
    }
  }
}
