import CiderIcons
import CiderKit
public import TypedHTML

/// It is no flow a page places: `ConsoleContent(sidebar:)` writes it with the button that opens it below 1024px.
public struct ConsoleSidebar: Sendable {
  /// The skip link and the navigation; `package`, as the pieces below, for the examples that show them (decision 78).
  package let content: [any Flow]
  package let skipLink: A
  package let menu: [any Flow]
  package let openButton: Button
  let wordmark: Words

  public init(
    wordmark: Words, home: URLValue, section: Section, otherSections: [Section] = [],
    ariaLabel: Words, skipLabel: Words, openAriaLabel: Words, closeAriaLabel: Words,
    footer: [any Flow] = [], current: URLValue? = nil, fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let wordmark = wordmark.named("ConsoleSidebar wordmark", at: site)
    var refused: [KitRefusal] = []
    let home = site.linkTarget(home, named: "ConsoleSidebar home", refusing: &refused)
    let ariaLabel = ariaLabel.named("ConsoleSidebar ariaLabel", at: site)
    let skipLabel = skipLabel.named("ConsoleSidebar skipLabel", at: site)
    let openAriaLabel = openAriaLabel.named("ConsoleSidebar openAriaLabel", at: site)
    let closeAriaLabel = closeAriaLabel.named("ConsoleSidebar closeAriaLabel", at: site)
    let sections = [section] + otherSections
    let items = sections.flatMap(\.items)
    refused += sections.flatMap(\.refused) + items.flatMap(\.refused)
    site.refuseRepeated(
      items.map(\.href), part: "ConsoleSidebar", items: "items", into: &refused)
    var menu: [any Flow] = []
    for (place, section) in sections.enumerated() {
      menu += section.site.optionalP(Kit.sidebarMenuTitle, words: section.title)
      if section.title == nil, place > 0 {
        menu.append(
          Hr(
            class: [Kit.sidebarMenuRule], fileID: section.site.fileID, line: section.site.line))
      }
      for item in section.items {
        var words: [any Phrasing] = []
        if let icon = item.icon {
          words.append(icon)
        }
        words.append(
          Span(
            class: [Kit.sidebarMenuLabel], children: [item.label], fileID: item.site.fileID,
            line: item.site.line))
        menu.append(
          item.site.pageLink(
            Kit.sidebarMenuItem, href: item.href, current: item.href != nil && item.href == current,
            children: words))
      }
    }
    let skipLink = A(
      href: MainLandmark.href, class: [Kit.button, Kit.sidebarSkip],
      dataset: [DataAttribute(name: "variant", value: "filled", fileID: fileID, line: line)],
      children: [skipLabel], fileID: fileID, line: line)
    content = [
      skipLink,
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
          Div(
            class: [Kit.sidebarBody, Kit.sidebarMenu], children: menu, fileID: fileID, line: line),
          Div(class: [Kit.sidebarFooter], children: footer, fileID: fileID, line: line),
        ], fileID: fileID, line: line),
      refused,
    ]
    self.skipLink = skipLink
    self.menu = menu
    openButton = site.sidebarButton(Lucide.menu, ariaLabel: openAriaLabel, kit: Kit.sidebarOpen)
    self.wordmark = wordmark
  }

  public struct Section: Sendable {
    let title: Words?
    let items: [Item]
    let site: CallSite
    let refused: [KitRefusal]

    public init(
      title: Words? = nil, item: Item, otherItems: [Item] = [], fileID: StaticString = #fileID,
      line: UInt = #line
    ) {
      let site = CallSite(fileID: fileID, line: line)
      var refused: [KitRefusal] = []
      self.title = site.optionalLine(
        title, named: "ConsoleSidebar.Section title", refusing: &refused)
      self.items = [item] + otherItems
      self.site = site
      self.refused = refused
    }
  }

  public struct Item: Sendable {
    /// Decision 131: nil where refused, and the item links nowhere.
    let href: URLValue?
    let label: Words
    let icon: SVG?
    let site: CallSite
    let refused: [KitRefusal]

    public init(
      label: Words, href: URLValue, icon: SVG? = nil, fileID: StaticString = #fileID,
      line: UInt = #line
    ) {
      let site = CallSite(fileID: fileID, line: line)
      var refused: [KitRefusal] = []
      self.href = site.linkTarget(href, named: "ConsoleSidebar.Item href", refusing: &refused)
      self.label = label.named("ConsoleSidebar.Item label", at: site)
      self.icon = icon
      self.site = site
      self.refused = refused
    }
  }
}
