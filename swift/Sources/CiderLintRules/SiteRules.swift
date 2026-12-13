package import SourceRules

package func siteFindings(_ source: String) -> [SourceFinding] {
  lex(source).filter { $0.kind == .string }.flatMap(literalFindings)
}

private func literalFindings(_ literal: Token) -> [SourceFinding] {
  var findings: [SourceFinding] = []
  let text = withoutEscapes(Array(literal.text), rawHashes: literal.rawHashes)
  var start = 0
  while start < text.count {
    guard !isSeparator(text[start]) else {
      start += 1
      continue
    }
    var end = start
    while end < text.count && !isSeparator(text[end]) { end += 1 }
    let word = String(text[start..<end])
    if let at = word.firstRange(of: "cui-") {
      let line = literal.line + text[..<start].filter { $0 == "\n" }.count
      let name = word[at.lowerBound...].prefix { $0.isLetter || $0.isNumber || $0 == "-" }
      findings.append(
        SourceFinding(line: line, problem: "\"\(word)\"", fix: fix(for: word, name: String(name))))
    }
    start = end
  }
  return findings
}

/// An interpolation is blanked: the lexer gives the strings inside one as tokens of their own.
private func withoutEscapes(_ text: [Character], rawHashes: Int) -> [Character] {
  var out = text
  var at = 0
  while at < text.count {
    guard text[at] == "\\" else {
      at += 1
      continue
    }
    let afterHashes = at + 1 + rawHashes
    guard afterHashes <= text.count,
      (0..<rawHashes).allSatisfy({ text[at + 1 + $0] == "#" })
    else {
      at += 1
      continue
    }
    var end = afterHashes + 1
    if afterHashes < text.count && text[afterHashes] == "(" {
      end = afterHashes + 1
      var depth = 1
      while end < text.count && depth > 0 {
        switch text[end] {
        case "\"":
          end = skipString(in: text, from: end)
          continue
        case "(": depth += 1
        case ")": depth -= 1
        default: break
        }
        end += 1
      }
    }
    for index in at..<min(end, text.count) where text[index] != "\n" {
      out[index] = " "
    }
    at = end
  }
  return out
}

private func skipString(in text: [Character], from quote: Int) -> Int {
  var at = quote + 1
  while at < text.count {
    if text[at] == "\\" {
      at += 2
      continue
    }
    if text[at] == "\"" { return at + 1 }
    at += 1
  }
  return at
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
  guard let open = word.firstRange(of: "-(--cui-c-"),
    let close = word[open.upperBound...].firstIndex(of: ")")
  else { return nil }
  var prefix = String(word[..<open.lowerBound])
  var variants = ""
  if let colon = prefix.lastIndex(of: ":") {
    variants = String(prefix[...colon])
    prefix = String(prefix[prefix.index(after: colon)...])
  }
  if prefix.hasPrefix("!") {
    variants += "!"
    prefix.removeFirst()
  }
  let slot = word[word.index(open.lowerBound, offsetBy: 2)..<close]
  guard let utility = slotUtilities["\(prefix)-(\(slot))"] else { return nil }
  return variants + utility + word[word.index(after: close)...]
}

func parts(ofName name: String) -> [String]? {
  partsOfPrefix.filter { name == $0.key || name.hasPrefix($0.key + "-") }.max {
    $0.key.count < $1.key.count
  }?.value
}

let partsOfPrefix: [String: [String]] = [
  "cui-accordion": ["Accordion"],
  "cui-btn": ["PillButton"],
  "cui-dl": ["DescriptionList"],
  "cui-field": ["TextField"],
  "cui-footer": ["GlobalFooter"],
  "cui-globalnav": ["GlobalNav"],
  "cui-link": ["TextLink"],
  "cui-message": ["Message"],
  "cui-option": ["OptionGroup"],
  "cui-prose": ["Prose"],
  "cui-ribbon": ["Ribbon"],
  "cui-skip": ["GlobalNav"],
  "cui-console-badge": ["ConsoleBadge"],
  "cui-console-banner": ["ConsoleBanner"],
  "cui-console-btn": ["ConsoleButton"],
  "cui-console-card": ["ConsoleCard"],
  "cui-console-chart": ["ConsoleChart"],
  "cui-console-checkbox": ["ConsoleCheckbox"],
  "cui-console-code": ["ConsoleCode"],
  "cui-console-confirm": ["ConsoleConfirmDialog"],
  "cui-console-content": ["ConsoleContent"],
  "cui-console-dialog": ["ConsoleDialog"],
  "cui-console-disclosure": ["ConsoleDisclosure"],
  "cui-console-dl": ["ConsoleDescriptionList"],
  "cui-console-empty": ["ConsoleEmptyState"],
  "cui-console-field": ["ConsoleField"],
  "cui-console-select": ["ConsoleField"],
  "cui-console-header": ["ConsoleContent", "ConsoleSection"],
  "cui-console-link": ["ConsoleLink"],
  "cui-console-link-back": ["ConsoleContent"],
  "cui-console-list": ["ConsoleList"],
  "cui-console-menu": ["ConsoleSidebar"],
  "cui-console-message": ["ConsoleMessage"],
  "cui-console-page": ["ConsolePage"],
  "cui-console-prose": ["ConsoleProse"],
  "cui-console-section": ["ConsoleSection"],
  "cui-console-sidebar": ["ConsoleSidebar"],
  "cui-console-sidebar-open": ["ConsoleContent"],
  "cui-console-skip": ["ConsoleSidebar"],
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
