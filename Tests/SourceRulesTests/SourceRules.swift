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
/// where one `func`, `init` or computed property, the innermost, asks it and writes it as words: an item of a
/// `children: [label]`, or `words.append(label)` where the file declares `words: [any Phrasing]` or `[any Flow]`. Passed
/// are a name that the file gives a list too, which `isEmpty` may be asked of; a name alone, not `row.label`, that the same
/// function gives a `Words` or, by `let label = `, anything but such a text; and a text written in another way, in
/// another function or under another name than it is asked by, or under one that the file declares nowhere
/// (`if let text = label, !text.isEmpty`). Refused without need is a text asked for another purpose in the function that
/// writes a `Words` of the same name from a closure's parameter or a pattern (`labels.map { label in … }`).
private func blankTextFindings(in tokens: [Token]) -> [SourceFinding] {
  let codes = tokens.map { $0.code ?? "" }
  let texts = names(ofType: "String", in: codes[...])
  let lists = names(ofType: "[", in: codes[...])
  let functions = functions(in: codes)
  return codes.indices.dropFirst(2)
    .filter { codes[$0] == "isEmpty" && [".", "?."].contains(codes[$0 - 1]) }
    .compactMap { place in
      let function = codes[functions.first { $0.contains(place) } ?? codes.indices]
      let text = path(endingBefore: place - 1, in: function)
      guard let name = text.last, texts.contains(name), !lists.contains(name),
        writtenAsWords(in: function, of: codes).contains(text)
      else { return nil }
      let others = names(ofType: "Words", in: function)
        .union(namesBound(toOtherThan: texts, in: function))
      guard text.count > 1 || !others.contains(name) else { return nil }
      let asked = text.joined()
      return SourceFinding(
        line: tokens[place].line, problem: "\(asked)\(codes[place - 1])isEmpty",
        fix:
          "a text of spaces alone would be written as words that no one sees: write `if let words = Words(\(asked))`, after an `if let` of the text where it is a `String?`, and `words` in the element (decision 74)"
      )
    }
}

/// Each `func`, `init` and computed property from that word to the brace that closes it, an inner one before the one
/// round it.
private func functions(in codes: [String]) -> [Range<Int>] {
  var found: [Range<Int>] = []
  var open: [Int?] = []
  var head = 0
  for (place, code) in codes.enumerated() where code == "{" || code == "}" {
    if code == "{" {
      open.append(functionStart(in: codes[head..<place]))
    } else if let start = open.popLast() ?? nil {
      found.append(start..<place + 1)
    }
    head = place + 1
  }
  return found
}

/// Where the function begins whose body's brace follows `head`: not at a call of an `init`, nor at a `var` with a value or
/// with a statement or a type of its own before the brace.
private func functionStart(in head: ArraySlice<String>) -> Int? {
  let ends: Set<String> = [
    "=", "if", "guard", "for", "while", "repeat", "do", "switch", "struct", "enum", "class",
    "actor", "extension", "protocol",
  ]
  return head.indices.last { place in
    switch head[place] {
    case "func": true
    case "init": place == head.startIndex || head[place - 1] != "."
    case "var": ends.isDisjoint(with: head[place...])
    default: false
    }
  }
}

/// Each name before `: String`, `: String?` or `: [`; `label: Words(text)` is an argument, not a type.
private func names(ofType type: String, in codes: ArraySlice<String>) -> Set<String> {
  Set(
    codes.indices.dropLast(2).filter {
      codes[$0 + 1] == ":" && codes[$0 + 2] == type && codes[($0 + 3)...].first != "("
    }.map { codes[$0] })
}

/// Each name of a `let label = ` or a `var label = ` whose value is no path to one of the texts, as `row.label` is.
private func namesBound(
  toOtherThan texts: Set<String>, in codes: ArraySlice<String>
) -> Set<String> {
  Set(
    codes.indices.dropLast(3).filter { place in
      guard ["let", "var"].contains(codes[place]), codes[place + 2] == "=" else { return false }
      var last = place + 3
      while last + 2 < codes.endIndex, [".", "?."].contains(codes[last + 1]) { last += 2 }
      return !texts.contains(codes[last]) || codes[(last + 1)...].first == "("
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
