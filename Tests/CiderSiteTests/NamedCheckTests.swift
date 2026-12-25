import Foundation
import Repository
import SourceRules
import Testing

@testable import generate

/// Decision 94: each value a page gives a part is named for the element that takes it.
private let checkedTypes: Set<String> = [
  "Words", "Words?", "ID", "ID?", "FormName", "FormName?", "LanguageTag", "[Class]", "URLValue",
  "URLValue?", "Autocomplete?", "Hx", "Hx?",
]

/// The labels whose URL is compared with the others and given to no element, so none refuses it.
private let labelsOfURLsNoElementTakes: Set<String> = ["current"]

func uncheckedParameters(of partInit: PartInit, in file: SourceFile) throws -> [(
  label: String, name: String, type: String
)] {
  let fileTokens = lex(file.text)
  let initTokens = lex(partInit.declaration)
  let checked = partInit.parameters.filter {
    checkedTypes.contains($0.type)
      && !($0.type.hasPrefix("URLValue") && labelsOfURLsNoElementTakes.contains($0.label))
  }
  return try checked.compactMap { parameter in
    let signature = partInit.declaration.firstMatch(
      of: try Regex(
        "\\b\(parameter.label) (\\w+): \(NSRegularExpression.escapedPattern(for: parameter.type))"))
    let name = signature.flatMap { $0.output[1].substring.map(String.init) } ?? parameter.label
    let written = name == "class" ? "`class`" : name
    // the parameter's name, as `.named(_:at:)` and `ConsoleButton(label:named:action:site:)` take it
    let isList = parameter.type == "[Class]"
    let isNamed =
      names(givenTo: written, in: initTokens, isList: isList)
      .contains("\(partInit.type) \(parameter.label)")
      || helperCalls(taking: written, in: initTokens, of: fileTokens).contains {
        names(givenTo: $0.value, in: $0.body, isList: isList, constants: $0.constants)
          .contains("\(partInit.type) \(parameter.label)")
      }
    return isNamed ? nil : (parameter.label, written, parameter.type)
  }
}

/// Each string the tokens name the value `name` by: `name.named("…"`, `name?.named("…"`, `FormName(name).named("…"`,
/// `name.map { …$0.named("…"` and, of a value that is no list, `(name, named: "…"`. A name given by a word is what
/// `constants` holds for it.
private func names(
  givenTo name: String, in tokens: [Token], isList: Bool, constants: [String: String] = [:]
) -> Set<String> {
  var names: Set<String> = []
  for index in tokens.indices.dropFirst().dropLast(2) where tokens[index].code == "named" {
    let isMethod = [".", "?."].contains(tokens[index - 1].code) && tokens[index + 1].code == "("
    let isArgument = !isList && tokens[index - 1].code == "," && tokens[index + 1].code == ":"
    guard isMethod || isArgument, isValue(name, before: index - 1, in: tokens) else { continue }
    let given = tokens[index + 2]
    let text = given.kind == .string ? given.literal : given.code.flatMap { constants[$0] }
    if let text { names.insert(text) }
  }
  return names
}

/// Whether the expression that ends before `end` is the value `name`, a conversion of it alone, or a closure's `$0`
/// that stands for it.
private func isValue(_ name: String, before end: Int, in tokens: [Token]) -> Bool {
  let last = end - 1
  guard last >= 0 else { return false }
  let isMember = last > 0 && [".", "?."].contains(tokens[last - 1].code)
  switch tokens[last].code {
  case name: return !isMember
  case ")":
    return last >= 3 && tokens[last - 1].code == name && tokens[last - 2].code == "("
      && tokens[last - 3].kind == .word
  case "$0":
    var depth = 0
    var open = last
    while open > 0 {
      open -= 1
      if tokens[open].code == "}" { depth += 1 }
      if tokens[open].code == "{" { depth -= 1 }
      if depth < 0 { break }
    }
    // the value, the dot, `map` or `flatMap`, the brace
    guard open >= 3, ["map", "flatMap"].contains(tokens[open - 1].code) else { return false }
    return isValue(name, before: open - 2, in: tokens)
  default: return false
  }
}

/// A helper's body where a call of it takes the value: the name the helper has for it, and the strings that its other
/// parameters hold there.
private struct HelperCall {
  let value: String
  let body: [Token]
  let constants: [String: String]
}

