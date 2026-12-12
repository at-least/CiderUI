import CiderKit
import TypedHTML

public struct GlobalNav: FlowPart {
  public let content: [any Flow]

  public init(
    wordmark: Words, home: URLValue, link: Link, otherLinks: [Link] = [], ariaLabel: Words,
    skipLabel: Words, openAriaLabel: Words, closeAriaLabel: Words,
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    site.check(wordmark, named: "GlobalNav wordmark")
    site.requireURL(home, named: "GlobalNav home")
    site.check(ariaLabel, named: "GlobalNav ariaLabel")
    site.check(skipLabel, named: "GlobalNav skipLabel")
    site.check(openAriaLabel, named: "GlobalNav openAriaLabel")
    site.check(closeAriaLabel, named: "GlobalNav closeAriaLabel")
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
      switch link.action {
      case .link(let href):
        items.append(
          Li(
            children: [
              A(
                href: href, class: [Kit.globalNavLink], children: [link.label],
                fileID: link.site.fileID,
                line: link.site.line)
            ], fileID: link.site.fileID, line: link.site.line))
      case .post(let action):
        // a button and a hidden form apart, not the <li> wrapping a <form>: the rows are
        // li:has(> .cui-globalnav-link), and a form between drew the item full size in a closed phone bar
        let form = Kit.globalNavPostForm(number: place + 1)
        items.append(
          Li(
            children: [
              Button(
                form: form, type: .submit, class: [Kit.globalNavLink], children: [link.label],
                fileID: link.site.fileID, line: link.site.line)
            ], fileID: link.site.fileID, line: link.site.line))
        postForms.append(
          Form(
            action: action, method: .post, id: form, hidden: true, fileID: link.site.fileID,
            line: link.site.line))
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
    ]
  }

  public struct Link: Sendable {
    let label: Words
    let action: Action
    let site: CallSite

    public init(label: Words, action: Action, fileID: StaticString = #fileID, line: UInt = #line) {
      let site = CallSite(fileID: fileID, line: line)
      site.check(label, named: "GlobalNav.Link label")
      self.label = label
      switch action {
      case .link(let href), .post(let href):
        site.requireURL(href, named: "GlobalNav.Link action's URL")
      }
      self.action = action
      self.site = site
    }
  }

  public enum Action: Sendable {
    case link(URLValue)
    case post(URLValue)
  }
}
