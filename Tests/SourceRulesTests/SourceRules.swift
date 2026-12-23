import SourceRules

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

/// Each comparison of a token's `text` with a string literal whose condition does not ask the token's kind, as a string
/// literal of the code read passes for the word or the mark of that text. A token is what a name with "token" in it holds,
/// or a list's so named by a subscript: `token`, `tokens[at]`.
/// It does not see a token by another name (`$0`, `segment[0]`, `tokens.last`), a text given a name by `let`, a key
/// path, a list that is a name's (`marks.contains(token.text)`), nor that a kind is asked in a statement of its own just
/// before.
func textComparisons(in source: String) -> [SourceFinding] {
  // another file's `token` is no `Token`, and has no `code`
  guard source.contains("import SourceRules") else { return [] }
  let tokens = lex(source)
  return tokens.indices.compactMap { index in
    guard tokens[index].code == "text", let start = tokenStart(before: index, in: tokens),
      isComparedWithAString(start...index, in: tokens), !asksTheKind(start...index, in: tokens)
    else { return nil }
    let written = tokens[start..<(index - 1)].map(\.text).joined()
    return SourceFinding(
      line: tokens[index].line, problem: "\(written).text compared with a string literal",
      fix:
        "a string literal of that text passes for it: compare \(written).code, which is \"\" for a string or a regex, or ask \(written).kind in the same condition"
    )
  }
}

/// Where `token` or `tokens[…]` begins, whose member stands at `member`.
private func tokenStart(before member: Int, in tokens: [Token]) -> Int? {
  guard member >= 2, [".", "?.", "!."].contains(tokens[member - 1].code) else { return nil }
  var start = member - 2
  if tokens[start].code == "]" { start = opening(of: start, in: tokens) - 1 }
  return start >= 0 && tokens[start].code.lowercased().contains("token") ? start : nil
}

private func opening(of close: Int, in tokens: [Token]) -> Int {
  var depth = 0
  return tokens[...close].lastIndex {
    if $0.code == "]" { depth += 1 }
    if $0.code == "[" { depth -= 1 }
    return depth == 0
  } ?? 0
}

private func isComparedWithAString(_ text: ClosedRange<Int>, in tokens: [Token]) -> Bool {
  func code(_ index: Int) -> String { tokens.indices.contains(index) ? tokens[index].code : "" }
  func isString(_ index: Int) -> Bool {
    tokens.indices.contains(index) && tokens[index].kind == .string
  }
  let (before, after) = (text.lowerBound - 1, text.upperBound + 1)
  if ["==", "!="].contains(code(after)) { return isString(after + 1) }
  if ["==", "!="].contains(code(before)) { return isString(before - 1) }
  if ["hasPrefix", "hasSuffix", "contains"].contains(code(after + 1)) {
    return isString(after + 3)
  }
  if code(before) == "(", code(before - 1) == "contains", code(before - 3) == "]" {
    return (opening(of: before - 3, in: tokens)..<before).contains(where: isString)
  }
  return code(before) == "switch"
}

/// Whether the condition the text stands in names the same token's `kind`: before it, or after it on its line.
private func asksTheKind(_ text: ClosedRange<Int>, in tokens: [Token]) -> Bool {
  let ends: Set<String> = [
    "{", "}", ";", "||", "if", "guard", "while", "where", "case", "return", "let", "var", "switch",
  ]
  let before = tokens[..<text.lowerBound].reversed().prefix { !ends.contains($0.code) }.count
  let after = tokens[text.upperBound...].prefix {
    $0.line == tokens[text.upperBound].line && !ends.contains($0.code)
  }
  let condition = tokens[(text.lowerBound - before)..<after.endIndex]
  let asked = tokens[text].dropLast(2).map(\.text)
  return condition.indices.contains { index in
    tokens[index].code == "kind" && index - 1 - asked.count >= condition.startIndex
      && tokens[(index - 1 - asked.count)..<(index - 1)].map(\.text) == asked
  }
}
