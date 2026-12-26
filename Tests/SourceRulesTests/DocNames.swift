import Foundation
import Repository
import SourceRules

/// The names some Swift declares. `fileID` and `line` are left out of the labels, as the documents leave them out.
struct SwiftNames {
  var words: Set<String> = []
  var types: Set<String> = []
  var signatures: [String: [[String]]] = [:]
  /// By a type's path: what its body, and each extension of it, declares by a name. A type of another's sources that is
  /// extended here is among them, and is not in `declared`.
  private var members: [String: Set<String>] = [:]
  /// By a type's path: what it, and each extension of it, is declared to be (its protocols, a class, a raw type).
  private var inherited: [String: Set<String>] = [:]
  private var declared: Set<String> = []

  /// The names the sources declare for use: those they declare only to refuse are `init(refusedIn:)`'s.
  init(sources: [String]) {
    self.init(sources, refused: false)
  }

  /// The names the sources declare to refuse them, `@available(*, unavailable, …)` on the declaration or on one it
  /// stands in.
  init(refusedIn sources: [String]) {
    self.init(sources, refused: true)
  }

  private init(_ sources: [String], refused: Bool) {
    for source in sources {
      let tokens = lex(source)
      let isRefused = refusedPlaces(in: tokens)
      var scopes: [String] = []
      var pendingType: String?
      // whether each open brace is a type's own, whose declarations are its members, and not a function's
      var typeBodies: [Bool] = []
      for (index, token) in tokens.enumerated() {
        // a declaration that is not asked for still says whose the names inside it are
        let isAsked = isRefused[index] == refused
        if isAsked, token.kind == .word, let word = token.code { words.insert(word) }
        let owner = scopes.last ?? ""
        if isAsked, typeBodies.last == true {
          members[owner, default: []].formUnion(
            memberPlaces(at: index, in: tokens).compactMap { bareName(tokens[$0]) })
        }
        switch token.code {
        case "struct", "enum", "class", "protocol", "actor", "extension":
          // `.class` is a member, and `class func` a method of the type
          guard index == 0 || ![".", "?."].contains(tokens[index - 1].code),
            index + 1 < tokens.count,
            !["func", "var", "let", "subscript"].contains(tokens[index + 1].code)
          else { continue }
          var next = index + 1
          var path: [String] = []
          while next < tokens.count, tokens[next].kind == .word, let name = tokens[next].code {
            path.append(name)
            guard next + 2 < tokens.count, tokens[next + 1].code == "." else { break }
            next += 2
          }
          if token.kind == .word, let name = path.last {
            let isExtension = token.code == "extension"
            pendingType = ((isExtension || owner.isEmpty ? [] : [owner]) + path).joined(
              separator: ".")
            if isAsked { types.insert(name) }
            if isAsked, let type = pendingType {
              if !isExtension { declared.insert(type) }
              inherited[type, default: []].formUnion(inheritedNames(after: next, in: tokens))
            }
          }
        case "{":
          scopes.append(pendingType ?? owner)
          typeBodies.append(pendingType != nil)
          pendingType = nil
        case "}":
          _ = scopes.popLast()
          _ = typeBodies.popLast()
        case "func" where isAsked:
          guard index + 2 < tokens.count, tokens[index + 1].kind == .word,
            let name = tokens[index + 1].code
          else { continue }
          let labels = parameterLabels(in: tokens, from: index + 2, isCase: false)
          signatures[path(of: name, in: owner), default: []].append(labels ?? [])
        // a function's `case` is a pattern, which declares none
        case "case" where isAsked && typeBodies.last == true:
          for place in memberPlaces(at: index, in: tokens) {
            guard let name = bareName(tokens[place]) else { continue }
            let labels = parameterLabels(in: tokens, from: place + 1, isCase: true)
            signatures[path(of: name, in: owner), default: []].append(
              labels ?? [])
          }
        case "init" where isAsked:
          // `self.init(…)` and `.init(…)` call an init; they declare none
          guard index == 0 || tokens[index - 1].code != "." else { continue }
          if let labels = parameterLabels(in: tokens, from: index + 1, isCase: false) {
            signatures[path(of: "init", in: owner), default: []].append(labels)
          }
        default:
          break
        }
      }
    }
  }

