import SourceRules

/// A form of a manifest that its reader does not follow, and that would leave a target out of what is read.
struct UnreadManifest: Error, CustomStringConvertible {
  let line: Int
  let problem: String

  var description: String { "Package.swift:\(line): \(problem)" }
}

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
  /// The whole manifest's, where the constants stand that an argument may name.
  let manifest: ArraySlice<Token>

  var isProduct: Bool { arguments["targets"] != nil }

  /// The tokens of each item of the argument's list; nil where it has no such argument or gives more than one list.
  func items(of label: String) -> [ArraySlice<Token>]? {
    arguments[label].flatMap(listItems)
  }

  /// The names of the manifest's own targets that the argument's list may give: a string by itself, or the name in
  /// `.target(name: "Kit")`, each also by a constant. One of another package's is left out, and any other form refused.
  func targetNames(in label: String) throws -> [String] {
    guard let argument = arguments[label] else { return [] }
    return try followedItems(of: argument, label: label, owner: name, in: manifest).compactMap {
      item in
      let given = value(of: item, in: manifest)
      if let name = onlyString(given) { return name }
      if given.prefix(3).map(\.code).last == "(",
        let end = closing(of: given.startIndex + 2, in: given), end == given.endIndex - 1
      {
        let arguments = labelled(given[(given.startIndex + 3)..<end])
        if arguments["package"] != nil { return nil }
        if let name = arguments["name"].flatMap(onlyString) { return name }
      }
      throw UnreadManifest(
        line: item.first?.line ?? line,
        problem:
          "\(written(item)) in the \(label): of \(name) names no target that is followed: write its name as a string, .target(name: \"…\"), .product(name: \"…\", package: \"…\"), or a constant declared by its own let as one of these"
      )
    }
  }
}

/// The products and the targets that the manifest's `Package(…)` declares in its own `products:` and `targets:`, in that
/// order, each by itself or by a constant. A call that stands anywhere else names one, as a dependency's constant does.
func manifestCalls(in manifest: String) throws -> [ManifestCall] {
  let tokens = lex(manifest)[...]
  guard
    let start = tokens.indices.first(where: {
      tokens[$0...].prefix(2).map(\.code) == ["Package", "("]
    }), let end = closing(of: start + 1, in: tokens)
  else {
    throw UnreadManifest(
      line: 1, problem: "no Package(…) is read: declare the package as let package = Package(…)")
  }
  if let after = tokens[(end + 1)...].first {
    throw UnreadManifest(
      line: after.line,
      problem:
        "\(after.written) begins what stands after Package(…), which is not read: write each product and target in Package's own products: and targets:"
    )
  }
  let arguments = labelled(tokens[(start + 2)..<end])
  return try ["products", "targets"].flatMap { label in
    guard let argument = arguments[label] else { return [ManifestCall]() }
    return try followedItems(of: argument, label: label, owner: "Package", in: tokens).map {
      try declaration($0, label: label, in: tokens)
    }
  }
}

/// The product or the target that an item of Package's list declares.
private func declaration(
  _ item: ArraySlice<Token>, label: String, in manifest: ArraySlice<Token>
) throws -> ManifestCall {
  let given = value(of: item, in: manifest)
  let open = given.startIndex + 2
  guard given.count > 3, given.first?.code == ".", let kind = given[open - 1].code,
    given[open].code == "(", closing(of: open, in: given) == given.endIndex - 1
  else {
    throw UnreadManifest(
      line: item.first?.line ?? 1,
      problem:
        "\(written(item)) in the \(label): of Package is no declaration that is followed: write .<kind>(name: \"…\", …), or a constant declared by its own let as one"
    )
  }
  let arguments = labelled(given[(open + 1)..<(given.endIndex - 1)])
  let nameGiven = arguments["name"] ?? []
  let line = nameGiven.first?.line ?? given[open].line
  guard let name = onlyString(nameGiven) else {
    throw UnreadManifest(
      line: line,
      problem:
        "\(written(nameGiven)), the name: of a .\(kind), is not read: write the name itself as a string"
    )
  }
  return ManifestCall(kind: kind, name: name, line: line, arguments: arguments, manifest: manifest)
}

/// The items of the list that an argument is, by itself or by a constant; any other form is refused.
private func followedItems(
  of argument: ArraySlice<Token>, label: String, owner: String, in manifest: ArraySlice<Token>
) throws -> [ArraySlice<Token>] {
  guard let items = listItems(value(of: argument, in: manifest)) else {
    throw UnreadManifest(
      line: argument.first?.line ?? 1,
      problem:
        "\(written(argument)), the \(label): of \(owner), is no list that is followed: write one list […], or a constant declared by its own let as one"
    )
  }
  return items
}

/// What the manifest gives the constant that the tokens are, or the tokens themselves.
private func value(of tokens: ArraySlice<Token>, in manifest: ArraySlice<Token>) -> ArraySlice<
  Token
> {
  guard tokens.count == 1, let name = tokens.first?.code else { return tokens }
  return value(ofConstant: name, in: manifest) ?? tokens
}

/// The names of the manifest's own targets that the products hold: those a product lists, and each that one of them is
/// given by an argument of these labels.
func targetsHeld(
  by products: [ManifestCall], among targets: [ManifestCall], through labels: [String]
) throws -> [String] {
  var held: [String] = []
  func hold(_ names: [String]) {
    for name in names where !held.contains(name) { held.append(name) }
  }
  hold(try products.flatMap { try $0.targetNames(in: "targets") })
  var read = 0
  while read < held.count {
    for target in targets where target.name == held[read] {
      hold(try labels.flatMap { try target.targetNames(in: $0) })
    }
    read += 1
  }
  return held
}

/// The tokens that the manifest gives a constant, after the `=` of `let gated = …`, up to the comma before the next one of
/// the same `let`, or to the next declaration; nil where it declares none of the name right after a `let`.
func value(ofConstant name: String, in tokens: ArraySlice<Token>) -> ArraySlice<Token>? {
  guard
    let start = tokens.indices.first(where: {
      tokens[$0...].prefix(2).map(\.code) == ["let", name]
    })
  else { return nil }
  let rest = tokens[(start + 2)...]
  let end = rest.firstIndex { ["let", "var", "func"].contains($0.code) } ?? rest.endIndex
  guard let binding = split(rest[..<end]).first,
    let equals = binding.firstIndex(where: { $0.code == "=" })
  else { return nil }
  return binding[(equals + 1)...]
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

/// The tokens of each item where the tokens are one list `[…]` and nothing else.
private func listItems(_ tokens: ArraySlice<Token>) -> [ArraySlice<Token>]? {
  guard tokens.first?.code == "[", let end = closing(of: tokens.startIndex, in: tokens),
    end == tokens.endIndex - 1
  else { return nil }
  return split(tokens[(tokens.startIndex + 1)..<end])
}

/// By its label, the tokens of each of a call's arguments; one without a label is left out.
private func labelled(_ tokens: ArraySlice<Token>) -> [String: ArraySlice<Token>] {
  var arguments: [String: ArraySlice<Token>] = [:]
  for argument in split(tokens)
  where argument.count > 2 && argument[argument.startIndex + 1].code == ":" {
    if let label = argument[argument.startIndex].code { arguments[label] = argument.dropFirst(2) }
  }
  return arguments
}

/// The text of a string that is all there is; one with an interpolation is followed by its tokens.
private func onlyString(_ tokens: ArraySlice<Token>) -> String? {
  tokens.count == 1 && tokens.first?.kind == .string ? tokens.first?.literal : nil
}

private func written(_ tokens: ArraySlice<Token>) -> String { tokens.map(\.written).joined() }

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
