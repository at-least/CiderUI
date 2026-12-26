import Foundation
import Repository
import SourceRules

/// Decision 107. Read from the parts' sources, so a twin cannot drift from its init. A twin is unavailable, so the
/// compiler ranks it below the part's own init and takes it only for a call that makes its mistake.
struct Refusals: Sendable {
  let module: String
  let requiredPhrases: [String: String]
  let substitutions: [Substitution]
  var wordsCases: [WordsCase] = []
  /// The set's protocol in its Refusals.swift that `String`, `Substring` and `Words` alone are.
  var textInPlaceOfWords = "TextInPlaceOfWords"

  var sourcesPath: String { generate.sourcesPath(of: module) }
  var generatedPath: String { "\(sourcesPath)/Refusals.generated.swift" }

  func source(files: [SourceFile]) throws -> String {
    var inits: [PartInit] = []
    var types: Set<String> = []
    for file in files {
      inits += try partInits(in: file, types: &types)
    }
    var phrasesUsed: Set<String> = []
    var substitutionsUsed: Set<Int> = []
    var blocks: [String] = []
    for partInit in inits {
      let twins = try twins(
        of: partInit, siblings: inits.filter { $0.type == partInit.type }, types: types,
        phrasesUsed: &phrasesUsed,
        substitutionsUsed: &substitutionsUsed)
      guard !twins.isEmpty else { continue }
      blocks.append("extension \(partInit.type) {\n" + twins.joined(separator: "\n") + "}\n")
    }
    blocks += wordsCases.map(\.refusal)
    let unusedPhrases = requiredPhrases.keys.filter { !phrasesUsed.contains($0) }
    if !unusedPhrases.isEmpty {
      throw SpecError(
        description:
          "\(module)'s requiredPhrases name no required parameter: \(unusedPhrases.sorted())")
    }
    let unusedSubstitutions = substitutions.indices.filter { !substitutionsUsed.contains($0) }
      .map { substitutions[$0].type + "." + substitutions[$0].label }
    if !unusedSubstitutions.isEmpty {
      throw SpecError(
        description: "\(module)'s substitutions name no parameter: \(unusedSubstitutions)")
    }
    return """
      \(generatedHeader(from: "\(sourcesPath)'s parts"))

      public import TypedHTML


      """ + blocks.joined(separator: "\n")
  }

