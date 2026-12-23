package import SourceRules

/// Decision 104, in a target that takes CiderLint.
package func siteFindings(_ source: String) -> [SourceFinding] {
  refusedWords(source).map {
    let fix = fix(for: $0.word, name: $0.name)
    return SourceFinding(
      line: $0.line, problem: "\"\($0.word)\"", fix: "\(fix.what): \(fix.own)")
  }
}

/// Decision 104, in a target without the kit that one with CiderLint depends on.
package func dependencyFindings(
  _ source: String, in dependency: Dependency
) -> [SourceFinding] {
  refusedWords(source).map {
    SourceFinding(
      line: $0.line, problem: "\"\($0.word)\"",
      fix: fix(for: $0.word, name: $0.name).text(inTargetWithoutTheKit: dependency))
  }
}

private func refusedWords(_ source: String) -> [(line: Int, word: String, name: String)] {
  var refused: [(line: Int, word: String, name: String)] = []
  for literal in lex(source) where literal.kind == .string {
    for segment in literal.literalSegments() {
      for raw in segment.text.split(whereSeparator: isSeparator) {
        let word = String(raw)
        if let at = word.firstRange(of: "cui-") {
          let name = word[at.lowerBound...].prefix { $0.isLetter || $0.isNumber || $0 == "-" }
          refused.append((segment.line, word, String(name)))
        }
      }
    }
  }
  return refused
}

private func isSeparator(_ character: Character) -> Bool {
  character.isWhitespace || "\"'<>=,;{}".contains(character)
}

/// What a refused word is, and what to write for it.
private struct Fix {
  let what: String
  /// The whole fix, for a target that has the kit at hand.
  let own: String
  /// The part of it that a target without the kit can write as well, nil where there is none.
  let anywhere: String?
  /// The part that only a target that depends on ciderui can write, nil where there is none.
  let withCiderui: String?

  /// The fix as told in a target that does not depend on ciderui: what it can write itself, then what goes to a target
  /// that does; and of a file SwiftPM fetched, which no site edits, where to change it.
  func text(inTargetWithoutTheKit dependency: Dependency) -> String {
    let target = dependency.target
    let elsewhere = withCiderui.map {
      "take it out of \(target) and \($0) in a target that depends on ciderui, as \(target), which \(dependency.dependent) depends on, does not"
    }
    let checkout = dependency.fetchedPackage.map {
      "; this file is SwiftPM's checkout of the package \($0): change it in that package's own repository and take the version that has the change, or take away the dependency that brings \(target) to \(dependency.dependent)"
    }
    return "\(what): " + [anywhere, elsewhere].compactMap { $0 }.joined(separator: ", or ")
      + (checkout ?? "")
  }
}

private func fix(for word: String, name: String) -> Fix {
  if let utility = slotUtility(word) {
    return Fix(
      what: "reads ciderui's color variable directly", own: "write \(utility)",
      anywhere: "write \(utility)", withCiderui: nil)
  }
  if word.contains("--cui-") {
    let utility = "write a theme utility (theme.css's names, text-body, bg-alt)"
    return Fix(
      what: "a variable of ciderui's, which its stylesheets set",
      own: "\(utility) or the part that draws it",
      anywhere: utility, withCiderui: "write the part that draws it")
  }
  if let style = styleOfClass[name] {
    return Fix(
      what: "ciderui's class", own: "write \(style)",
      anywhere: nil, withCiderui: "write \(style)")
  }
  if let parts = parts(ofName: name) {
    let use = "use \(parts.joined(separator: " or "))"
    return Fix(
      what: "ciderui's class or id, written by its parts alone", own: use,
      anywhere: nil, withCiderui: use)
  }
  let rename = "name the page's own class without cui-"
  let use = "use a ciderui part"
  return Fix(
    what: "no class of ciderui's, and every cui- name is ciderui's", own: "\(rename), or \(use)",
    anywhere: rename, withCiderui: use)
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
/// pass with silently. A line that ends with `plantedMarker` as a comment names one on purpose.
package func testFindings(_ source: String) -> [SourceFinding] {
  let lines = source.split(separator: "\n", omittingEmptySubsequences: false)
  let segments = lex(source).filter { $0.kind == .string }.flatMap { $0.literalSegments() }
  let marked = Set(
    lines.indices.filter { index in
      lines[index].reversed().drop(while: \.isWhitespace).starts(with: plantedMarker.reversed())
        && !segments.contains { $0.line == index + 1 && $0.text.contains(plantedMarker) }
    }.map { $0 + 1 })
  return segments.filter { !marked.contains($0.line) }.flatMap { segment in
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
