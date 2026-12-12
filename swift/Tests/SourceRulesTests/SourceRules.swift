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
  return (sourceFindings(tokens, allowedImports: allowedImports) + kitNames + silentTraps(tokens))
    .sorted {
      $0.line < $1.line
    }
}

/// Decision 131: an optimized build's `precondition` and `assert` print nothing, so a site's release server would
/// crash naming no part. A copy of TypedHTML's rule at 0f93a0d, deleted once ciderui takes that tag.
private func silentTraps(_ tokens: [Token]) -> [SourceFinding] {
  let silent: Set<String> = ["precondition", "preconditionFailure", "assert", "assertionFailure"]
  return tokens.indices.dropLast().filter { index in
    let token = tokens[index]
    guard token.kind == .word, silent.contains(token.text), tokens[index + 1].text == "(" else {
      return false
    }
    // another type's member of the same name is not the standard library's
    guard index > 0, tokens[index - 1].text == "." else { return true }
    return index > 1 && tokens[index - 2].text == "Swift"
  }.map {
    SourceFinding(
      line: tokens[$0].line, problem: "\(tokens[$0].text)( prints nothing in a release build",
      fix: "trap with fatalError(message, file: fileID, line: line) behind an if")
  }
}
