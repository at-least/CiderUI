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
/// there are any, never whether the text is empty. Judged is a name that the file declares a `String` or a `String?`,
/// where one declaration of the file's top level asks it and writes it as words: an item of a `children: [label]`, or
/// `words.append(label)` where the file declares `words: [any Phrasing]` or `[any Flow]`. Passed are a name that may
/// stand for something else there, which `isEmpty` may be asked of or which may be what is written (the file gives it a
/// list too, or that declaration a `Words` or, by `let label = `, anything but such a text), and a text written in another
/// way, in another declaration or under another name than it is asked by, or under one that the file declares nowhere
/// (`if let text = label, !text.isEmpty`).
private func blankTextFindings(in tokens: [Token]) -> [SourceFinding] {
  let codes = tokens.map { $0.code ?? "" }
  let texts = names(ofType: "String", in: codes[...])
  let lists = names(ofType: "[", in: codes[...])
  return topLevelDeclarations(in: codes).flatMap { declaration in
    let written = writtenAsWords(in: declaration, of: codes)
    let others = lists.union(names(ofType: "Words", in: declaration))
      .union(namesBound(toOtherThan: texts, in: declaration))
    return declaration.indices.dropFirst(2)
      .filter { codes[$0] == "isEmpty" && [".", "?."].contains(codes[$0 - 1]) }
      .compactMap { place -> SourceFinding? in
        let text = path(endingBefore: place - 1, in: declaration)
        guard let name = text.last, texts.contains(name), !others.contains(name),
          written.contains(text)
        else { return nil }
        let asked = text.joined()
        return SourceFinding(
          line: tokens[place].line, problem: "\(asked)\(codes[place - 1])isEmpty",
          fix:
            "a text of spaces alone would be written as words that no one sees: write `if let words = Words(\(asked))`, after an `if let` of the text where it is a `String?`, and `words` in the element (decision 74)"
        )
      }
  }
}

/// Each up to the brace that closes it, and what stands before it at the top level with it.
private func topLevelDeclarations(in codes: [String]) -> [ArraySlice<String>] {
  var depth = 0
  var found: [ArraySlice<String>] = []
  var start = codes.startIndex
  for (place, code) in codes.enumerated() {
    if code == "{" { depth += 1 }
    if code == "}" { depth -= 1 }
    if code == "}", depth == 0 {
      found.append(codes[start...place])
      start = place + 1
    }
  }
  return found + [codes[start...]]
}

/// Each name before `: String`, `: String?` or `: [`; `label: Words(text)` is an argument, not a type.
private func names(ofType type: String, in codes: ArraySlice<String>) -> Set<String> {
  Set(
    codes.indices.dropLast(3).filter {
      codes[$0 + 1] == ":" && codes[$0 + 2] == type && codes[$0 + 3] != "("
    }.map { codes[$0] })
}

/// Each name of a `let label = ` or a `var label = ` whose value is no path to one of the texts, as `row.label` is.
private func namesBound(
  toOtherThan texts: Set<String>, in codes: ArraySlice<String>
) -> Set<String> {
  Set(
    codes.indices.dropLast(4).filter { place in
      guard ["let", "var"].contains(codes[place]), codes[place + 2] == "=" else { return false }
      var last = place + 3
      while last + 2 < codes.endIndex, [".", "?."].contains(codes[last + 1]) { last += 2 }
      return !texts.contains(codes[last]) || codes[last + 1] == "("
    }.map { codes[$0 + 1] })
}

private func writtenAsWords(
  in codes: ArraySlice<String>, of file: [String]
) -> Set<ArraySlice<String>> {
  var written: Set<ArraySlice<String>> = []
  for place in codes.indices.dropLast(3)
  where codes[place...].starts(with: ["children", ":", "["]) {
    written.formUnion(items(after: place + 2, in: codes))
  }
  for place in codes.indices.dropLast(5)
  where codes[(place + 1)...].starts(with: [".", "append", "("])
    && isMarkupList(codes[place], in: file)
  {
    if let item = items(after: place + 3, in: codes).first { written.insert(item) }
  }
  return written
}

/// The words and dots of `row.title`, whose last word stands before `end`.
private func path(endingBefore end: Int, in codes: ArraySlice<String>) -> ArraySlice<String> {
  var start = end - 1
  while start >= codes.startIndex + 2, [".", "?."].contains(codes[start - 1]) { start -= 2 }
  return codes[start..<end]
}

/// What stands between the commas of the list or the parentheses that open at `open`.
private func items(after open: Int, in codes: ArraySlice<String>) -> [ArraySlice<String>] {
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
