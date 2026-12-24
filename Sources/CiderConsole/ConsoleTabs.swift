import CiderKit
public import TypedHTML

public struct ConsoleTabs: FlowPart {
  public let content: [any Flow]

  public init(
    ariaLabel: Words, tab: Tab, otherTabs: [Tab] = [], current: URLValue? = nil,
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let ariaLabel = ariaLabel.named("ConsoleTabs ariaLabel", at: site)
    let tabs = [tab] + otherTabs
    var refused = tabs.flatMap(\.refused)
    site.refuseRepeated(tabs.map(\.href), part: "ConsoleTabs", items: "tabs", into: &refused)
    content = [
      Nav(
        class: [Kit.tabs], aria: ARIA(label: ariaLabel, fileID: fileID, line: line),
        children: tabs.map { tab in
          tab.site.pageLink(
            Kit.tab, href: tab.href, current: tab.href != nil && tab.href == current,
            children: [tab.label])
        }, fileID: fileID, line: line),
      refused,
    ]
  }

  public struct Tab: Sendable {
    let label: Words
    /// Decision 131: nil where refused, and the tab links nowhere.
    let href: URLValue?
    let site: CallSite
    let refused: [KitRefusal]

    public init(label: Words, href: URLValue, fileID: StaticString = #fileID, line: UInt = #line) {
      let site = CallSite(fileID: fileID, line: line)
      var refused: [KitRefusal] = []
      self.label = label.named("ConsoleTabs.Tab label", at: site)
      self.href = site.linkTarget(href, named: "ConsoleTabs.Tab href", refusing: &refused)
      self.site = site
      self.refused = refused
    }
  }
}

extension CallSite {
  /// Decision 108: both would be marked current. An href refused (nil) is no page, so it repeats none. How many there are
  /// is the page's data to say, so each is looked up by its hash and not compared with all before it. Generic, so that a
  /// test gives it addresses that count how often two are compared.
  func refuseRepeated<Page: Hashable>(
    _ hrefs: [Page?], part: StaticString, items: StaticString, into refused: inout [KitRefusal]
  ) {
    var firsts: [Page: Int] = [:]
    for (place, href) in hrefs.enumerated() {
      guard let href else { continue }
      guard let first = firsts[href] else {
        firsts[href] = place
        continue
      }
      refuse(
        "\(part) \(items) \(first + 1) and \(place + 1) have one href: give each its own page, as both would be marked current",
        into: &refused)
    }
  }
}
