import CiderIcons
import CiderKit
import TypedHTML

public struct ConsoleSidebar: FlowPart {
  public let content: [any Flow]
  let wordmark: Words
  let openAriaLabel: Words

  public init(
    wordmark: Words, home: URLValue, section: Section, otherSections: [Section] = [],
    ariaLabel: Words, skipLabel: Words, openAriaLabel: Words, closeAriaLabel: Words,
    footer: [any Flow] = [], current: URLValue? = nil, fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    site.check(wordmark, named: "ConsoleSidebar wordmark")
    site.requireURL(home, named: "ConsoleSidebar home")
    site.check(ariaLabel, named: "ConsoleSidebar ariaLabel")
    site.check(skipLabel, named: "ConsoleSidebar skipLabel")
    site.check(openAriaLabel, named: "ConsoleSidebar openAriaLabel")
    site.check(closeAriaLabel, named: "ConsoleSidebar closeAriaLabel")
    let sections = [section] + otherSections
    site.requireDistinct(
      sections.flatMap { $0.items.map(\.href) }, part: "ConsoleSidebar", items: "items")
    var menu: [any Flow] = []
    for (place, section) in sections.enumerated() {
      if let title = section.title {
        menu.append(
          P(class: [Kit.menuTitle], children: [title], fileID: fileID, line: line))
      } else if place > 0 {
        menu.append(Hr(class: [Kit.menuRule], fileID: fileID, line: line))
      }
      for item in section.items {
        var words: [any Phrasing] = []
        if let icon = item.icon {
          words.append(icon)
        }
        words.append(
          Span(
            class: [Kit.menuLabel], children: [item.label], fileID: item.site.fileID,
            line: item.site.line))
        menu.append(
          item.site.pageLink(
            Kit.menuItem, href: item.href, current: item.href == current, children: words))
      }
    }
    content = [
      A(
        href: MainLandmark.href, class: [Kit.btn, Kit.skip],
        dataset: [DataAttribute(name: "variant", value: "filled", fileID: fileID, line: line)],
        children: [skipLabel], fileID: fileID, line: line),
      Nav(
        id: Kit.sidebarID, class: [Kit.sidebar], popover: .auto,
        aria: ARIA(label: ariaLabel, fileID: fileID, line: line),
        children: [
          Div(
            class: [Kit.sidebarHeader],
            children: [
              A(
                href: home, class: [Kit.sidebarWordmark], children: [wordmark],
                fileID: fileID, line: line),
              site.sidebarButton(
                Lucide.x, ariaLabel: closeAriaLabel, kit: Kit.sidebarClose,
                popovertargetaction: .hide, autofocus: true),
            ], fileID: fileID, line: line),
          Div(class: [Kit.sidebarBody, Kit.menu], children: menu, fileID: fileID, line: line),
          Div(class: [Kit.sidebarFooter], children: footer, fileID: fileID, line: line),
        ], fileID: fileID, line: line),
    ]
    self.wordmark = wordmark
    self.openAriaLabel = openAriaLabel
  }

  public struct Section: Sendable {
    let title: String?
    let items: [Item]

    public init(title: String? = nil, item: Item, otherItems: [Item] = []) {
      self.title = title
      self.items = [item] + otherItems
    }
  }

  public struct Item: Sendable {
    let href: URLValue
    let label: Words
    let icon: SVG?
    let site: CallSite

    public init(
      label: Words, href: URLValue, icon: SVG? = nil, fileID: StaticString = #fileID,
      line: UInt = #line
    ) {
      let site = CallSite(fileID: fileID, line: line)
      site.requireURL(href, named: "ConsoleSidebar.Item href")
      site.check(label, named: "ConsoleSidebar.Item label")
      self.label = label
      self.href = href
      self.icon = icon
      self.site = site
    }
  }
}
