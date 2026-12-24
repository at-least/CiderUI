package import SourceRules

/// Decision 104, in a target that takes CiderLint.
package func siteFindings(_ source: String) -> [SourceFinding] {
  findings(source) { $0 }
}

/// Decision 104, in a target without the kit that one with CiderLint, the dependent, depends on.
package func dependencyFindings(
  _ source: String, target: String, dependent: String
) -> [SourceFinding] {
  findings(source) {
    "take it out of \(target) and \($0) in a target that depends on CiderSite or CiderConsole, as \(target) does not (\(dependent) depends on \(target), directly or through another target)"
  }
}

/// `withKit` says a fix that only a target with the kit can write, `write …` or `use …`, to the target's reader.
private func findings(_ source: String, withKit: (String) -> String) -> [SourceFinding] {
  let tokens = lex(source)
  return interpolationFindings(tokens)
    + tokens.filter { $0.kind == .string }.flatMap { literalFindings($0, withKit: withKit) }
}

/// Decision 104, in every target read: the conformance without which a class with an interpolation does not compile
/// (Tests/CompileFail/class-interpolated.swift), as the name such a class holds stands nowhere in the source. TypedHTML's
/// agent is told of it: this rule goes once TypedHTML's lint refuses the conformance.
private func interpolationFindings(_ tokens: [Token]) -> [SourceFinding] {
  let conformance = "ExpressibleByStringInterpolation"
  return tokens.indices.filter { tokens[$0].code == "extension" }.compactMap { start in
    let head = tokens[(start + 1)...].prefix { $0.code != "{" }
    let type = head.prefix { $0.code != ":" }
    let name = type.map { String(($0.code ?? "").unicodeScalars.filter { $0 != "`" }) }
    guard [["Class"], ["TypedHTML", ".", "Class"]].contains(name),
      let named = head[type.endIndex...].first(where: { $0.code == conformance })
    else { return nil }
    return SourceFinding(
      line: named.line, problem: "extension Class: \(conformance)",
      fix:
        "a class with an interpolation has a name that stands nowhere in the source, where no lint reads it: delete the conformance and write each class as a literal, as class: [\"card\"]; a class chosen at run time is a switch over literals, as let width: Class = switch size { case .large: \"card-wide\"; case .small: \"card\" }"
    )
  }
}

private func literalFindings(_ literal: Token, withKit: (String) -> String) -> [SourceFinding] {
  var findings: [SourceFinding] = []
  for segment in literal.literalSegments() {
    for raw in segment.text.split(whereSeparator: isSeparator) {
      let word = String(raw)
      if let at = word.firstRange(of: "cui-") {
        let name = word[at.lowerBound...].prefix { $0.isLetter || $0.isNumber || $0 == "-" }
        findings.append(
          SourceFinding(
            line: segment.line, problem: "\"\(word)\"",
            fix: fix(for: word, name: String(name), withKit: withKit)))
      }
    }
  }
  return findings
}

private func isSeparator(_ character: Character) -> Bool {
  character.isWhitespace || "\"'<>=,;{}".contains(character)
}