  /// These names and the others, a type of both having the members of both.
  func merged(with other: SwiftNames) -> SwiftNames {
    var merged = self
    merged.words.formUnion(other.words)
    merged.types.formUnion(other.types)
    merged.signatures.merge(other.signatures) { $0 + $1 }
    merged.declared.formUnion(other.declared)
    merged.members.merge(other.members) { $0.union($1) }
    merged.inherited.merge(other.inherited) { $0.union($1) }
    return merged
  }

  /// The first name of a dotted path that the type before it is known not to have, with that type; nil where each is a
  /// member, or where that is not known: the path begins at a value or at a type these sources do not declare, goes on
  /// from a value, or the type is one of a protocol or a class that neither they nor `standardMembers` hold.
  func absentMember(of path: [String]) -> (type: String, member: String)? {
    guard let head = path.first else { return nil }
    var types = declaredPaths(of: head)
    guard !types.isEmpty else { return nil }
    for (place, member) in path.enumerated().dropFirst() {
      let lineages = types.map(lineage)
      let nested = lineages.flatMap(\.types).map { "\($0).\(member)" }.filter(declared.contains)
      if nested.isEmpty {
        let isKnown = lineages.allSatisfy(\.isKnown)
        let isMember = lineages.contains { $0.members.contains(member) }
        return isKnown && !isMember ? (path[..<place].joined(separator: "."), member) : nil
      }
      types = nested
    }
    return nil
  }

  /// Whether some type has a member of the name, which is all that a name cited with a leading dot says.
  func isMemberOfSomeType(_ name: String) -> Bool {
    members.values.contains { $0.contains(name) }
      || standardMembers.values.contains { $0.contains(name) }
  }

  private func declaredPaths(of name: String) -> [String] {
    declared.filter { $0 == name || $0.hasSuffix(".\(name)") }
  }

  /// The type with each it inherits from, the members of all of them, and whether they are all known.
  private func lineage(of type: String) -> (types: [String], members: Set<String>, isKnown: Bool) {
    var types = [type]
    var members: Set<String> = ["init", "self", "Type"]
    var isKnown = true
    var read = 0
    while read < types.count {
      members.formUnion(self.members[types[read]] ?? [])
      for name in inherited[types[read]] ?? [] {
        let paths = declaredPaths(of: name)
        if paths.isEmpty {
          // an extension of it here, and what the standard library gives
          members.formUnion(self.members[name] ?? [])
          if let given = standardMembers[name] { members.formUnion(given) } else { isKnown = false }
        }
        types += paths.filter { !types.contains($0) }
      }
      read += 1
    }
    return (types, members, isKnown)
  }

  /// Where the names stand that the declaration whose keyword is at `index` gives: `let a = 1, b = 2` and
  /// `case a(Int), b` two.
  private func memberPlaces(at index: Int, in tokens: [Token]) -> [Int] {
    guard index + 1 < tokens.count, index == 0 || ![".", "?."].contains(tokens[index - 1].code)
    else { return [] }
    guard let keyword = tokens[index].code else { return [] }
    let plain: Set<String> = [
      "func", "struct", "enum", "class", "protocol", "actor", "typealias", "associatedtype",
    ]
    if plain.contains(keyword) { return [index + 1] }
    guard ["let", "var", "case"].contains(keyword) else { return [] }
    var places = [index + 1]
    var depth = 0
    for next in (index + 2)..<max(index + 2, tokens.count) {
      let code = tokens[next].code
      if depth == 0, tokens[next].line > tokens[next - 1].line, tokens[next - 1].code != "," {
        break
      }
      if ["(", "[", "{"].contains(code) { depth += 1 }
      if [")", "]", "}"].contains(code) { depth -= 1 }
      if depth < 0 { break }
      if depth == 0, code == ",", next + 1 < tokens.count, tokens[next + 1].kind == .word {
        places.append(next + 1)
      }
    }
    return places
  }

  /// Nil for a literal, which is no name. By scalars, as the lexer reads a raw identifier: a backtick with a combining
  /// mark after it is another `Character`.
  private func bareName(_ token: Token) -> String? {
    token.code.map { String($0.unicodeScalars.filter { $0 != "`" }) }
  }

