import CiderKit
public import TypedHTML

public struct GlobalFooter: FlowPart {
  public let content: [any Flow]

  public init(
    copyright: Words, href: URLValue?, fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let words: [any Phrasing] = [copyright.named("GlobalFooter copyright", at: site)]
    let legal: [any Phrasing] =
      if let href = href?.named("GlobalFooter href", at: site) {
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