  private func twins(
    of partInit: PartInit, siblings: [PartInit], types: Set<String>, phrasesUsed: inout Set<String>,
    substitutionsUsed: inout Set<Int>
  ) throws -> [String] {
    let parameters = partInit.parameters
    var twins: [String] = []
    func twin(_ message: String, parameters replaced: [Parameter], isDisfavored: Bool = false) {
      let list = replaced.map { "    " + $0.written(qualifying: partInit.type, types: types) }
      twins.append(
        """
          @available(*, unavailable, message: \(swiftLiteral(message)))
        \(isDisfavored ? "  @_disfavoredOverload\n" : "")  public init(
        \(list.joined(separator: ",\n"))
          ) {
            fatalError("unavailable")
          }

        """)
    }
    for (place, parameter) in parameters.enumerated() {
      guard let message = stringMessage(parameter) else { continue }
      var replaced = parameters
      replaced[place] = parameter.takingAString
      twin(message, parameters: replaced)
    }
    // Of a call that gives a String to two parameters or more, or a Substring to one, which is none of those twins'. Each
    // text here is a String, a Substring or the parameter's own type and nothing else, so another mistake keeps the
    // compiler's words: Words by a protocol that the three are, any other by a twin of each side. The compiler reads a
    // literal given for one of those as a String too, so the message says "each of these that is given a String or a
    // Substring" and blames none given rightly. Disfavored, or a call of one String would be these twins' too.
    let texts = parameters.filter { stringMessage($0) != nil }
    var sides = [parameters.map { $0.takingATextForWords(textInPlaceOfWords) }]
    for (place, parameter) in parameters.enumerated()
    where texts.contains(parameter) && !parameter.isWords {
      sides += sides.map { side in
        var replaced = side
        replaced[place] = parameter.takingAStringOrASubstring
        return replaced
      }
    }
    let words = texts.count { $0.isWords }
    let ofAnOptionalSubstring =
      texts.contains(where: \.isOptional)
      ? ", and of a Substring?, text.map { String($0) } where it stands after \"for a String?\""
      : ""
    for side in sides
    where words + zip(side, parameters).count(where: { $0 != $1 && !$1.isWords }) > 1 {
      twin(
        "each of these that is given a String or a Substring takes another type (of a Substring, write String(text) where text stands here\(ofAnOptionalSubstring)): \(stringMessages(texts))",
        parameters: side, isDisfavored: true)
    }
    for (place, first) in parameters.enumerated() {
      let others = "other" + first.label.prefix(1).uppercased() + first.label.dropFirst() + "s"
      guard let otherPlace = parameters.firstIndex(where: { $0.label == others }) else { continue }
      var replaced = parameters
      replaced[place] = Parameter(
        label: first.label + "s", type: "[\(first.type)]", defaultText: "")
      replaced.remove(at: otherPlace)
      twin(
        "\(partInit.type) takes \(first.label): the first and \(others): the rest, so it has one at least",
        parameters: replaced)
    }
    for (place, parameter) in parameters.enumerated() where !parameter.isPlain {
      var replaced = parameters
      replaced.remove(at: place)
      // another init takes the call without it (`ConsoleButton`'s `confirm:`)
      if siblings.contains(where: { $0.parameters.map(\.label) == replaced.map(\.label) }) {
        continue
      }
      let key = "\(partInit.type).\(parameter.label)"
      guard let phrase = requiredPhrases[key] else {
        throw SpecError(
          description:
            "\(key) is required: add to \(module)'s requiredPhrases how its value is written, for the refusal of a call without it"
        )
      }
      phrasesUsed.insert(key)
      twin("\(partInit.type) requires \(parameter.label): \(phrase)", parameters: replaced)
    }
    for (index, substitution) in substitutions.enumerated() where substitution.type == partInit.type
    {
      guard parameters.contains(where: { $0.label == substitution.label }) else { continue }
      substitutionsUsed.insert(index)
      // a parameter the substitution writes too is written once, by it
      let replaced = parameters.flatMap { parameter in
        if parameter.label == substitution.label { return substitution.written }
        return substitution.written.contains { $0.label == parameter.label } ? [] : [parameter]
      }
      twin(substitution.message, parameters: replaced)
    }
    return twins
  }

  /// The parameters of one type share its sentence, which the console's sidebar would say five times.
  private func stringMessages(_ texts: [Parameter]) -> String {
    var types: [String] = []
    for text in texts where !types.contains(text.type) { types.append(text.type) }
    return types.compactMap { type in
      let labels = texts.filter { $0.type == type }.map(\.label)
      let named = labels.count == 1 ? labels[0] : "each of \(labels.joined(separator: ", "))"
      return stringMessage(Parameter(label: named, type: type))
    }.joined(separator: "; ")
  }