  /// The last name of each type between the colon after a type's name (`name` its place) and its brace or its `where`.
  /// A generic argument's name is among them, which can only leave more unknown.
  private func inheritedNames(after name: Int, in tokens: [Token]) -> Set<String> {
    var index = name + 1
    if index < tokens.count, tokens[index].code?.hasPrefix("<") == true {
      var depth = 0
      while index < tokens.count {
        let code = tokens[index].code
        if let code, code != "->" { depth += code.count { $0 == "<" } - code.count { $0 == ">" } }
        index += 1
        if depth <= 0 { break }
      }
    }
    guard index < tokens.count, tokens[index].code == ":" else { return [] }
    let clause = tokens[(index + 1)...].prefix { !["{", "where"].contains($0.code) }
    return Set(
      clause.indices.filter { place in
        tokens[place].kind == .word && tokens[place].code?.hasPrefix("@") == false
          && tokens[place - 1].code != "~" && tokens[place + 1].code != "."
      }.compactMap { tokens[$0].code })
  }

  private func path(of name: String, in owner: String) -> String {
    owner.isEmpty ? name : "\(owner).\(name)"
  }

  /// A case's unlabeled value is `_`, as a document writes it (`.link(_:)`).
  private func parameterLabels(in tokens: [Token], from start: Int, isCase: Bool) -> [String]? {
    var index = start
    if index < tokens.count, tokens[index].code == "?" || tokens[index].code == "<" {
      while index < tokens.count, tokens[index].code != "(", tokens[index].code != "{" {
        index += 1
      }
    }
    guard index < tokens.count, tokens[index].code == "(" else { return nil }
    var segments: [[Token]] = [[]]
    var depth = 0
    index += 1
    while index < tokens.count {
      let code = tokens[index].code
      if code == ")" && depth == 0 { break }
      if code == "(" || code == "[" { depth += 1 }
      if code == ")" || code == "]" { depth -= 1 }
      if code == "," && depth == 0 {
        segments.append([])
      } else {
        segments[segments.count - 1].append(tokens[index])
      }
      index += 1
    }
    let labels: [String] = segments.filter { !$0.isEmpty }.compactMap { segment in
      if segment.count > 1, segment[0].kind == .word, segment[1].code == ":" {
        return segment[0].code
      }
      if !isCase, segment.count > 2, segment[0].kind == .word, segment[2].code == ":" {
        return segment[0].code
      }
      return "_"
    }
    return labels.filter { $0 != "fileID" && $0 != "line" }
  }

  /// Whether a protocol or a class of the type that the path names the member of declares it with the labels.
  func inherits(_ path: [String], labels: [String]) -> Bool {
    guard let member = path.last else { return false }
    return declaredPaths(of: path.dropLast().joined(separator: ".")).flatMap {
      lineage(of: $0).types
    }
    .contains { declares("\($0).\(member)", labels: labels) }
  }

  func declares(_ path: String, labels: [String]) -> Bool {
    signatures.filter { $0.key == path || $0.key.hasSuffix(".\(path)") }.flatMap(\.value)
      .contains { holds(labels, inOrderIn: $0) }
  }

  /// Whether some function, init or case takes the labels, which is all that labels cited alone say.
  func isTakenBySomething(labels: [String]) -> Bool {
    signatures.values.joined().contains { holds(labels, inOrderIn: $0) }
  }

  private func holds(_ labels: [String], inOrderIn declaration: [String]) -> Bool {
    var rest = declaration[...]
    for label in labels {
      guard let at = rest.firstIndex(of: label) else { return false }
      rest = rest[(at + 1)...]
    }
    return true
  }
}

/// By each token's place, whether it stands in a declaration marked `@available(*, unavailable, …)`: from the attribute to
/// the end of the declaration's body, or of its line where it has none.
private func refusedPlaces(in tokens: [Token]) -> [Bool] {
  var refused = Array(repeating: false, count: tokens.count)
  for start in tokens.indices
  where tokens[start...].prefix(5).map(\.code) == ["@available", "(", "*", ",", "unavailable"] {
    for place in start..<declarationEnd(from: start, in: tokens) { refused[place] = true }
  }
  return refused
}

