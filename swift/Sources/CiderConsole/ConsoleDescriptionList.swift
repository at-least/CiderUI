import CiderKit
public import TypedHTML

public struct ConsoleDescriptionList: FlowPart {
  public let content: [any Flow]

  public init(items: [Item], fileID: StaticString = #fileID, line: UInt = #line) {
    guard !items.isEmpty else {
      content = []
      return
    }
    content = [
      Dl(
        class: [Kit.dl],
        groups: .bare(
          items.map { item in
            DlGroup(
              term: Dt(children: [item.term], fileID: fileID, line: line),
              detail: Dd(children: item.details, fileID: fileID, line: line))
          }), fileID: fileID, line: line)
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