  /// Of an optional parameter it ends with what is written for a `String?`, as the rest is not written of one.
  private func stringMessage(_ parameter: Parameter) -> String? {
    let label = parameter.label
    func ofAnOptional(_ fix: String) -> String {
      parameter.isOptional ? "; for a String?, \(fix)" : ""
    }
    let interpolated = #"text.map { "\($0)" }"#
    switch parameter.type.replacing("?", with: "") {
    case "Words" where parameter.isOptional:
      return
        "\(label) takes Words, not a String: write Words(text), nil when the text is blank, which writes none"
        + ofAnOptional("text.flatMap { Words($0) }")
    case "Words":
      return stringForWordsMessage(label: label)
    case "ID":
      // Each is the id of an element that the part writes, so a page makes it at this call, and a row's of the row's key.
      return
        "\(label) takes an ID, not a String: pass along the ID the value was made as, or write \"\\(text)\" for a String known to be one token; an id made of a row's key is (\"row-\" as ID).extended(byKey: key)"
        + ofAnOptional(interpolated)
    case "URLValue":
      return
        "\(label) takes a URLValue, not a String: write URLValue(text) for a URL made at run time"
        + ofAnOptional("text.map { URLValue($0) }")
    case "FormName":
      return
        "\(label) takes a FormName, not a String: write FormName(id) for the name an ID spells, or \"\\(text)\""
        + ofAnOptional(interpolated)
    case "LanguageTag":
      return
        "\(label) takes a LanguageTag, not a String: write it as a literal, as \"en\", or \"\\(text)\" for a String known to be a language tag"
        + ofAnOptional(interpolated)
    default:
      return nil
    }
  }
}

/// TypedHTML's sentence, word for word, which `theSentenceOfAStringForWordsIsTypedHTMLs` holds to its sources: the one
/// place of it in the kit, which every refusal of a `String` in the place of required `Words` is written from.
func stringForWordsMessage(label: String) -> String {
  "\(label) takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? \"what shows when it is blank\"; where a blank is a fault of the data, guard let words = Words(text) else { throw … } before the page is made, with an error of your own that names the text"
}

/// A case whose payload is `Words`, which no init of a part's writes: the refusal of a `String` given to it.
struct WordsCase: Sendable {
  let type: String
  let name: String

  var refusal: String {
    """
    extension \(type) {
      @available(*, unavailable, message: \(swiftLiteral(stringForWordsMessage(label: name))))
      public static func \(name)(_ text: String) -> Self {
        fatalError("unavailable")
      }
    }

    """
  }
}

/// A parameter as another library writes it, or as an earlier form of the kit's own did (`error:`, `figure:`, a bar's
/// geometry, Page's `children:`), whose rows are in docs/compile-errors.md.
struct Substitution: Sendable {
  let type: String
  let label: String
  let written: [Parameter]
  let message: String
}

/// Decision 109.
private let iconIsAGlyph =
  "icon is a glyph, an SVG: a Lucide icon called, as Lucide.check(), or the page's own SVG(viewBox:children:); words go in label:"

/// Of a `String` that the page holds: TypedHTML's sentence, word for word, which
/// `theSentenceOfAStringForAnAutocompleteIsTypedHTMLs` holds to its sources, and the console's controls to it too, which
/// are functions of no init and have it in their set's Refusals.swift. A literal has TypedHTML's refusal of a literal,
/// which the compiler takes before this one.
let autocompleteIsNoString =
  "autocomplete takes an Autocomplete, not a String: write the field that the text names, as .field(.email), or .off; for a name made at run time, AutofillField(rawValue: text).map { .field($0) }, or, where text is a String?, text.flatMap { AutofillField(rawValue: $0) }.map { .field($0) }: nil where HTML has no such field"

/// Wherever the call has it: before `class:`, or after it as every part does.
private let messageTakesNoHx =
  "a message takes no hx:, as it makes no request; one that htmx keeps through a swap, as by Hx(preserve: true), is ConsoleMessage(content:preservedID:)"