/// The place after the declaration whose first attribute stands at `start`.
private func declarationEnd(from start: Int, in tokens: [Token]) -> Int {
  // a literal's code is nil, which is in none of these
  let bodied: Set<String?> = [
    "func", "init", "subscript", "struct", "enum", "class", "protocol", "actor", "extension",
  ]
  let bodiless: Set<String?> = ["var", "let", "case", "typealias", "associatedtype"]
  // what a line that goes on ends with, and what the line after it begins with
  let goesOn: Set<String?> = [",", "=", ":", "->", "."]
  let continues: Set<String?> = ["{", "=", ":", "->", ".", "where"]
  var depth = 0
  var isDeclared = false
  var awaitsBody = false
  for place in start..<tokens.endIndex {
    let code = tokens[place].code
    if ["(", "[", "{"].contains(code) { depth += 1 }
    if [")", "]", "}"].contains(code) {
      depth -= 1
      // the end of what the declaration stands in
      if depth < 0 { return place }
      if depth == 0, code == "}" { awaitsBody = false }
    }
    guard depth == 0, place + 1 < tokens.endIndex else { continue }
    let next = tokens[place + 1]
    if !isDeclared {
      // `class func` and `class var`: the word is a modifier
      let isModifier = code == "class" && ["func", "var", "subscript"].contains(next.code)
      isDeclared = bodiless.contains(code) || bodied.contains(code) && !isModifier
      awaitsBody = bodied.contains(code) && !isModifier
    } else if !awaitsBody, next.line > tokens[place].line, !goesOn.contains(code),
      !continues.contains(next.code)
    {
      return place + 1
    }
  }
  return tokens.endIndex
}

/// `history` where the span's clause says that its names are gone, so one the kit refuses may stand there. A decision
/// marked withdrawn is kept whole, and its spans are not read, a table's row's neither, up to the first blank line, which
/// ends the decision: a table is read where a blank line stands before it.
enum Citing: Equatable {
  case live
  case history
}

struct StaleName: Equatable, CustomStringConvertible {
  let line: Int
  let span: String
  /// Where each word of the span is one the code has, and one is not a member of the type before it.
  var absent = ""

  var description: String {
    "\(line): `\(span)`\(absent)"
  }
}

/// What the backquotes of a document hold, and the line of each form that would leave names unread: a backquote that no
/// other closes in its paragraph or its table's row, from which on every span is what stands between two names; a block of
/// code that no fence closes; and a backslash before a backquote, which Markdown reads as an escape and no document needs.
struct CodeSpans {
  var spans: [(line: Int, span: String, citing: Citing)] = []
  var refused: [(line: Int, problem: String)] = []
}

