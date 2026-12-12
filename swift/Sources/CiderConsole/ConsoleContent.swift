import CiderIcons
import CiderKit
import TypedHTML

public struct ConsoleContent: FlowPart {
  public let content: [any Flow]
  let sidebar: ConsoleSidebar?
  let pageTitle: Words

  /// - Parameter title: The page's `<h1>` and its `<title>`, which with a `sidebar:` of another `wordmark:` is
  ///   "title - wordmark".
  public init(
    sidebar: ConsoleSidebar? = nil, back: Back? = nil, title: Words,
    detail: String? = nil, children: [any Flow] = [], fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    site.check(title, named: "ConsoleContent title")
    var outside: [any Flow] = []
    var main: [any Flow] = []
    if let sidebar {
      outside = sidebar.content
      main.append(
        site.sidebarButton(Lucide.menu, ariaLabel: sidebar.openAriaLabel, kit: Kit.sidebarOpen))
    }
    var header: [any Flow] = []
    if let back {
      header.append(
        A(
          href: back.href, class: [Kit.link, Kit.linkBack],
          children: [Lucide.chevronLeft(fileID: fileID, line: line), back.label],
          fileID: back.site.fileID, line: back.site.line))
    }
    header.append(
      H1(class: [ConsoleTypeStyle.h2.class], children: [title], fileID: fileID, line: line))
    main.append(site.header(header, detail: detail))
    outside.append(
      Main(
        id: MainLandmark.id, class: [Kit.contentMain], tabindex: -1, children: main + children,
        fileID: fileID, line: line))
    content = [Div(class: [Kit.content], children: outside, fileID: fileID, line: line)]
    self.sidebar = sidebar
    pageTitle =
      if let sidebar, sidebar.wordmark != title { "\(title) - \(sidebar.wordmark)" } else {
        title
      }
  }

  public struct Back: Sendable {
    let href: URLValue
    let label: Words
    let site: CallSite

    public init(href: URLValue, label: Words, fileID: StaticString = #fileID, line: UInt = #line) {
      let site = CallSite(fileID: fileID, line: line)
      site.requireURL(href, named: "ConsoleContent.Back href")
      site.check(label, named: "ConsoleContent.Back label")
      self.label = label
      self.href = href
      self.site = site
    }
  }
}