let refusals = [
  Refusals(
    module: "CiderSite",
    requiredPhrases: [
      "PillButton.action": ".link(\"/path\"), .button() or .submit()",
      "GlobalNav.link": "the first GlobalNav.Link(label:action:), otherLinks: the rest",
      "GlobalNav.Link.action":
        ".link(\"/path\"), or .post(\"/path\") for a change a GET must not make",
      "GlobalFooter.href": "the legal page the copyright links to, or nil for none",
      "OptionGroup.value": "the checked option's value, or nil for none checked",
      "Message.content": ".line([...]) for phrasing, or .blocks([...]) for flow",
    ],
    substitutions: [
      Substitution(
        type: "PillButton", label: "action", written: [Parameter(label: "href", type: "URLValue")],
        message: "a pill links by action: .link(\"/path\"); .button() and .submit() are buttons"),
      Substitution(
        type: "PillButton", label: "label",
        written: [Parameter(label: "label", type: "[any Phrasing]")],
        message: "a pill's words are label: Words, its glyph icon:, and it holds nothing else"),
      Substitution(
        type: "PillButton", label: "icon",
        written: [Parameter(label: "icon", type: "any Phrasing")],
        message: iconIsAGlyph),
      Substitution(
        type: "PillButton", label: "scriptData",
        written: [Parameter(label: "dataset", type: "[DataAttribute]")],
        message:
          "a page's data-* on a pill is its script's: scriptData: [PillButton.ScriptData(name:value:)]"
      ),
      Substitution(
        type: "Message", label: "content", written: [Parameter(label: "text", type: "String")],
        message: "a message's words are content: .line([\"…\"])"),
      Substitution(
        type: "Message", label: "isError", written: [Parameter(label: "error", type: "Bool")],
        message:
          "an error message is isError: true, written role=\"alert\" and drawn in the error color"
      ),
      Substitution(
        type: "GlobalNav.Link", label: "action",
        written: [Parameter(label: "href", type: "URLValue")],
        message: "a nav link goes by action: .link(\"/path\"), or .post(\"/path\")"),
      Substitution(
        type: "TextField", label: "validity", written: [Parameter(label: "error", type: "String")],
        message: "an error is validity: .error(\"…\"), which draws the invalid edge with it"),
      Substitution(
        type: "TextField", label: "type", written: [Parameter(label: "type", type: "InputType")],
        message:
          "type takes a TextField.Kind, the fields apple.com draws: .email or .tel, or a text field with type left out"
      ),
      Substitution(
        type: "TextField", label: "autocomplete",
        written: [Parameter(label: "autocomplete", type: "String?")],
        message: autocompleteIsNoString),
      Substitution(
        type: "Page", label: "main", written: [Parameter(label: "content", type: "any Flow")],
        message:
          "Page takes main: [...] of the site set's parts; a console page is CiderConsole's ConsolePage(lang:content:)"
      ),
      Substitution(
        type: "Page", label: "main", written: [Parameter(label: "children", type: "[any Flow]")],
        message:
          "Page writes the <main id=\"main\" tabindex=\"-1\"> itself: its content is main: [...], what stands before it (the GlobalNav, a Ribbon) beforeMain: [...], what follows it (the GlobalFooter, scripts, dialogs) afterMain: [...]"
      ),
      Substitution(
        type: "Page", label: "main", written: [Parameter(label: "main", type: "Main")],
        message:
          "Page writes the <main> itself: main: takes what it holds, [...], and mainClass: its classes"
      ),
    ], wordsCases: [WordsCase(type: "TextField.Validity", name: "error")]),
  Refusals(
    module: "CiderConsole",
    requiredPhrases: [
      "ConsoleButton.action":
        ".link(\"/path\"), .button(), .submit() or .command(.showModal, for: id)",
      "ConsoleButton.hx":
        "the request the button asks before, hx: Hx(request: .post(\"/path\")), on which confirm: writes its question as hx-confirm",
      "ConsoleForm.confirm":
        "ConsoleConfirm(question:action:), the question and the words of the page's confirm dialog; a form that does not ask is TypedHTML's Form",
      "ConsoleForm.hx":
        "the request the form asks before, hx: Hx(request: .post(\"/path\")), on which confirm: writes its question as hx-confirm",
      "ConsoleBanner.color": ".info, .success, .warning or .error",
      "ConsoleStatus.color": ".info, .success, .warning or .error",
      "ConsoleEmptyState.size": ".small or .large",
      "ConsoleField.control": ".input(), .number(1...100), .textarea() or .select(options: [...])",
      "ConsoleDialog.action": "the first ConsoleButton(label:action:), otherActions: the rest",
      "ConsolePage.content": "ConsoleContent(title:children:), the page's title and its children",
      "ConsoleSidebar.section":
        "the first ConsoleSidebar.Section(title:item:), otherSections: the rest",
      "ConsoleSidebar.Section.item":
        "the first ConsoleSidebar.Item(label:href:), otherItems: the rest",
      "ConsoleTabs.tab": "the first ConsoleTabs.Tab(label:href:), otherTabs: the rest",
      "ConsoleTable.column":
        "the first ConsoleTableColumn(label:) { (row: Row) in ... }, otherColumns: the rest",
      "ConsoleTableColumn.cell": "a closure writing the cell of a record, { (row: Row) in ... }",
      "ConsoleChart.axis": "ConsoleChart.Axis(start:end:), the words under the plot's ends",
      "ConsoleMessage.content": ".line([...]) for phrasing, or .blocks([...]) for flow",
    ],
    substitutions: [
      Substitution(
        type: "ConsoleBanner", label: "color",
        written: [Parameter(label: "color", type: "ConsoleColor?")],
        message:
          "a banner has a color, .info, .success, .warning or .error: neutral is a badge's, color left out"
      ),
      Substitution(
        type: "ConsoleStatus", label: "color",
        written: [Parameter(label: "color", type: "ConsoleColor?")],
        message:
          "a status has a color, .info, .success, .warning or .error: neutral is a badge's, color left out"
      ),
      Substitution(
        type: "ConsoleButton", label: "action",
        written: [Parameter(label: "href", type: "URLValue")],
        message:
          "a console button links by action: .link(\"/path\"); .button(), .submit() and .command(_:for:) are buttons"
      ),
      Substitution(
        type: "ConsoleButton", label: "label",
        written: [Parameter(label: "label", type: "[any Phrasing]")],
        message:
          "a console button's words are label: Words, its glyph icon:, and it holds nothing else"),
      Substitution(
        type: "ConsoleButton", label: "icon",
        written: [Parameter(label: "icon", type: "any Phrasing")],
        message: iconIsAGlyph),
      Substitution(
        type: "ConsoleButton", label: "scriptData",
        written: [Parameter(label: "dataset", type: "[DataAttribute]")],
        message:
          "a page's data-* on a console button is its script's: scriptData: [ConsoleButton.ScriptData(name:value:)]"
      ),
      Substitution(
        type: "ConsoleBanner", label: "actions",
        written: [Parameter(label: "actions", type: "[any Phrasing]")],
        message:
          "a banner's actions are its buttons: actions: [ConsoleButton(label:action:)], a link's action .link(\"/path\"); a link among words goes in body:"
      ),
      Substitution(
        type: "ConsoleDialog", label: "action",
        written: [
          Parameter(label: "action", type: "any Phrasing"),
          Parameter(label: "otherActions", type: "[any Phrasing]", defaultText: " = []"),
        ],
        message:
          "a dialog's actions are its buttons, action: the first and otherActions: the rest: each a ConsoleButton(label:action:), .submit() to close the dialog"
      ),
      Substitution(
        type: "ConsoleMessage", label: "isError",
        written: [Parameter(label: "error", type: "Bool")],
        message:
          "an error message is isError: true, written role=\"alert\" and drawn in the error color"
      ),
      Substitution(
        type: "ConsoleTableColumn", label: "isFigure",
        written: [Parameter(label: "figure", type: "Bool")],
        message: "a figure column is isFigure: true, its cells aligned to the end"),
      Substitution(
        type: "ConsoleCode", label: "scriptData",
        written: [Parameter(label: "dataset", type: "[DataAttribute]")],
        message:
          "a page's data-* on a code is its script's: scriptData: [ConsoleCode.ScriptData(name:value:)]"
      ),
      Substitution(
        type: "ConsoleLink", label: "download",
        written: [Parameter(label: "download", type: "Bool")],
        message:
          "download takes the file's name, as \"report.txt\", or \"\" for the name the URL gives"),
      Substitution(
        type: "ConsoleMessage", label: "preservedID",
        written: [
          Parameter(label: "id", type: "ID? = nil"), Parameter(label: "preserve", type: "Bool"),
        ],
        message:
          "a message htmx keeps through a swap is ConsoleMessage(content:preservedID:), the id htmx keeps it by"
      ),
      Substitution(
        type: "ConsoleMessage", label: "id",
        written: [Parameter(label: "id", type: "ID? = nil"), Parameter(label: "hx", type: "Hx")],
        message: messageTakesNoHx
      ),
      Substitution(
        type: "ConsoleMessage", label: "class",
        written: [Parameter(label: "class", type: "[Class]"), Parameter(label: "hx", type: "Hx")],
        message: messageTakesNoHx
      ),
      Substitution(
        type: "ConsoleMessage", label: "preservedID",
        written: [Parameter(label: "preservedID", type: "ID"), Parameter(label: "hx", type: "Hx")],
        message: messageTakesNoHx
      ),
      Substitution(
        type: "ConsoleField", label: "hx",
        written: [
          Parameter(label: "hx", type: "Hx? = nil"), Parameter(label: "pattern", type: "String"),
        ],
        message: "pattern is the input's: control: .input(pattern: \"…\")"),
      Substitution(
        type: "ConsoleMessage", label: "content",
        written: [Parameter(label: "text", type: "String")],
        message: "a message's words are content: .line([\"…\"])"),
      Substitution(
        type: "ConsoleSidebar.Item", label: "icon",
        written: [Parameter(label: "icon", type: "any Phrasing")],
        message: iconIsAGlyph),
      Substitution(
        type: "ConsoleChart", label: "peakLabel",
        written: [Parameter(label: "peakLabel", type: "Words")],
        message:
          "peakLabel writes the words at the peak from the peak the chart reads off its bars: peakLabel: { \"peak \\($0)\" }"
      ),
      Substitution(
        type: "ConsoleChart.Bar", label: "value",
        written: [
          Parameter(label: "x", type: "Double"), Parameter(label: "y", type: "Double"),
          Parameter(label: "width", type: "Double"), Parameter(label: "height", type: "Double"),
        ],
        message:
          "a bar is its words and its value, ConsoleChart.Bar(title:value:): the chart lays out every bar"
      ),
      Substitution(
        type: "ConsolePage", label: "content",
        written: [
          Parameter(label: "title", type: "Words"),
          Parameter(label: "children", type: "[any Flow]"),
        ],
        message:
          "ConsolePage takes its title and children in content: ConsoleContent(title:children:), which the sidebar's wordmark joins in the page's title"
      ),
      Substitution(
        type: "ConsolePage", label: "content",
        written: [Parameter(label: "content", type: "[any Flow]")],
        message: "content is ConsoleContent(title:children:): the page's title, then its children"
      ),
    ], textInPlaceOfWords: "ConsoleTextInPlaceOfWords"),
]

