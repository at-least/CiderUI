import CiderKit
public import TypedHTML

public struct GlobalFooter: FlowPart {
  public let content: [any Flow]

  public init(
    copyright: Words, href: URLValue?, fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let words: [any Phrasing] = [
      copyright.named("GlobalFooter copyright", at: CallSite(fileID: fileID, line: line))
    ]
    let legal: [any Phrasing] =
      if let href {
        [A(href: href, children: words, fileID: fileID, line: line)]
      } else {
        words
      }
    content = [
      Footer(
        class: [Kit.globalFooter],
        children: [
          Div(
            class: [Kit.globalFooterContent],
            children: [
              Div(
                class: [Kit.globalFooterLegal],
                children: [
                  P(
                    class: [Kit.globalFooterCopyright], children: legal, fileID: fileID, line: line
                  )
                ], fileID: fileID, line: line)
            ], fileID: fileID, line: line)
        ], fileID: fileID, line: line)
    ]
  }
}
