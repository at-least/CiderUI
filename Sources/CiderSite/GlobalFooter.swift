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
        class: [Kit.footer],
        children: [
          Div(
            class: [Kit.footerContent],
            children: [
              Div(
                class: [Kit.footerLegal],
                children: [
                  P(
                    class: [Kit.footerCopyright], children: legal, fileID: fileID, line: line
                  )
                ], fileID: fileID, line: line)
            ], fileID: fileID, line: line)
        ], fileID: fileID, line: line)
    ]
  }
}