struct SourceFile: Sendable {
  let path: String
  let text: String
}

func sourcesPath(of module: String) -> String {
  "Sources/\(module)"
}

/// Not `Refusals.swift`: its unavailable inits are no part's.
func readPartFiles(of module: String) throws -> [SourceFile] {
  try files(under: sourcesPath(of: module), suffix: ".swift")
    .filter { !$0.hasSuffix(".generated.swift") && !$0.hasSuffix("/Refusals.swift") }
    .map { SourceFile(path: $0, text: try repositoryFile($0)) }
}

struct PartInit {
  let type: String
  let parameters: [Parameter]
  /// Counted from 1.
  let line: Int
  let declaration: String
}

struct Parameter: Equatable {
  let label: String
  let type: String
  /// ` = <default>`, or nothing.
  var defaultText = ""

  /// Left out, the compiler's "missing argument for parameter" says what to write: a literal, a list or a Bool.
  var isPlain: Bool {
    !defaultText.isEmpty || type.hasPrefix("[")
      || [
        "String", "Words", "ID", "FormName", "LanguageTag", "URLValue", "Bool", "Int", "Double",
        "StaticString",
      ].contains(type)
  }

  var isWords: Bool { type == "Words" || type == "Words?" }

  var isOptional: Bool { type.hasSuffix("?") }

