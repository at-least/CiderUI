import Foundation
import Repository
import SourceRules

struct MissingFolder: Error, CustomStringConvertible {
  let folder: URL
  var description: String { "no folder \(folder.path): the test reads its files" }
}

func files(under folder: URL, suffix: String) throws -> [URL] {
  let skipped: Set<String> = [".build", "node_modules", ".git", ".claude"]
  var found: [URL] = []
  // attributesOfItem, not fileExists(atPath:isDirectory:), whose pointer argument is unsafe (decision 134).
  let attributes = try? FileManager.default.attributesOfItem(atPath: folder.path)
  guard attributes?[.type] as? FileAttributeType == .typeDirectory,
    let walk = FileManager.default.enumerator(at: folder, includingPropertiesForKeys: nil)
  else { throw MissingFolder(folder: folder) }
  while let url = walk.nextObject() as? URL {
    if skipped.contains(url.lastPathComponent) {
      walk.skipDescendants()
    } else if url.lastPathComponent.hasSuffix(suffix) {
      found.append(url)
    }
  }
  return found.sorted { $0.path < $1.path }
}

/// `fileID` and `line` are left out of the labels, as the documents leave them out.
struct SwiftNames {
  var words: Set<String> = []
  var types: Set<String> = []
  var signatures: [String: [[String]]] = [:]

  init(sources: [String]) {
    for source in sources {
      let tokens = lex(source)
      var scopes: [String] = []
      var pendingType: String?
      for (index, token) in tokens.enumerated() {
        if token.kind == .word { words.insert(token.text) }
        let owner = scopes.last ?? ""
        switch token.text {
        case "struct", "enum", "class", "protocol", "actor", "extension":
          var next = index + 1
          var path: [String] = []
          while next < tokens.count, tokens[next].kind == .word {
            path.append(tokens[next].text)
            guard next + 2 < tokens.count, tokens[next + 1].text == "." else { break }
            next += 2
          }
          if token.kind == .word, let name = path.last {
            let isExtension = token.text == "extension"
            pendingType = ((isExtension || owner.isEmpty ? [] : [owner]) + path).joined(
              separator: ".")
            types.insert(name)
          }
        case "{":
          scopes.append(pendingType ?? owner)
          pendingType = nil
        case "}":
          _ = scopes.popLast()
        case "func", "case":
          guard token.kind == .word, index + 2 < tokens.count, tokens[index + 1].kind == .word,
            !["let", "var"].contains(tokens[index + 1].text)
          else { continue }
          let labels = parameterLabels(in: tokens, from: index + 2, isCase: token.text == "case")
          signatures[path(of: tokens[index + 1].text, in: owner), default: []].append(labels ?? [])
        case "init":
          // `self.init(…)` and `.init(…)` call an init; they declare none
          guard index == 0 || tokens[index - 1].text != "." else { continue }
          if let labels = parameterLabels(in: tokens, from: index + 1, isCase: false) {
            signatures[path(of: "init", in: owner), default: []].append(labels)
          }
        default:
          break
        }
      }
    }
  }

  private func path(of name: String, in owner: String) -> String {
    owner.isEmpty ? name : "\(owner).\(name)"
  }

  /// A case's unlabeled value is `_`, as a document writes it (`.link(_:)`).
  private func parameterLabels(in tokens: [Token], from start: Int, isCase: Bool) -> [String]? {
    var index = start
    if index < tokens.count, tokens[index].text == "?" || tokens[index].text == "<" {
      while index < tokens.count, tokens[index].text != "(", tokens[index].text != "{" {
        index += 1
      }
    }
    guard index < tokens.count, tokens[index].text == "(" else { return nil }
    var segments: [[Token]] = [[]]
    var depth = 0
    index += 1
    while index < tokens.count {
      let text = tokens[index].text
      if text == ")" && depth == 0 { break }
      if text == "(" || text == "[" { depth += 1 }
      if text == ")" || text == "]" { depth -= 1 }
      if text == "," && depth == 0 {
        segments.append([])
      } else {
        segments[segments.count - 1].append(tokens[index])
      }
      index += 1
    }
    let labels: [String] = segments.filter { !$0.isEmpty }.map { segment in
      if segment.count > 1, segment[0].kind == .word, segment[1].text == ":" {
        return segment[0].text
      }
      if !isCase, segment.count > 2, segment[0].kind == .word, segment[2].text == ":" {
        return segment[0].text
      }
      return "_"
    }
    return labels.filter { $0 != "fileID" && $0 != "line" }
  }

  func declares(_ path: String, labels: [String]) -> Bool {
    let declared = signatures.filter { $0.key == path || $0.key.hasSuffix(".\(path)") }
      .flatMap(\.value)
    return declared.contains { declaration in
      var rest = declaration[...]
      for label in labels {
        guard let at = rest.firstIndex(of: label) else { return false }
        rest = rest[(at + 1)...]
      }
      return true
    }
  }
}

