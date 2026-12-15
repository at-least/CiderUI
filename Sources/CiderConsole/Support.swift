import CiderIcons
import CiderKit
import TypedHTML

extension CallSite {
  func optionalP(_ kit: Class, words: String?) -> [any Flow] {
    guard let words, !words.isEmpty else { return [] }
    return [P(class: [kit], children: [words], fileID: fileID, line: line)]
  }

  func optionalSpan(_ kit: Class, words: String?) -> [any Phrasing] {
    guard let words, !words.isEmpty else { return [] }
    return [Span(class: [kit], children: [words], fileID: fileID, line: line)]
  }

  func pageLink(_ kit: Class, href: URLValue?, current: Bool, children: [any Phrasing]) -> A {
    A(
      href: href, class: [kit],
      aria: current ? ARIA(current: .page, fileID: fileID, line: line) : nil,
      children: children, fileID: fileID, line: line)
  }

  func header(_ heading: [any Flow], detail: String?) -> Header {
    Header(
      class: [Kit.header], children: heading + optionalP(Kit.headerDetail, words: detail),
      fileID: fileID,
      line: line)
  }

  func sidebarButton(
    _ icon: Lucide.Icon, ariaLabel: Words, kit: Class,
    popovertargetaction: Popovertargetaction? = nil,
    autofocus: Bool = false
  ) -> Button {
    Button(
      popovertarget: Kit.sidebarID, popovertargetaction: popovertargetaction, type: .button,
      class: [Kit.btn, Kit.btnIcon, kit], autofocus: autofocus,
      aria: ARIA(label: ariaLabel, fileID: fileID, line: line),
      dataset: [DataAttribute(name: "variant", value: "plain", fileID: fileID, line: line)],
      children: [icon([], fileID, line)], fileID: fileID, line: line)
  }
}