  /// Required, so the twin matches only a call that passes a String.
  var takingAString: Parameter {
    Parameter(label: label, type: isOptional ? "String?" : "String")
  }

  /// Required, as `takingAString` is.
  var takingAStringOrASubstring: Parameter {
    let text = "any StringProtocol"
    return Parameter(label: label, type: isOptional ? "(\(text))?" : text)
  }

  /// Of `Words`, a value of the protocol; any other parameter as it is.
  func takingATextForWords(_ textInPlaceOfWords: String) -> Parameter {
    guard isWords else { return self }
    let text = "any \(textInPlaceOfWords)"
    return Parameter(
      label: label, type: type == "Words" ? text : "(\(text))?", defaultText: defaultText)
  }

  /// A type an outer type declares, named bare in a nested type's init (`Action` in `GlobalNav.Link`), is not in scope
  /// in an extension of the nested type: it is written by its whole path.
  func written(qualifying type: String, types: Set<String>) -> String {
    let outer = type.split(separator: ".").dropLast()
    // a word and the dots after it, so a member (`.link`) or a path already whole is left as it is
    let qualified = self.type.replacing(#/\.?[A-Za-z_][\w.]*/#) { match in
      let name = String(match.output)
      guard name.first?.isUppercase == true, !name.contains("."), !types.contains(type + "." + name)
      else { return name }
      for count in stride(from: outer.count, to: 0, by: -1) {
        let path = outer.prefix(count).joined(separator: ".") + "." + name
        if types.contains(path) { return path }
      }
      return name
    }
    return "\(label): \(qualified)\(defaultText)"
  }
}

