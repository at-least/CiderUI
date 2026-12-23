import SourceRules

@testable import generate

let allowedImports: Set<String> = ["TypedHTML", "CiderKit", "CiderIcons"]

/// TypedHTML's library rules and decision 83's.
func libraryFindings(in source: String, isKitFile: Bool = false) -> [SourceFinding] {
  let tokens = lex(source)
  let kitNames =
    isKitFile
    ? []
    : tokens.filter { $0.kind == .string && $0.text.contains("cui-") }.map {
      SourceFinding(
        line: $0.line, problem: "a cui- string outside Kit.swift",
        fix: "name the class or id in the module's Kit.swift and read it from there (decision 83)")
    }
  return (sourceFindings(tokens, allowedImports: allowedImports) + kitNames)
    .sorted {
      $0.line < $1.line
    }
}

/// The words Swift reads as a keyword in their place alone, beside the reserved ones the generator writes in backquotes.
private let contextualKeywords: Set<String> = [
  "actor", "any", "async", "borrowing", "consuming", "convenience", "distributed", "dynamic",
  "final", "get", "indirect", "infix", "isolated", "lazy", "macro", "mutating", "nonisolated",
  "nonmutating", "optional", "override", "package", "postfix", "prefix", "required", "sending",
  "set", "some", "unowned", "weak", "willSet", "didSet",
]

private func isMarkOrKeyword(_ text: String) -> Bool {
  guard let first = text.first else { return false }
  return text.allSatisfy { "(){}[],:;=-+*/%<>!&|^~?.".contains($0) } || "@#".contains(first)
    || swiftKeywords.contains(text) || contextualKeywords.contains(text)
}

/// Each comparison of a token's `text` with a mark or a keyword of Swift whose condition does not ask the token's kind,
/// as a string literal of that text passes for it. Read in a file that imports SourceRules, whose `Token` it is: by `==`
/// and `!=`, `hasPrefix`, a list's `contains` and `switch`, on the `text` or on a name given it by `let`.
func textComparisons(in source: String) -> [SourceFinding] {
  let tokens = lex(source)
  guard
    tokens.indices.dropLast().contains(where: {
      tokens[$0].code == "import" && tokens[$0 + 1].code == "SourceRules"
    })
  else { return [] }
  var findings: [SourceFinding] = []
  for index in tokens.indices.dropFirst(2)
  where tokens[index].code == "text" && memberMarks.contains(tokens[index - 1].code) {
    let start = expressionStart(endingAt: index - 2, in: tokens)
    let token = Array(tokens[start...(index - 2)])
    var places = [start...index]
    if start >= 2, tokens[start - 1].code == "=", tokens[start - 2].kind == .word,
      index + 1 == tokens.count || tokens[index + 1].line > tokens[index].line
    {
      places += uses(of: tokens[start - 2].code, after: index, in: tokens)
    }
    for place in places where !asksTheKind(of: token, near: place, in: tokens) {
      for literal in literals(comparedWith: place, in: tokens) where isMarkOrKeyword(literal.text) {
        let written = token.map(\.text).joined()
        findings.append(
          SourceFinding(
            line: tokens[place.upperBound].line,
            problem: "\(written).text compared with \"\(literal.text)\"",
            fix:
              "a string literal of that text passes for it: compare \(written).code, which is \"\" for a string or a regex, or ask \(written).kind in the same condition"
          ))
      }
    }
  }
  return findings
}

private let memberMarks: Set<String> = [".", "?.", "!."]

/// The place where the expression of names, members, calls and subscripts that ends at `end` begins.
private func expressionStart(endingAt end: Int, in tokens: [Token]) -> Int {
  var start = end
  while true {
    while start > 0, [")", "]"].contains(tokens[start].code) {
      start = opening(of: start, in: tokens)
      if start > 0, tokens[start - 1].kind == .word { start -= 1 }
    }
    guard start >= 2, memberMarks.contains(tokens[start - 1].code) else { return start }
    start -= 2
  }
}

private func opening(of close: Int, in tokens: [Token]) -> Int {
  var depth = 0
  for index in stride(from: close, through: 0, by: -1) {
    if [")", "]", "}"].contains(tokens[index].code) { depth += 1 }
    if ["(", "[", "{"].contains(tokens[index].code) { depth -= 1 }
    if depth == 0 { return index }
  }
  return 0
}