/// Each `Self.helper(` of the init that is given the value `name` as an argument, by itself.
private func helperCalls(
  taking name: String, in tokens: [Token], of file: [Token]
) -> [HelperCall] {
  tokens.indices.dropLast(3).filter {
    tokens[$0].code == "Self" && tokens[$0 + 1].code == "." && tokens[$0 + 3].code == "("
  }.compactMap { place in
    guard let helper = tokens[place + 2].code else { return nil }
    let body = body(ofFunction: helper, in: file)
    guard let open = body.firstIndex(where: { $0.code == "(" }) else { return nil }
    let arguments = list(after: place + 3, in: tokens).map { argument in
      argument.count > 1 && argument[1].code == ":"
        ? (label: argument[0].code, value: Array(argument.dropFirst(2)))
        : (label: "_", value: argument)
    }
    var unlabeled = arguments.filter { $0.label == "_" }[...]
    var value: String?
    var constants: [String: String] = [:]
    for parameter in list(after: open, in: body) {
      guard let colon = parameter.firstIndex(where: { $0.code == ":" }), colon > 0 else { continue }
      let label = parameter[0].code
      let inner = parameter[colon - 1].code == "class" ? "`class`" : parameter[colon - 1].code
      let given =
        label == "_" ? unlabeled.popFirst()?.value : arguments.first { $0.label == label }?.value
      if let given, given.count == 1, given[0].code == name { value = inner }
      let held =
        given ?? parameter.firstIndex { $0.code == "=" }.map { Array(parameter[($0 + 1)...]) }
      if let inner, let held, held.count == 1, held[0].kind == .string {
        constants[inner] = held[0].literal
      }
    }
    return value.map { HelperCall(value: $0, body: body, constants: constants) }
  }
}

/// The tokens between the commas of the parentheses, or of the parameters, that open at `open`.
private func list(after open: Int, in tokens: [Token]) -> [[Token]] {
  var items: [[Token]] = [[]]
  var depth = 0
  for token in tokens[(open + 1)...] {
    if [")", "]", "}"].contains(token.code) { depth -= 1 }
    if depth < 0 { break }
    if ["(", "[", "{"].contains(token.code) { depth += 1 }
    if token.code == ",", depth == 0 {
      items.append([])
    } else {
      items[items.count - 1].append(token)
    }
  }
  return items.filter { !$0.isEmpty }
}

/// The tokens of `func <name>(` through its body's closing brace, matched by SourceRules' lexer.
private func body(ofFunction name: String, in tokens: [Token]) -> [Token] {
  guard
    let start = tokens.indices.dropLast().first(where: {
      tokens[$0].code == "func" && tokens[$0 + 1].code == name
    }),
    let open = tokens[start...].firstIndex(where: { $0.code == "{" })
  else { return [] }
  var depth = 0
  for index in open..<tokens.count {
    if tokens[index].code == "{" { depth += 1 }
    if tokens[index].code == "}" { depth -= 1 }
    if depth == 0 { return Array(tokens[start...index]) }
  }
  return Array(tokens[start...])
}

/// The forms a value of the type is named in, as `names(givenTo:in:isList:constants:)` reads them, each as the text to write.
private func namedForms(of value: String, type: String, as name: String) -> [String] {
  let call = "named(\"\(name)\", at: site)"
  switch type {
  case "[Class]":
    return ["\(value).map { $0.\(call) }"]
  case "ID": return ["\(value).\(call)", "FormName(\(value)).\(call)"]
  case "Autocomplete?":
    return ["\(value)?.named(\"\(name)\", at: site, forInputOf: type, spelling: \"…\")"]
  case _ where type.hasSuffix("?"): return ["\(value)?.\(call)", "\(value).map { $0.\(call) }"]
  default: return ["\(value).\(call)"]
  }
}

/// A line for each value the check does not find named, which may be named in a form it does not read.
private func unnamedValues(in file: SourceFile) throws -> [String] {
  var types: Set<String> = []
  return try partInits(in: file, types: &types).flatMap { partInit in
    try uncheckedParameters(of: partInit, in: file).map { miss in
      let name = "\(partInit.type) \(miss.label)"
      let forms = namedForms(of: miss.name, type: miss.type, as: name).map { "`\($0)`" }
      return
        "\(file.path):\(partInit.line): \(partInit.type)'s \(miss.label): (\(miss.type)) is given the name \"\(name)\" in none of the forms this check reads: write \(forms.joined(separator: " or ")) in the init, or give the value alone to a static func of this file, `Self.<func>(\(miss.name))`, that writes it of its parameter"
    }
  }
}