func codeSpans(in markdown: String) -> CodeSpans {
  var read = CodeSpans()
  var paragraph: [(line: Int, text: String, withdrawn: Bool)] = []
  var withdrawn = false
  var block: (line: Int, marks: Int)?
  func endParagraph() {
    let text = Array(paragraph.map(\.text).joined(separator: "\n"))
    let (spans, refused) = codeSpansOf(text)
    func line(at offset: Int) -> (line: Int, text: String, withdrawn: Bool) {
      paragraph[text[..<offset].count { $0 == "\n" }]
    }
    for (offset, span, citing) in clauseSpans(spans, in: text) {
      let line = line(at: offset)
      if !line.withdrawn { read.spans.append((line.line, span, citing)) }
    }
    if let refused { read.refused.append((line(at: refused.offset).line, refused.problem)) }
    paragraph = []
  }
  for (offset, line) in markdown.split(separator: "\n", omittingEmptySubsequences: false)
    .enumerated()
  {
    let text = String(line)
    // a fenced block is code or a drawing, not a citing sentence; a line with a backtick after its first ones is a span's
    if let fence = text.trimmingCharacters(in: .whitespaces).wholeMatch(of: #/(`{3,})([^`]*)/#) {
      let marks = fence.output.1.count
      if let open = block {
        if marks >= open.marks, fence.output.2.isEmpty {
          block = nil
        } else if marks >= open.marks {
          read.refused.append(
            (
              offset + 1,
              "a fence with a language in the block of code that began at line \(open.line): the names between them are not read; close that block with \(String(repeating: "`", count: open.marks)) on a line of its own, or, where this line is its text, open and close it with one backtick more"
            ))
        }
      } else {
        endParagraph()
        block = (offset + 1, marks)
      }
      continue
    }
    if block != nil { continue }
    if text.trimmingCharacters(in: .whitespaces).isEmpty || text.hasPrefix("#") {
      withdrawn = false
    } else if text.prefixMatch(of: #/\d+\. /#) != nil {
      withdrawn = text.prefixMatch(of: #/\d+\. \*\*Withdrawn/#) != nil
    }
    guard text.hasPrefix("|") else {
      if text.trimmingCharacters(in: .whitespaces).isEmpty {
        endParagraph()
      } else {
        paragraph.append((offset + 1, text, withdrawn))
      }
      continue
    }
    endParagraph()
    // a table's row is no sentence: no word of it says that a name is gone
    let row = codeSpansOf(Array(text))
    if !withdrawn { read.spans += row.spans.map { (offset + 1, $0.span, .live) } }
    if let refused = row.refused { read.refused.append((offset + 1, refused.problem)) }
  }
  endParagraph()
  if let block {
    read.refused.append(
      (
        block.line,
        "a block of code that no fence closes: the lines after it are not read; write \(String(repeating: "`", count: block.marks)) on a line of its own after its last line, or, where this line was to close a block, give an earlier one the end it lacks"
      ))
  }
  return read
}

/// A word that marks history marks its clause's names, not every name of a decision's long sentence.
private func clauseSpans(
  _ spans: [(offset: Int, end: Int, span: String)], in text: [Character]
) -> [(offset: Int, span: String, citing: Citing)] {
  struct Clause {
    var words = ""
    var spans: [Int] = []
    var inner: [(span: Int, marked: Bool)] = []
    var listed = false
    var marked: Bool {
      listed
        || words.contains(#/[Ww]ithdrawn|\b[Gg]one\b|\bunavailable\b/#)
    }
  }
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

/// A span ends at as many backticks as it began with.
private func codeSpansOf(
  _ text: [Character]
) -> (spans: [(offset: Int, end: Int, span: String)], refused: (offset: Int, problem: String)?) {
  var spans: [(Int, Int, String)] = []
  var index = 0
  while let open = text[index...].firstIndex(of: "`") {
    if open > 0, text[open - 1] == "\\" {
      let problem =
        "a backtick after a backslash, which is not read as an escape: the names after it are not read; write the backtick as `` ` ``"
      return (spans, (open, problem))
    }
    let marks = text[open...].prefix { $0 == "`" }.count
    let start = open + marks
    var close = start
    while close < text.count {
      let run = text[close...].prefix { $0 == "`" }.count
      if run == marks { break }
      close += max(run, 1)
    }
    guard close < text.count else {
      let problem =
        "a backtick with no other: the names after it are not read; close the span, which may begin before it in its paragraph"
      return (spans, (open, problem))
    }
    spans.append((open, close + marks, String(text[start..<close])))
    index = close + marks
  }
  return (spans, nil)
}

let standardLibrary: Set<String> = ["fatalError"]

/// The members of SwiftPM's types that the documents cite with a leading dot, whose sources nothing here reads.
private let packageManagerMembers: Set<String> = ["plugin", "product", "test", "upToNextMinor"]

/// What the documents cite in a label's form and is none: the scheme of a `data:` URL, and Tailwind's variant `md:`.
private let prefixesThatAreNoLabel: Set<String> = ["data:", "md:"]

/// The members a type has by a protocol or a raw type of the standard library's, for those the kit's and TypedHTML's
/// types are declared to be. A type of one that is not here is not known whole, so no member of it is refused.
private let standardMembers: [String: Set<String>] = [
  "Sendable": [], "Equatable": [], "Comparable": [], "Error": ["localizedDescription"],
  "Hashable": ["hash", "hashValue"], "CaseIterable": ["AllCases", "allCases"],
  "CustomStringConvertible": ["description"], "String": ["RawValue", "rawValue"],
  "Decodable": [], "ExpressibleByArrayLiteral": ["ArrayLiteralElement"],
  "ExpressibleByBooleanLiteral": ["BooleanLiteralType"],
  "ExpressibleByFloatLiteral": ["FloatLiteralType"],
  "ExpressibleByIntegerLiteral": ["IntegerLiteralType"],
  "ExpressibleByStringLiteral": ["StringLiteralType"],
  "ExpressibleByStringInterpolation": ["StringInterpolation", "StringLiteralType"],
]

/// A span ending in one of these is a path, which browser/docs/pointers.test.ts holds.
private let pathExtensions: Set<String> = [
  "css", "go", "html", "js", "json", "md", "mjs", "sh", "swift", "toml", "ts", "txt", "yml",
]

struct OtherNames {
  var typeScriptWords: Set<String>
  var typeScriptDeclared: Set<String>
  /// Each dotted name that is the whole of a string: a probe's name for a place on a page (`tab.button`).
  var typeScriptStrings: Set<String>
  var stylesheets: Set<String>
  var rootFiles: Set<String>
  /// What the kit declares to refuse, cited in a clause that says it is gone or unavailable.
  var refused: SwiftNames
}

func staleNames(in markdown: String, swift: SwiftNames, other: OtherNames) -> [StaleName] {
  var stale: [StaleName] = []
  let withRefused = swift.merged(with: other.refused)
  let namePattern =
    #/^(\.?)([A-Za-z_][A-Za-z0-9_]*)(?:<[A-Za-z, ]*>)?((?:\.[A-Za-z_][A-Za-z0-9_]*)*)(?:\(([^()]*)\))?\??$/#
  for (line, span, citing) in codeSpans(in: markdown).spans {
    if span.contains("\n") {
      stale.append(StaleName(line: line, span: span))
      continue
    }
    let cited = citing == .live ? swift : withRefused
    // `title:`, or `link:otherLinks:` of one call
    if span.wholeMatch(of: #/(?:[a-z_][A-Za-z0-9_]*:)+/#) != nil {
      let written: [String] = span.split(separator: ":").map(String.init)
      let labels: [String] = written.filter { (label: String) -> Bool in
        label != "fileID" && label != "line"
      }
      if !prefixesThatAreNoLabel.contains(span), !cited.isTakenBySomething(labels: labels) {
        stale.append(
          StaleName(
            line: line, span: span,
            absent:
              ": no function, init or case takes it: write a label as the code has it; a text that is no label (`mailto:`) is added to prefixesThatAreNoLabel in Tests/SourceRulesTests/DocNames.swift"
          ))
      }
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
    if !leadingDot, members.isEmpty, (arguments ?? "").isEmpty,
      head.first?.isLowercase == true
        ? other.typeScriptWords.contains(head) : other.typeScriptDeclared.contains(head)
    {
      continue
    }
    if other.typeScriptStrings.contains(span) { continue }
    if leadingDot {
      let absent = names.first {
        !cited.isMemberOfSomeType($0) && !packageManagerMembers.contains($0)
      }
      if let absent {
        stale.append(
          StaleName(line: line, span: span, absent: ": no type has a member \(absent) to use"))
        continue
      }
    } else if !names.allSatisfy(cited.words.contains) {
      stale.append(StaleName(line: line, span: span))
      continue
    }
    // a type the TypeScript declares may be the one meant, whose members and their labels nothing here knows
    // (decision 100)
    if !leadingDot, !members.isEmpty, other.typeScriptDeclared.contains(head) { continue }
    if !leadingDot, let (type, member) = cited.absentMember(of: names) {
      stale.append(StaleName(line: line, span: span, absent: ": \(type) has no \(member)"))
      continue
    }
    guard let arguments, isLabels,
      arguments.allSatisfy({ $0.isLetter || $0 == "_" || $0 == ":" })
    else { continue }
    let labels = arguments.split(separator: ":").map(String.init)
    let callee = names[names.count - 1]
    let path = (names + (callee.first?.isUppercase == true ? ["init"] : [])).joined(separator: ".")
    // a member of a type this code does not declare is the standard library's
    let owner = callee.first?.isUppercase == true ? callee : names.dropLast().last
    if let owner, !cited.types.contains(owner) { continue }
    if owner == nil, standardLibrary.contains(callee) { continue }
    if cited.declares(path, labels: labels) || cited.inherits(names, labels: labels) { continue }
    stale.append(StaleName(line: line, span: span))
  }
  return stale
}