extension Parameter {
  init(_ read: SwiftParameter) {
    // A part whose own name for a type of the library's is refused writes the library's whole (TextField's Autocomplete).
    self.init(
      label: read.label, type: read.type.replacing("TypedHTML.", with: ""),
      defaultText: read.defaultValue.map { " = " + $0 } ?? "")
  }
}

/// TypedHTML decision 63: SourceRules reads the inits, so a string, a closure or a comment in one is read as Swift
/// reads it.
func partInits(in file: SourceFile, types declared: inout Set<String>) throws -> [PartInit] {
  let read = swiftInits(in: file.text)
  if let unread = read.unread.first {
    throw SpecError(
      description:
        "\(file.path):\(unread.line): a part's public init is not read, as \(unread.reason), so its refusals would go unwritten: give it no generic parameters, no `?` and no #if, or make it not public"
    )
  }
  declared.formUnion(read.typePaths)
  return try read.inits.map { found in
    guard !found.typePath.isEmpty else {
      throw SpecError(description: "\(file.path):\(found.line): an init outside a type")
    }
    return PartInit(
      type: found.typePath.joined(separator: "."), parameters: found.parameters.map(Parameter.init),
      line: found.line, declaration: found.declaration)
  }
}

/// By scalars, as the compiler reads a literal: a quote with a combining mark after it is another `Character`, and the
/// literal ends at it all the same.
func swiftLiteral(_ text: String) -> String {
  let escaped = text.unicodeScalars
    .replacing("\\".unicodeScalars, with: "\\\\".unicodeScalars)
    .replacing("\"".unicodeScalars, with: "\\\"".unicodeScalars)
  return "\"" + String(escaped) + "\""
}