@Test(arguments: ["CiderSite", "CiderConsole", "CiderIcons"])
func eachValueAPageGivesAPartIsNamedForItsParameter(module: String) throws {
  let misses = try readPartFiles(of: module).flatMap(unnamedValues(in:))
  #expect(misses == [], "\(misses.joined(separator: "\n"))")
}

private func unchecked(_ text: String) throws -> [String] {
  let file = SourceFile(path: "Part.swift", text: text)
  var types: Set<String> = []
  return try partInits(in: file, types: &types).flatMap {
    try uncheckedParameters(of: $0, in: file).map(\.label)
  }
}

@Test func aValueOfANamedTypeTheInitDoesNotNameIsFound() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(
        label: Words, id: ID?, class: [Class] = [], href: URLValue, back: URLValue? = nil,
        current: URLValue? = nil
      ) {
        A(href: href, children: [label.named("Part label", at: site)])
      }
    }
    """)
  #expect(got == ["id", "class", "href", "back"])
}

@Test func anAddressNamedByItselfOrWhereAnEmptyOneIsRefusedIsNotFound() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(href: URLValue, back: URLValue?, home: URLValue) {
        let href = href.named("Part href", at: site)
        let back = back?.named("Part back", at: site)
        let home = site.linkTarget(home, named: "Part home", refusing: &refused)
      }
    }
    """)
  #expect(got == [])
}

@Test func aValueNamedInTheInitOrAHelperItCallsIsNotFound() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(content message: Words, id: ID?, class: [Class] = []) {
        let message = message.named("Part content", at: site)
        let `class` = `class`.map { $0.named("Part class", at: site) }
        Self.namedID(id)
      }

      static func namedID(_ id: ID?) -> ID? {
        id?.named("Part id", at: site)
      }
    }
    """)
  #expect(got == [])
}

/// A name given to the `Hx` that a part derives comes after `swappingOOB` has refused without it.
@Test func anHxNamedAfterAPartDerivedAnotherFromItIsFound() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(hx: Hx, form: Hx, body: Hx? = nil) {
        let asking = confirm.asking(hx, line: line).named("Part hx", at: site)
        let form = confirm.asking(form.named("Part form", at: site), line: line)
        let swap = body?.swappingOOB(.replace).named("Part body", at: site)
      }
    }
    """)
  #expect(got == ["hx", "body"])
}

@Test func twoValuesNamedForEachOthersParameterAreFound() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(title: Words, detail: Words?, class: [Class] = [], mainClass: [Class] = []) {
        let title = title.named("Part detail", at: site)
        let detail = detail?.named("Part title", at: site)
        let `class` = `class`.map { $0.named("Part mainClass", at: site) }
        let mainClass = mainClass.map { $0.named("Part class", at: site) }
      }
    }
    """)
  #expect(got == ["title", "detail", "class", "mainClass"])
}

@Test func twoValuesAHelperTakesInEachOthersPlaceAreFound() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(title: Words, detail: Words, end: Words) {
        content = Self.content(title: detail, detail: title, end: end)
      }

      static func content(title: Words, detail: Words, end last: Words) -> [any Flow] {
        [title.named("Part title", at: site), detail.named("Part detail", at: site),
         last.named("Part end", at: site)]
      }
    }
    """)
  #expect(got == ["title", "detail"])
}

@Test func aNameOnAnotherPartsMemberIsNotTheParametersOwn() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(label: Words, id: ID) {
        [item.label.named("Part label", at: site), items.map { $0.named("Part id", at: site) }]
      }
    }
    """)
  #expect(got == ["label", "id"])
}

/// Each way the kit's parts name a value: through an optional, by a conversion, in a closure over it, by a helper's
/// parameter of another name and by one's default.
@Test func aValueNamedInEachOfTheFormsThePartsWriteIsNotFound() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(title: Words?, id: ID, help: Words? = nil, label: Words, class: [Class] = []) {
        self.title = title?.named("Part title", at: site)
        let name = FormName(id).named("Part id", at: site)
        let help = help.map { (words: $0.named("Part help", at: site), id: 1) }
        content = Self.content(label, class: `class`, site: site)
      }

      static func content(
        _ words: Words?, class: [Class], site: CallSite, parameter: StaticString = "Part label"
      ) -> [any Flow] {
        words?.named(parameter, at: site)
        `class`.map { $0.named("Part class", at: site) }
      }
    }
    """)
  #expect(got == [])
}

