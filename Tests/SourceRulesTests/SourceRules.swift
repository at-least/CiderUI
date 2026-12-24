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
  return (sourceFindings(tokens, allowedImports: allowedImports) + kitNames)
    .sorted {
      $0.line < $1.line
    }
}