private func fix(for word: String, name: String, withKit: (String) -> String) -> String {
  if let utility = slotUtility(word) {
    return "reads ciderui's color variable directly: write \(utility)"
  }
  if word.contains("--cui-") {
    return
      "a variable of ciderui's, which its stylesheets set: write a theme utility (theme.css's names, text-body, bg-alt), or \(withKit("write the part that draws it"))"
  }
  if let style = styleOfClass[name] {
    return "ciderui's class: \(withKit("write \(style)"))"
  }
  if let parts = parts(ofName: name) {
    return
      "ciderui's class or id, written by its parts alone: \(withKit("use \(parts.joined(separator: " or "))"))"
  }
  return
    "no class of ciderui's, and every cui- name is ciderui's: name the page's own class without cui-, or \(withKit("use a ciderui part"))"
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

/// Decision 104, in a test target: a `cui-` name the kit does not write, which a test asserting a class absent would
/// pass with silently; a line that ends with `plantedMarker` as a comment names one on purpose. And the conformance that
/// `interpolationFindings` refuses, which no marker excuses.
package func testFindings(_ source: String) -> [SourceFinding] {
  // by scalars, as the lexer counts lines: "\r\n" is one Character
  let lines = source.unicodeScalars.split(separator: "\n", omittingEmptySubsequences: false)
  let tokens = lex(source)
  let segments = tokens.filter { $0.kind == .string }.flatMap { $0.literalSegments() }
  let marked = Set(
    lines.indices.filter { index in
      lines[index].reversed().drop(while: \.properties.isWhitespace)
        .starts(with: plantedMarker.unicodeScalars.reversed())
        && !segments.contains { $0.line == index + 1 && $0.text.contains(plantedMarker) }
    }.map { $0 + 1 })
  return interpolationFindings(tokens)
    + segments.filter { !marked.contains($0.line) }.flatMap { segment in
      unknownNames(in: segment.text).map {
        SourceFinding(line: segment.line, problem: "\"\($0)\"", fix: unknownFix(for: $0))
      }
    }
}

/// What a test writes at the end of a line that names a `cui-` name the kit does not write on purpose.
package let plantedMarker = "// ciderui-lint: planted"

/// Each `cui-` name in the text that is no name the kit writes, nor under a prefix it writes; a `--cui-` variable is
/// not a name, and a name ending in - is a prefix, which passes where the kit writes a name under it.
func unknownNames(in text: String) -> [String] {
  var found: [String] = []
  var rest = text[...]
  while let at = rest.firstRange(of: "cui-") {
    let name = String(rest[at.lowerBound...].prefix { $0.isLetter || $0.isNumber || $0 == "-" })
    let variable = rest[..<at.lowerBound].hasSuffix("--")
    rest = rest[at.upperBound...]
    if variable || isKits(name) { continue }
    found.append(name)
  }
  return found
}

func isKits(_ name: String) -> Bool {
  if name.hasSuffix("-") {
    return kitNames.contains { $0.hasPrefix(name) }
  }
  return kitNames.contains(name) || kitNames.contains { $0.hasSuffix("-") && name.hasPrefix($0) }
}

private func unknownFix(for name: String) -> String {
  let planted = "or, where the test names it on purpose, end its line with \(plantedMarker)"
  if let (old, new) = renamed(name) {
    let renamed = new + name.dropFirst(old.count)
    return isKits(renamed)
      ? "the kit renamed \(old) \(new) (0.10.0): write \(renamed)"
      : "the kit renamed \(old) \(new) (0.10.0) and writes no \(renamed): \(written(under: renamed))\(planted)"
  }
  return "the kit writes no such class or id: \(written(under: name))\(planted)"
}

/// The rename a name falls under, unless it is under the new name already (cui-option-group under cui-option).
func renamed(_ name: String) -> (old: String, new: String)? {
  func under(_ prefix: String) -> Bool { name == prefix || name.hasPrefix(prefix + "-") }
  return renamedPrefixes.filter { under($0.key) && !under($0.value) }.max {
    $0.key.count < $1.key.count
  }
  .map { ($0.key, $0.value) }
}

/// The names the kit writes under the part whose prefix the name holds, as the ones a test can name instead.
private func written(under name: String) -> String {
  guard
    let prefix = partsOfPrefix.keys.filter({ name == $0 || name.hasPrefix($0 + "-") }).max(by: {
      $0.count < $1.count
    })
  else { return "name a class or id it writes, " }
  let names = kitNames.filter { $0 == prefix || $0.hasPrefix(prefix + "-") }.sorted()
  return "it writes \(names.joined(separator: ", ")) under \(prefix): name one of them, "
}

/// The `cui-` names a release renamed, each to the one that took its place, so a test naming the old one is told the
/// new; a prefix stands for itself and every name under it.
let renamedPrefixes: [String: String] = [
  "cui-btn": "cui-pill-button",
  "cui-dl": "cui-description-list",
  "cui-field": "cui-text-field",
  "cui-footer": "cui-global-footer",
  "cui-globalnav": "cui-global-nav",
  "cui-link": "cui-text-link",
  "cui-option": "cui-option-group",
  "cui-console-btn": "cui-console-button",
  "cui-console-dl": "cui-console-description-list",
  "cui-console-empty": "cui-console-empty-state",
  "cui-console-menu": "cui-console-sidebar-menu",
  "cui-console-skip": "cui-console-sidebar-skip",
]
