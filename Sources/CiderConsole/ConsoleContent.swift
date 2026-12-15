import CiderIcons
import CiderKit
public import TypedHTML

public struct ConsoleContent: FlowPart {
  public let content: [any Flow]
  let pageTitle: Words

  /// `title:` is the page's `<h1>` and its `<title>`, which with a `sidebar:` of another `wordmark:` is
  /// "title - wordmark".
  public init(
    sidebar: ConsoleSidebar? = nil, back: Back? = nil, title: Words,
    detail: String? = nil, children: [any Flow] = [], fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let title = title.named("ConsoleContent title", at: site)
    var outside: [any Flow] = []
    var main: [any Flow] = []
    if let sidebar {
      outside = sidebar.inPage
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
    main.append(ConsoleHeader(heading: header, detail: detail, at: site).element)
    outside.append(
      Main(
        id: MainLandmark.id, class: [Kit.contentMain], tabindex: -1, children: main + children,
        fileID: fileID, line: line))
    content = [
      Div(class: [Kit.content], children: outside, fileID: fileID, line: line),
      back?.refused ?? [],
    ]
    pageTitle =
      if let sidebar, sidebar.wordmark != title { "\(title) - \(sidebar.wordmark)" } else {
        title
      }
  }

  public struct Back: Sendable {
    /// Decision 131: nil where refused, and the back links nowhere.
    let href: URLValue?
    let label: Words
    let site: CallSite
    let refused: [KitRefusal]

    public init(label: Words, href: URLValue, fileID: StaticString = #fileID, line: UInt = #line) {
      let site = CallSite(fileID: fileID, line: line)
      var refused: [KitRefusal] = []
      self.href = site.linkTarget(href, named: "ConsoleContent.Back href", refusing: &refused)
      self.label = label.named("ConsoleContent.Back label", at: site)
      self.site = site
      self.refused = refused
    }
  }
}
