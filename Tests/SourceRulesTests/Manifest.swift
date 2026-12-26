import SourceRules

/// A product or a target as a manifest declares it (`.library(name: "Kit", …)`, `.testTarget(name: "KitTests", …)`),
/// read by its tokens: a comment is none, and a string that is a mark or a label is no mark.
struct ManifestCall {
  /// The word before the parenthesis: `library`, `target`, `testTarget`.
  let kind: String
  let name: String
  /// The line its name stands on.
  let line: Int
  /// By its label, each argument's tokens.
  let arguments: [String: ArraySlice<Token>]

  var isProduct: Bool { arguments["targets"] != nil }

  /// The tokens of each item of the argument's list; nil where it has no such argument or gives more than one list.
  func items(of label: String) -> [ArraySlice<Token>]? {
    guard let value = arguments[label], value.first?.code == "[",
      let end = closing(of: value.startIndex, in: value), end == value.endIndex - 1
    else { return nil }
    return split(value[(value.startIndex + 1)..<end])
  }

  /// The names of the manifest's own targets that the argument's list may give: a string by itself, or the name in
  /// `.target(name: "Kit")`. A name of another package's is left out.
  func targetNames(in label: String) -> [String] {
    (items(of: label) ?? []).filter { !$0.contains { $0.code == "package" } }
      .compactMap { $0.first { $0.kind == .string }?.literal }
  }
}

/// The products and the targets, in the manifest's order. One named inside another is a dependency, one with a `package:`
/// is another package's, and a `.package(name:path:)` is a package: none of them is among these.
func manifestCalls(in manifest: String) -> [ManifestCall] {
  let tokens = lex(manifest)[...]
  var calls: [ManifestCall] = []
  var place = tokens.startIndex
  while place + 5 < tokens.endIndex {
    guard tokens[place].code == ".", tokens[place + 1].kind == .word,
      let kind = tokens[place + 1].code,
      tokens[place + 2].code == "(", tokens[place + 3].code == "name",
      tokens[place + 4].code == ":", tokens[place + 5].kind == .string,
      let name = tokens[place + 5].literal,
      let end = closing(of: place + 2, in: tokens)
    else {
      place += 1
      continue
    }
    var arguments: [String: ArraySlice<Token>] = [:]
    for argument in split(tokens[(place + 3)..<end])
    where argument.count > 2 && argument[argument.startIndex + 1].code == ":" {
      if let label = argument[argument.startIndex].code {
        arguments[label] = argument.dropFirst(2)
      }
    }
    if kind != "package", arguments["package"] == nil {
      calls.append(
        ManifestCall(
          kind: kind, name: name, line: tokens[place + 5].line, arguments: arguments))
    }
    place = end + 1
  }
  return calls
}

/// The names of the manifest's own targets that the products hold: those a product lists, and each that one of them is
/// given by its `dependencies:` or its `plugins:`.
func targetsHeld(by products: [ManifestCall], among targets: [ManifestCall]) -> [String] {
  var held: [String] = []
  func hold(_ names: [String]) {
    for name in names where !held.contains(name) { held.append(name) }
  }
  hold(products.flatMap { $0.targetNames(in: "targets") })
  var read = 0
  while read < held.count {
    for target in targets where target.name == held[read] {
      hold(target.targetNames(in: "dependencies") + target.targetNames(in: "plugins"))
    }
    read += 1
  }
  return held
}

/// The tokens of the value that the manifest gives a constant (`let gated = …`), up to the comma before the next one of the
/// same `let`, or to the next declaration; nil where it declares none of the name right after a `let`.
func value(ofConstant name: String, in manifest: String) -> ArraySlice<Token>? {
  let tokens = lex(manifest)[...]
  guard
    let start = tokens.indices.first(where: {
      tokens[$0...].prefix(2).map(\.code) == ["let", name]
    })
  else { return nil }
  let rest = tokens[(start + 2)...]
  let end = rest.firstIndex { ["let", "var", "func"].contains($0.code) } ?? rest.endIndex
  return split(rest[..<end]).first
}

/// What the manifest asks of each package it takes from a URL of that ending (`.package(url: "…", from: "1.0.0")`): the
/// tokens after the URL's comma.
func requirements(ofPackageAt ending: String, in manifest: String) -> [ArraySlice<Token>] {
  let tokens = lex(manifest)[...]
  return tokens.indices.compactMap { place in
    guard tokens[place...].prefix(5).map(\.code) == [".", "package", "(", "url", ":"],
      place + 6 < tokens.endIndex, tokens[place + 5].kind == .string,
      tokens[place + 5].literal?.hasSuffix(ending) == true, tokens[place + 6].code == ",",
      let end = closing(of: place + 2, in: tokens)
    else { return nil }
    return tokens[(place + 7)..<end]
  }
}

private let openings: Set<String?> = ["(", "[", "{"]
private let closings: Set<String?> = [")", "]", "}"]

/// The place of the mark that closes the one at `open`.
private func closing(of open: Int, in tokens: ArraySlice<Token>) -> Int? {
  var depth = 0
  for place in open..<tokens.endIndex {
    if openings.contains(tokens[place].code) { depth += 1 }
    if closings.contains(tokens[place].code) { depth -= 1 }
    if depth == 0 { return place }
  }
  return nil
}

/// What stands between the commas at the tokens' own level.
private func split(_ tokens: ArraySlice<Token>) -> [ArraySlice<Token>] {
  var items: [ArraySlice<Token>] = []
  var start = tokens.startIndex
  var depth = 0
  for place in tokens.indices {
    if openings.contains(tokens[place].code) { depth += 1 }
    if closings.contains(tokens[place].code) { depth -= 1 }
    if depth == 0, tokens[place].code == "," {
      items.append(tokens[start..<place])
      start = place + 1
    }
  }
  items.append(tokens[start...])
  return items.filter { !$0.isEmpty }
}