/// Each place the name stands by itself, to the end of the braces its declaration is in.
private func uses(of name: String, after index: Int, in tokens: [Token]) -> [ClosedRange<Int>] {
  var places: [ClosedRange<Int>] = []
  var depth = 0
  for place in tokens.indices.dropFirst(index + 1) {
    if tokens[place].code == "{" { depth += 1 }
    if tokens[place].code == "}" { depth -= 1 }
    if depth < 0 { break }
    if tokens[place].code == name, !memberMarks.contains(tokens[place - 1].code) {
      places.append(place...place)
    }
  }
  return places
}

/// Whether the condition the text stands in names the same token's `kind`: before it, back to the brace or the keyword
/// that begins the condition, or after it on its line.
private func asksTheKind(
  of token: [Token], near place: ClosedRange<Int>, in tokens: [Token]
) -> Bool {
  let asked = token.map(\.text)
  func asksKind(at index: Int) -> Bool {
    index >= asked.count + 1 && tokens[index].code == "kind"
      && memberMarks.contains(tokens[index - 1].code)
      && tokens[(index - 1 - asked.count)..<(index - 1)].map(\.text) == asked
  }
  let boundaries: Set<String> = [
    "{", "}", ";", "if", "guard", "while", "where", "case", "return", "let", "var", "switch",
  ]
  let before = tokens[..<place.lowerBound].lastIndex { boundaries.contains($0.code) } ?? 0
  let line = tokens[place.upperBound].line
  let after = tokens[place.upperBound...].prefix { $0.line == line }.endIndex
  return (before..<after).contains(where: asksKind(at:))
}

/// The string literals that the expression at `place` is compared with.
private func literals(comparedWith place: ClosedRange<Int>, in tokens: [Token]) -> [Token] {
  func code(_ index: Int) -> String { tokens.indices.contains(index) ? tokens[index].code : "" }
  func strings(_ range: Range<Int>) -> [Token] {
    tokens[range.clamped(to: tokens.indices)].filter { $0.kind == .string }
  }
  let (start, end) = (place.lowerBound, place.upperBound)
  let equality: Set<String> = ["==", "!="]
  if equality.contains(code(end + 1)) { return strings(end + 2..<end + 3) }
  if equality.contains(code(start - 1)) { return strings(start - 2..<start - 1) }
  if code(end + 1) == ".", code(end + 2) == "hasPrefix" { return strings(end + 4..<end + 5) }
  if code(start - 1) == "(", code(start - 2) == "contains", start >= 4 {
    if code(start - 4) == "]" { return strings(opening(of: start - 4, in: tokens)..<start - 4) }
    return listed(by: code(start - 4), in: tokens)
  }
  if code(start - 1) == "switch", code(end + 1) == "{" {
    return patterns(after: end + 1, in: tokens)
  }
  return []
}

/// The strings of the list the file gives the name by `let <name> = [` or `let <name>: <type> = [`.
private func listed(by name: String, in tokens: [Token]) -> [Token] {
  guard
    let declared = tokens.indices.dropLast().first(where: {
      tokens[$0].code == "let" && tokens[$0 + 1].code == name
    }),
    let equals = tokens[declared...].firstIndex(where: { $0.code == "=" }),
    equals + 1 < tokens.count, tokens[equals + 1].code == "["
  else { return [] }
  let list = tokens[(equals + 1)...]
  return Array(list.prefix { $0.code != "]" }).filter { $0.kind == .string }
}

/// The strings of the `case` patterns of the switch whose brace opens at `open`.
private func patterns(after open: Int, in tokens: [Token]) -> [Token] {
  var found: [Token] = []
  var depth = 0
  var inPattern = false
  for token in tokens[open...] {
    if ["{", "(", "["].contains(token.code) { depth += 1 }
    if ["}", ")", "]"].contains(token.code) { depth -= 1 }
    if depth == 0 { break }
    guard depth == 1 else { continue }
    if token.code == "case" { inPattern = true }
    if [":", "where"].contains(token.code) { inPattern = false }
    if inPattern, token.kind == .string { found.append(token) }
  }
  return found
}
