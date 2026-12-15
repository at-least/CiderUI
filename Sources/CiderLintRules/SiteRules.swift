package import SourceRules

package func siteFindings(_ source: String) -> [SourceFinding] {
  lex(source).filter { $0.kind == .string }.flatMap(literalFindings)
}

private func literalFindings(_ literal: Token) -> [SourceFinding] {
  var findings: [SourceFinding] = []
  for segment in literal.literalSegments() {
    for raw in segment.text.split(whereSeparator: isSeparator) {
      let word = String(raw)
      if let at = word.firstRange(of: "cui-") {
        let name = word[at.lowerBound...].prefix { $0.isLetter || $0.isNumber || $0 == "-" }
        findings.append(
          SourceFinding(
            line: segment.line, problem: "\"\(word)\"", fix: fix(for: word, name: String(name))))
      }
    }
  }
  return findings
}

private func isSeparator(_ character: Character) -> Bool {
  character.isWhitespace || "\"'<>=,;{}".contains(character)
}

private func fix(for word: String, name: String) -> String {
  if let utility = slotUtility(word) {
    return "reads ciderui's color variable directly: write \(utility)"
  }
  if word.contains("--cui-") {
    return
      "a variable of ciderui's, which its stylesheets set: write a theme utility (theme.css's names, text-body, bg-alt) or the part that draws it"
  }
  if let style = styleOfClass[name] {
    return "ciderui's class: write \(style)"
  }
  if let parts = parts(ofName: name) {
    return
      "ciderui's class or id, written by its parts alone: use \(parts.joined(separator: " or "))"
  }
  return
    "no class of ciderui's, and every cui- name is ciderui's: name the page's own class without cui-, or use a ciderui part"
}

private func slotUtility(_ word: String) -> String? {
  let matched: (prefixEnd: String.Index, slot: Substring, after: String.Index)? =
    if let open = word.firstRange(of: "-(--cui-c-"),
      let close = word[open.upperBound...].firstIndex(of: ")")
    {
      (
        open.lowerBound, word[word.index(open.lowerBound, offsetBy: 2)..<close],
        word.index(after: close)
      )
    } else if let open = word.firstRange(of: "-[var(--cui-c-"),
      let close = word[open.upperBound...].firstRange(of: ")]")
    {
      (
        open.lowerBound, word[word.index(open.lowerBound, offsetBy: 6)..<close.lowerBound],
        close.upperBound
      )
    } else {
      nil
    }
  guard let matched else { return nil }
  var prefix = String(word[..<matched.prefixEnd])
  var variants = ""
  if let colon = prefix.lastIndex(of: ":") {
    variants = String(prefix[...colon])
    prefix = String(prefix[prefix.index(after: colon)...])
  }
  if prefix.hasPrefix("!") {
    variants += "!"
    prefix.removeFirst()
  }
  guard let utility = slotUtilities["\(prefix)-(\(matched.slot))"] else { return nil }
  return variants + utility + word[matched.after...]
}

func parts(ofName name: String) -> [String]? {
  partsOfPrefix.filter { name == $0.key || name.hasPrefix($0.key + "-") }.max {
    $0.key.count < $1.key.count
  }?.value
}

let partsOfPrefix: [String: [String]] = [
  "cui-accordion": ["Accordion"],
  "cui-pill-button": ["PillButton"],
  "cui-description-list": ["DescriptionList"],
  "cui-text-field": ["TextField"],
  "cui-global-footer": ["GlobalFooter"],
  "cui-global-nav": ["GlobalNav"],
  "cui-text-link": ["TextLink"],
  "cui-message": ["Message"],
  "cui-option-group": ["OptionGroup"],
  "cui-prose": ["Prose"],
  "cui-ribbon": ["Ribbon"],
  "cui-skip": ["GlobalNav"],
  "cui-console-badge": ["ConsoleBadge"],
  "cui-console-banner": ["ConsoleBanner"],
  "cui-console-button": ["ConsoleButton"],
  "cui-console-card": ["ConsoleCard"],
  "cui-console-chart": ["ConsoleChart"],
  "cui-console-checkbox": ["ConsoleCheckbox"],
  "cui-console-code": ["ConsoleCode"],
  "cui-console-confirm": ["ConsoleConfirmDialog"],
  "cui-console-content": ["ConsoleContent"],
  "cui-console-dialog": ["ConsoleDialog"],
  "cui-console-disclosure": ["ConsoleDisclosure"],
  "cui-console-description-list": ["ConsoleDescriptionList"],
  "cui-console-empty-state": ["ConsoleEmptyState"],
  "cui-console-field": ["ConsoleField"],
  "cui-console-select": ["ConsoleField"],
  "cui-console-header": ["ConsoleContent", "ConsoleSection"],
  "cui-console-link": ["ConsoleLink"],
  "cui-console-link-back": ["ConsoleContent"],
  "cui-console-list": ["ConsoleList"],
  "cui-console-sidebar-menu": ["ConsoleSidebar"],
  "cui-console-message": ["ConsoleMessage"],
  "cui-console-page": ["ConsolePage"],
  "cui-console-prose": ["ConsoleProse"],
  "cui-console-section": ["ConsoleSection"],
  "cui-console-sidebar": ["ConsoleSidebar"],
  "cui-console-sidebar-open": ["ConsoleContent"],
  "cui-console-sidebar-skip": ["ConsoleSidebar"],
  "cui-console-status": ["ConsoleStatus"],
  "cui-console-table": ["ConsoleTable"],
  "cui-console-tabs": ["ConsoleTabs"],
  "cui-console-tab": ["ConsoleTabs"],
]

let styleOfClass: [String: String] = Dictionary(
  uniqueKeysWithValues:
    typeStyleCases.map { ("cui-" + kebab($0), "TypeStyle.\($0).class") }
    + consoleTypeStyleCases.map { ("cui-console-" + kebab($0), "ConsoleTypeStyle.\($0).class") }
    + [
      ("cui-dark", "Scheme.dark.class"),
      ("cui-light", "Scheme.light.class, or on a console page ConsolePage(scheme: .light)"),
    ])

let typeStyleCases = [
  "headlineElevated", "headline", "headlineReduced", "eyebrowElevated", "eyebrow", "eyebrowReduced",
  "callout", "label", "quote", "quoteReduced", "manifesto", "introElevated", "intro", "tout",
  "body",
  "bodyTight", "bodyReduced", "bodyReducedTight", "caption",
]

let consoleTypeStyleCases = [
  "h1Plus", "h1PlusEmph", "h1", "h1Emph", "h2", "h3", "h3Emph", "h4", "h4Emph", "h5", "h5Emph",
  "h6",
  "h6Emph", "body", "bodyEmph", "small", "smallEmph", "xs", "xsEmph", "mono",
]

func kebab(_ name: String) -> String {
  name.reduce(into: "") { kebab, character in
    if character.isUppercase {
      kebab += "-" + character.lowercased()
    } else {
      kebab.append(character)
    }
  }
}
