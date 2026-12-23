import CiderKit
package import TypedHTML

/// The header that opens a `ConsoleContent` and a `ConsoleSection`: their heading, then its detail line where one is
/// given. A part of its own (`components/console/console-header`), written by both.
package struct ConsoleHeader: Sendable {
  package let element: Header

  init(heading: [any Flow], detail: String?, at site: CallSite) {
    element = Header(
      class: [Kit.header], children: heading + site.optionalP(Kit.headerDetail, words: detail),
      fileID: site.fileID, line: site.line)
  }
}