/// A decision marked withdrawn is history kept whole, and its spans are not read.
enum Citing: Equatable {
  case swift
  case go
  case live
  case history
}

struct StaleName: Equatable, CustomStringConvertible {
  let line: Int
  let span: String

  var description: String {
    "\(line): `\(span)`"
  }
}

func codeSpans(in markdown: String) -> [(line: Int, span: String, citing: Citing)] {
  var spans: [(Int, String, Citing)] = []
  var columns: [String] = []
  var paragraph: [(line: Int, text: String, withdrawn: Bool)] = []
  var withdrawn = false
  var fenced = false
  func endParagraph() {
    let text = Array(paragraph.map(\.text).joined(separator: "\n"))
    for (offset, span, citing) in clauseSpans(in: text) {
      let line = paragraph[text[..<offset].filter { $0 == "\n" }.count]
      if !line.withdrawn { spans.append((line.line, span, citing)) }
    }
    paragraph = []
  }
  for (offset, line) in markdown.split(separator: "\n", omittingEmptySubsequences: false)
    .enumerated()
  {
    let text = String(line)
    // a fenced block is code or a drawing, not a citing sentence
    if text.trimmingCharacters(in: .whitespaces).hasPrefix("```") {
      endParagraph()
      fenced.toggle()
      continue
    }
    if fenced { continue }
    if text.trimmingCharacters(in: .whitespaces).isEmpty || text.hasPrefix("#") {
      withdrawn = false
    } else if text.prefixMatch(of: #/\d+\. /#) != nil {
      withdrawn = text.prefixMatch(of: #/\d+\. \*\*Withdrawn/#) != nil
    }
    guard text.hasPrefix("|") else {
      columns = []
      if text.trimmingCharacters(in: .whitespaces).isEmpty {
        endParagraph()
      } else {
        paragraph.append((offset + 1, text, withdrawn))
      }
      continue
    }
    endParagraph()
    let cells = tableCells(of: text)
    if columns.isEmpty {
      columns = cells
      continue
    }
    for (place, cell) in cells.enumerated() {
      let citing: Citing = place < columns.count && columns[place] == "Go" ? .go : .swift
      spans += codeSpansOf(Array(cell)).map { (offset + 1, $0.span, citing) }
    }
  }
  endParagraph()
  return spans
}

/// A word that marks history marks its clause's names, not every name of a decision's long sentence.
private func clauseSpans(in text: [Character]) -> [(offset: Int, span: String, citing: Citing)] {
  struct Clause {
    var words = ""
    var spans: [Int] = []
    var inner: [(span: Int, marked: Bool)] = []
    var listed = false
    var marked: Bool {
      listed
        || words.contains(
          #/\bGo\b|\bgo-last\b|[Ww]ithdrawn|\b[Gg]one\b|\bunavailable\b/#.wordBoundaryKind(.simple))
    }
  }
  let spans = codeSpansOf(text)
  var found: [(span: Int, marked: Bool)] = []
  var clauses = [Clause()]
  func close() {
    let clause = clauses.removeLast()
    let resolved =
      clause.spans.map { ($0, clause.marked) }
      + clause.inner.map { ($0.span, $0.marked || clause.marked) }
    if clauses.isEmpty {
      found += resolved
    } else {
      clauses[clauses.count - 1].inner += resolved
    }
  }
  func restart(keepingList: Bool) {
    let listed = keepingList && clauses[clauses.count - 1].listed
    close()
    clauses.append(Clause(listed: listed))
  }
  var next = 0
  var index = 0
  while index < text.count {
    if next < spans.count, index == spans[next].offset {
      clauses[clauses.count - 1].spans.append(next)
      index = spans[next].end
      next += 1
      continue
    }
    let character = text[index]
    let followedBySpace = index + 1 == text.count || text[index + 1].isWhitespace
    switch character {
    case "(":
      clauses.append(Clause())
    case ")" where clauses.count > 1:
      close()
      if followedBySpace, index > 0, ".?!".contains(text[index - 1]) {
        restart(keepingList: false)
      }
    case _ where ".?!".contains(character) && followedBySpace:
      restart(keepingList: false)
    case ";":
      restart(keepingList: true)
    case ":":
      if clauses[clauses.count - 1].marked { clauses[clauses.count - 1].listed = true }
      clauses[clauses.count - 1].words.append(character)
    case "\n" where String(text[(index + 1)...]).prefixMatch(of: #/\s*(?:\d+\.|[-*]|#+) /#) != nil:
      while clauses.count > 1 { close() }
      restart(keepingList: false)
    default:
      clauses[clauses.count - 1].words.append(character)
    }
    index += 1
  }
  while !clauses.isEmpty { close() }
  return found.sorted { $0.span < $1.span }.map {
    (spans[$0.span].offset, spans[$0.span].span, $0.marked ? .history : .live)
  }
}

private func tableCells(of row: String) -> [String] {
  var cells: [String] = []
  var cell = ""
  var inCode = false
  for character in row.dropFirst() {
    if character == "`" { inCode.toggle() }
    if character == "|" && !inCode {
      cells.append(cell.trimmingCharacters(in: .whitespaces))
      cell = ""
    } else {
      cell.append(character)
    }
  }
  return cells
}

private func codeSpansOf(_ text: [Character]) -> [(offset: Int, end: Int, span: String)] {
  var spans: [(Int, Int, String)] = []
  var index = 0
  while let open = text[index...].firstIndex(of: "`") {
    let fence = open + 1 < text.count && text[open + 1] == "`" ? 2 : 1
    let start = open + fence
    var close = start
    while close + fence <= text.count, text[close..<(close + fence)].contains(where: { $0 != "`" })
    {
      close += 1
    }
    guard close + fence <= text.count else { break }
    spans.append((open, close + fence, String(text[start..<close])))
    index = close + fence
  }
  return spans
}

let standardLibrary: Set<String> = ["fatalError"]

/// A span ending in one of these is a path, which browser/docs/pointers.test.ts holds.
private let pathExtensions: Set<String> = [
  "css", "go", "html", "js", "json", "md", "mjs", "sh", "swift", "toml", "ts", "txt", "yml",
]

struct OtherNames {
  var typeScriptWords: Set<String>
  var typeScriptDeclared: Set<String>
  var stylesheets: Set<String>
  var rootFiles: Set<String>
  var go: Set<String>
  /// What each set declares to refuse, cited in a clause that says it is gone or unavailable.
  var refused: SwiftNames
}

func staleNames(in markdown: String, swift: SwiftNames, other: OtherNames) -> [StaleName] {
  var stale: [StaleName] = []
  let namePattern =
    #/^(\.?)([A-Za-z_][A-Za-z0-9_]*)(?:<[A-Za-z, ]*>)?((?:\.[A-Za-z_][A-Za-z0-9_]*)*)(?:\(([^()]*)\))?\??$/#
  for (line, span, citing) in codeSpans(in: markdown) {
    if span.contains("\n") {
      stale.append(StaleName(line: line, span: span))
      continue
    }
    guard let match = span.wholeMatch(of: namePattern) else { continue }
    let leadingDot = match.1 == "."
    let head = String(match.2)
    let members = match.3.split(separator: ".").map(String.init)
    let arguments = match.4.map(String.init)
    let isLabels = arguments.map { $0.isEmpty || $0.hasSuffix(":") } ?? false
    // a lowercase word alone is an attribute, a parameter or a keyword (`hidden`, `href`, `nonisolated(unsafe)`), not
    // a name the code declares, unless it is camel case (a function, a test) or a call's labels follow it
    if !leadingDot, members.isEmpty, head.first?.isLowercase == true,
      !head.contains(where: \.isUppercase) && !isLabels
    {
      continue
    }
    // an environment variable (`CIDERUI_FIREFOX`) is no Swift name
    if head.contains("_"), head.allSatisfy({ $0.isUppercase || $0.isNumber || $0 == "_" }) {
      continue
    }
    if let last = members.last, pathExtensions.contains(last), arguments == nil { continue }
    if other.rootFiles.contains(span) || (!leadingDot && other.stylesheets.contains(span)) {
      continue
    }
    let names = [head] + members
    // a Go package's name (`need`, `site`) is no identifier of the code it qualifies
    let checked =
      !leadingDot && head.first?.isLowercase == true && !members.isEmpty ? members : names
    if !leadingDot, members.isEmpty, (arguments ?? "").isEmpty,
      head.first?.isLowercase == true
        ? other.typeScriptWords.contains(head) : other.typeScriptDeclared.contains(head)
    {
      continue
    }
    let found: (String) -> Bool =
      switch citing {
      case .swift, .live: { swift.words.contains($0) }
      case .go: { other.go.contains($0) }
      case .history:
        {
          swift.words.contains($0) || other.go.contains($0) || other.refused.words.contains($0)
        }
      }
    if !checked.allSatisfy(found) {
      stale.append(StaleName(line: line, span: span))
      continue
    }
    guard citing != .go, let arguments, isLabels,
      arguments.allSatisfy({ $0.isLetter || $0 == "_" || $0 == ":" })
    else { continue }
    // a Go call is not Swift's to declare
    if !checked.allSatisfy(swift.words.contains) { continue }
    let labels = arguments.split(separator: ":").map(String.init)
    let callee = names[names.count - 1]
    let path = (names + (callee.first?.isUppercase == true ? ["init"] : [])).joined(separator: ".")
    // a member of a type this code does not declare is the standard library's
    let owner = callee.first?.isUppercase == true ? callee : names.dropLast().last
    if let owner, !swift.types.contains(owner) { continue }
    if owner == nil, standardLibrary.contains(callee) { continue }
    if swift.declares(path, labels: labels) { continue }
    if citing == .history, other.refused.declares(path, labels: labels) { continue }
    stale.append(StaleName(line: line, span: span))
  }
  return stale
}
