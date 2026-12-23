import CiderIcons
import CiderKit
import TypedHTML

extension CallSite {
  /// Decision 136: nil where there is no line to draw. Words refused are left out, as the line they would draw is empty,
  /// and their refusal is the part's to write.
  func optionalLine(
    _ words: Words?, named parameter: StaticString, refusing refused: inout [KitRefusal]
  ) -> Words? {
    guard let words = words?.named(parameter, at: self) else { return nil }
    let refusal = KitRefusal(refusing: words)
    guard refusal.render().refusals.isEmpty else {
      refused.append(refusal)
      return nil
    }
    return words
  }

  func optionalP(_ kit: Class, words: Words?) -> [any Flow] {
    guard let words else { return [] }
    return [P(class: [kit], children: [words], fileID: fileID, line: line)]
  }

  func optionalSpan(_ kit: Class, words: Words?) -> [any Phrasing] {
    guard let words else { return [] }
    return [Span(class: [kit], children: [words], fileID: fileID, line: line)]
  }

  func pageLink(_ kit: Class, href: URLValue?, current: Bool, children: [any Phrasing]) -> A {
    A(
      href: href, class: [kit],
      aria: current ? ARIA(current: .page, fileID: fileID, line: line) : nil,
      children: children, fileID: fileID, line: line)
  }

  func sidebarButton(
    _ icon: Lucide.Icon, ariaLabel: Words, kit: Class,
    popovertargetaction: Popovertargetaction? = nil,
    autofocus: Bool = false
  ) -> Button {
    Button(
      popovertarget: Kit.sidebarID, popovertargetaction: popovertargetaction, type: .button,
      class: [Kit.button, Kit.buttonIcon, kit], autofocus: autofocus,
      aria: ARIA(label: ariaLabel, fileID: fileID, line: line),
      dataset: [DataAttribute(name: "variant", value: "plain", fileID: fileID, line: line)],
      children: [icon([], fileID, line)], fileID: fileID, line: line)
  }
}
