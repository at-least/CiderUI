import CiderKit
public import TypedHTML

public struct GlobalNav: FlowPart {
  public let content: [any Flow]

  public init(
    wordmark: Words, home: URLValue, link: Link, otherLinks: [Link] = [], ariaLabel: Words,
    skipLabel: Words, openAriaLabel: Words, closeAriaLabel: Words,
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    var refused: [KitRefusal] = []
    let wordmark = wordmark.named("GlobalNav wordmark", at: site)
    let home = site.linkTarget(home, named: "GlobalNav home", refusing: &refused)
    let ariaLabel = ariaLabel.named("GlobalNav ariaLabel", at: site)
    let skipLabel = skipLabel.named("GlobalNav skipLabel", at: site)
    let openAriaLabel = openAriaLabel.named("GlobalNav openAriaLabel", at: site)
    let closeAriaLabel = closeAriaLabel.named("GlobalNav closeAriaLabel", at: site)
    var items = [
      Li(
        children: [
          A(
            href: home, class: [Kit.globalNavWordmark], children: [wordmark],
            fileID: site.fileID,
            line: site.line)
        ], fileID: site.fileID, line: site.line),
      Li(
        children: [
          Button(
            popovertarget: Kit.globalNavMenu, popovertargetaction: .hide,
            class: [Kit.globalNavClose],
            autofocus: true,
            aria: ARIA(label: closeAriaLabel, fileID: site.fileID, line: site.line),
            children: [Glyph.menu(site)], fileID: site.fileID, line: site.line)
        ], fileID: site.fileID, line: site.line),
    ]
    var postForms: [any Flow] = []
    for (place, link) in ([link] + otherLinks).enumerated() {
      refused += link.refused
      if !link.posts {
        items.append(
          Li(
            children: [
              A(
                href: link.url, class: [Kit.globalNavLink], children: [link.label],
                fileID: link.site.fileID,
                line: link.site.line)
            ], fileID: link.site.fileID, line: link.site.line))
      } else {
        // a button and a hidden form apart, not the <li> wrapping a <form>: the rows are
        // li:has(> .cui-global-nav-link), and a form between drew the item full size in a closed phone bar
        let form = link.url.map { _ in Kit.globalNavPostForm(number: place + 1) }
        items.append(
          Li(
            children: [
              Button(
                form: form, type: form == nil ? .button : .submit, class: [Kit.globalNavLink],
                children: [link.label],
                fileID: link.site.fileID, line: link.site.line)
            ], fileID: link.site.fileID, line: link.site.line))
        if let action = link.url, let form {
          postForms.append(
            Form(
              action: action, method: .post, id: form, hidden: true, fileID: link.site.fileID,
              line: link.site.line))
        }
      }
    }
    let navContent: [any Flow] =
      [
        Ul(
          id: Kit.globalNavMenu, class: [Kit.globalNavList], popover: .auto, items: items,
          fileID: site.fileID,
          line: site.line),
        Button(
          popovertarget: Kit.globalNavMenu, class: [Kit.globalNavOpen],
          aria: ARIA(label: openAriaLabel, fileID: site.fileID, line: site.line),
          children: [Glyph.menu(site)],
          fileID: site.fileID, line: site.line),
      ] + postForms
    content = [
      Skip(label: skipLabel, site: site),
      Nav(
        class: [Kit.globalNav], aria: ARIA(label: ariaLabel, fileID: site.fileID, line: site.line),
        children: [
          Div(
            class: [Kit.globalNavContent], children: navContent, fileID: site.fileID,
            line: site.line)
        ], fileID: site.fileID, line: site.line),
      refused,
    ]
  }

  public struct Link: Sendable {
    let label: Words
    let posts: Bool
    /// Decision 131: nil where the action's URL is refused, and the item goes nowhere.
    let url: URLValue?
    let site: CallSite
    let refused: [KitRefusal]

    public init(label: Words, action: Action, fileID: StaticString = #fileID, line: UInt = #line) {
      let site = CallSite(fileID: fileID, line: line)
      var refused: [KitRefusal] = []
      self.label = label.named("GlobalNav.Link label", at: site)
      switch action {
      case .link(let href):
        posts = false
        url = site.linkTarget(href, named: "GlobalNav.Link action's URL", refusing: &refused)
      case .post(let href):
        posts = true
        url = site.linkTarget(href, named: "GlobalNav.Link action's URL", refusing: &refused)
      }
      self.site = site
      self.refused = refused
    }
  }

  public enum Action: Sendable {
    case link(URLValue)
    case post(URLValue)
  }
}
