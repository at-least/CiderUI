import SourceRules

let allowedImports: Set<String> = ["TypedHTML", "CiderKit", "CiderIcons"]

/// TypedHTML's library rules and decision 83's.
func libraryFindings(in source: String, isKitFile: Bool = false) -> [SourceFinding] {
  let tokens = lex(source)
  let kitNames =
    isKitFile
    ? []
    : tokens.filter { $0.kind == .string && $0.literal?.contains("cui-") == true }.map {
      SourceFinding(
        line: $0.line, problem: "a cui- string outside Kit.swift",
        fix: "name the class or id in the module's Kit.swift and read it from there (decision 83)")
    }
  return
    (sourceFindings(tokens, allowedImports: allowedImports) + kitNames
    + blankTextFindings(in: tokens))
    .sorted {
      $0.line < $1.line
    }
}

/// Decision 74: a text of spaces alone is no words, so a part that writes a `String` as words asks `Words(text)` whether
/// there are any, never whether the text is empty. Judged is a name that the file declares a `String` and writes as
/// words: an item of a `children: [label]`, or `words.append(label)` where the file declares `words: [any Phrasing]` or
/// `[any Flow]`. Passed are a name that the file gives a list too, which `isEmpty` may be asked of, and a text written
/// in another way or under another name than it is asked by.
private func blankTextFindings(in tokens: [Token]) -> [SourceFinding] {
  let codes = tokens.map { $0.code ?? "" }
  /// The words and dots of `row.title`, which ends before `end`.
  func path(endingBefore end: Int) -> ArraySlice<String> {
    var start = end - 1
    while start >= 2, [".", "?."].contains(codes[start - 1]) { start -= 2 }
    return codes[max(start, 0)..<end]
  }
  var texts: Set<String> = []
  var lists: Set<String> = []
  var written: Set<ArraySlice<String>> = []
  for place in codes.indices.dropLast(3) where codes[place + 1] == ":" {
    if codes[place + 2] == "String", codes[place + 3] != "?" { texts.insert(codes[place]) }
    if codes[place + 2] == "[" { lists.insert(codes[place]) }
    if codes[place] == "children", codes[place + 2] == "[" {
      written.formUnion(items(after: place + 2, in: codes))
    }
  }
  let appended: ArraySlice = [".", "append", "("]
  for place in codes.indices.dropLast(5)
  where codes[(place + 1)...].starts(with: appended) && isMarkupList(codes[place], in: codes) {
    if let item = items(after: place + 3, in: codes).first { written.insert(item) }
  }
  return codes.indices.dropFirst(2).filter { codes[$0] == "isEmpty" && codes[$0 - 1] == "." }
    .compactMap { place in
      let text = path(endingBefore: place - 1)
      guard let name = text.last, texts.contains(name), !lists.contains(name),
        written.contains(text)
      else { return nil }
      let asked = text.joined()
      return SourceFinding(
        line: tokens[place].line, problem: "\(asked).isEmpty",
        fix:
          "a text of spaces alone would be written as words that no one sees: write `if let words = Words(\(asked))`, and `words` in the element (decision 74)"
      )
    }
}

/// What stands between the commas of the list or the parentheses that open at `open`.
private func items(after open: Int, in codes: [String]) -> [ArraySlice<String>] {
  var depth = 0
  let inside = codes[(open + 1)...].prefix { code in
    if ["(", "[", "{"].contains(code) { depth += 1 }
    if [")", "]", "}"].contains(code) { depth -= 1 }
    return depth >= 0
  }
  return inside.split { code in
    if ["(", "[", "{"].contains(code) { depth += 1 }
    if [")", "]", "}"].contains(code) { depth -= 1 }
    return code == "," && depth == -1
  }
}

private func isMarkupList(_ name: String, in codes: [String]) -> Bool {
  ["Phrasing", "Flow"].contains { kind in
    codes.indices.contains { codes[$0...].starts(with: [name, ":", "[", "any", kind, "]"]) }
  }
}