/// A list is named class by class: a helper given the list and a name is another place that may write its classes.
@Test func wordsNamedAsAnArgumentAreNotFoundAndAListOfClassesIs() throws {
  let got = try unchecked(
    """
    public struct Part: FlowPart {
      public init(cancel: Words, class: [Class] = []) {
        content = [
          ConsoleButton(label: cancel, named: "Part cancel", action: .submit(), site: site),
          site.classes(`class`, named: "Part class"),
        ]
      }
    }
    """)
  #expect(got == ["class"])
}

@Test func aStringThatIsABraceOrAKeywordHidesNoHelper() throws {
  let got = try unchecked(
    #"""
    public struct Part: FlowPart {
      let words = ["func", "content"]
      public init(label: Words) {
        content = Self.content(label: label)
      }

      static func content(label: Words, open: String = "{", close: String = "}") -> [any Flow] {
        let marks = "}"
        return [label.named("Part label", at: site)]
      }
    }
    """#)
  #expect(got == [])
}

@Test func aValueNamedInAFormTheCheckDoesNotReadIsToldTheFormsItReads() throws {
  let got = try unnamedValues(
    in: SourceFile(
      path: "Part.swift",
      text: """
        public struct Part: FlowPart {
          public init(label: Words, help: Words? = nil) {
            self.label = label
            title = self.label.named("Part label", at: site)
            if let words = help { line = words.named("Part help", at: site) }
          }
        }
        """))
  #expect(
    got == [
      #"Part.swift:2: Part's label: (Words) is given the name "Part label" in none of the forms this check reads: write `label.named("Part label", at: site)` in the init, or give the value alone to a static func of this file, `Self.<func>(label)`, that writes it of its parameter"#,
      #"Part.swift:2: Part's help: (Words?) is given the name "Part help" in none of the forms this check reads: write `help?.named("Part help", at: site)` or `help.map { $0.named("Part help", at: site) }` in the init, or give the value alone to a static func of this file, `Self.<func>(help)`, that writes it of its parameter"#,
    ])
}

@Test(arguments: checkedTypes.sorted())
func eachFormTheRefusalWritesIsOneTheCheckReads(type: String) throws {
  for form in namedForms(of: "`class`", type: type, as: "Part class") {
    let got = try unchecked(
      "public struct Part: FlowPart {\n  public init(class: \(type)) {\n    \(form)\n  }\n}")
    #expect(got == [], "\(form)")
  }
}

/// The labels whose `""` is a value of HTML's own, apart from nil: an input's empty value, a pattern of nothing, a
/// download named by its URL.
private let labelsWhoseEmptyTextIsAValue: Set<String> = ["value", "pattern", "download"]

/// nil and `""` would both mean none, and `" "` an empty line drawn.
private func optionalStrings(in file: SourceFile) throws -> [String] {
  var types: Set<String> = []
  return try partInits(in: file, types: &types).flatMap { partInit in
    partInit.parameters.filter {
      $0.type == "String?" && !labelsWhoseEmptyTextIsAValue.contains($0.label)
    }.map {
      "\(file.path):\(partInit.line): \(partInit.type)'s \($0.label) is a String?, whose nil and \"\" are two ways to give none: write it \($0.label): Words? = nil, or, where \"\" is a value of its own, add \"\($0.label)\" to labelsWhoseEmptyTextIsAValue in Tests/CiderSiteTests/NamedCheckTests.swift"
    }
  }
}

@Test(arguments: ["CiderSite", "CiderConsole", "CiderIcons"])
func noPublicInitTakesAnOptionalStringForALineOfWords(module: String) throws {
  let found = try readPartFiles(of: module).flatMap(optionalStrings(in:))
  #expect(found == [], "\(found.joined(separator: "\n"))")
}

@Test func anOptionalStringOfAnInitIsRefusedNamingWordsButOneWhoseEmptyTextIsAValue() throws {
  let found = try optionalStrings(
    in: SourceFile(
      path: "Part.swift",
      text: """
        public struct Part: FlowPart {
          public init(title: String, detail: String? = nil, value: String? = nil, help: Words? = nil) {
          }
        }
        """))
  #expect(found.count == 1)
  #expect(
    found.first?.hasPrefix(
      "Part.swift:2: Part's detail is a String?, whose nil and \"\" are two ways to give none: write it detail: Words? = nil"
    ) == true, "\(found)")
}

/// Whether the body of `everyPart(of:)` gives a `BlankPart` a value of the type, written in its parentheses or in a
/// constant named there.
private func isGivenToABlankPart(_ type: String, in source: String) -> Bool {
  let body = body(ofFunction: "everyPart", in: lex(source))
  let constants = constants(in: body)
  var left = body.indices.dropLast().filter {
    body[$0].code == "BlankPart" && body[$0 + 1].code == "("
  }.map { Array(list(after: $0 + 1, in: body).joined()) }
  var seen: Set<String> = []
  while let given = left.popLast() {
    if calls(type, in: given) { return true }
    left += names(in: given).filter { seen.insert($0).inserted }.compactMap { constants[$0] }
  }
  return false
}

/// The words that may name a constant: no argument's label and no member.
private func names(in tokens: [Token]) -> [String] {
  tokens.indices.filter { place in
    (place == 0 || ![".", "?."].contains(tokens[place - 1].code))
      && (place + 1 == tokens.count || tokens[place + 1].code != ":")
  }.compactMap { tokens[$0].code }
}

/// What each `let <name> = …` of the body is given, through the token before the next `let` or `return` that stands in no
/// parenthesis or brace of its own.
private func constants(in body: [Token]) -> [String: [Token]] {
  var constants: [String: [Token]] = [:]
  for place in body.indices.dropLast(2)
  where body[place].code == "let" && body[place + 2].code == "=" {
    var depth = 0
    let value = body[(place + 3)...].prefix { token in
      if ["(", "[", "{"].contains(token.code) { depth += 1 }
      if [")", "]", "}"].contains(token.code) { depth -= 1 }
      return depth > 0 || (depth == 0 && !["let", "return"].contains(token.code))
    }
    if let name = body[place + 1].code { constants[name] = Array(value) }
  }
  return constants
}

/// Whether the type's whole path is called there, `GlobalNav.Link(` or `ConsoleTable<Row>(`.
private func calls(_ type: String, in tokens: [Token]) -> Bool {
  let path = type.split(separator: ".").flatMap { [".", String($0)] }.dropFirst()
  return tokens.indices.contains { place in
    guard place == 0 || tokens[place - 1].code != ".",
      tokens[place...].prefix(path.count).map(\.code) == path.map(Optional.some)
    else { return false }
    let after = tokens[place...].dropFirst(path.count)
    let next = after.first?.code == "<" ? after.drop { $0.code != ">" }.dropFirst() : after
    return next.first?.code == "("
  }
}

/// Decision 131: `everyPartWrittenFromBlankDataIsWrittenAndListsEachRefusal` writes each type of both sets that has a
/// public init, one declared inside another by its whole path (`ConsoleSidebar.Section`).
@Test func theBlankDataTestWritesEveryPublicType() throws {
  let path = "Tests/AcceptanceTests/BlankDataTests.swift"
  let test = try repositoryFile(path)
  var misses: [String] = []
  for module in ["CiderSite", "CiderConsole"] {
    for file in try readPartFiles(of: module) {
      var types: Set<String> = []
      for name in Set(try partInits(in: file, types: &types).map(\.type)).sorted()
      where !isGivenToABlankPart(name, in: test) {
        misses.append(
          "\(file.path): the body of everyPart(of:) in \(path) gives no BlankPart a \(name): add one, written in its parentheses or in a constant named there"
        )
      }
    }
  }
  #expect(misses == [], "\(misses.joined(separator: "\n"))")
}

@Test(arguments: [
  ("Ribbon", true), ("GlobalNav", true), ("GlobalNav.Link", true), ("ConsoleTable", true),
  ("ConsoleTableBody", true), ("Link", false), ("Prose", false), ("Message", false),
  ("Accordion", false), ("TextLink", false), ("PillButton", false),
  ("ConsoleConfirm", false),
])
func aTypeIsWrittenFromBlankDataOnlyWhereABlankPartIsGivenIt(type: String, isGiven: Bool) {
  let source = """
    private func everyPart(of record: Record) -> [BlankPart] {
      // Prose(children: [])
      let body = ConsoleTableBody(id: id)
      let table = ConsoleTable<Record>(column: column, rows: [record], body: body)
      let confirm = ConsoleConfirm(question: words)
      let unused = Message(content: .line([record.name]))
      return [
        BlankPart(part: Ribbon(children: [record.name]), refused: ["Accordion(items:)"]),
        BlankPart(part: GlobalNav(link: GlobalNav.Link(label: words)), refused: []),
        BlankPart(part: table, refused: []),
        BlankPart(part: ConsoleForm(confirm: nil, id: record.confirm), refused: []),
        other(TextLink(href: href)),
      ]
    }

    @Test func another() { BlankPart(part: PillButton(label: words), refused: []) }
    """
  #expect(isGivenToABlankPart(type, in: source) == isGiven)
}
