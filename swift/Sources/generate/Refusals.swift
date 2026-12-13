import Foundation
import Repository

/// Decision 107. Read from the parts' sources, so a twin cannot drift from its init. A twin is unavailable, so the
/// compiler ranks it below the part's own init and takes it only for a call that makes its mistake.
struct Refusals: Sendable {
  let module: String
  let requiredPhrases: [String: String]
  let substitutions: [Substitution]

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
    func twin(_ message: String, parameters replaced: [Parameter]) {
      let list = replaced.map { "    " + $0.written(qualifying: partInit.type, types: types) }
      twins.append(
        """
          @available(*, unavailable, message: \(swiftLiteral(message)))
          public init(
        \(list.joined(separator: ",\n"))
          ) {
            fatalError("unavailable")
          }

        """)
    }
    // required, so the twin matches only a call that passes a String
    for (place, parameter) in parameters.enumerated() {
      guard let message = stringMessage(parameter) else { continue }
      var replaced = parameters
      let optional = parameter.type.hasSuffix("?")
      replaced[place] = Parameter(
        label: parameter.label, type: optional ? "String?" : "String", defaultText: "")
      twin(message, parameters: replaced)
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
      guard let place = parameters.firstIndex(where: { $0.label == substitution.label }) else {
        continue
      }
      substitutionsUsed.insert(index)
      var replaced = parameters
      replaced.replaceSubrange(place...place, with: try substitution.written.map(parameter))
      twin(substitution.message, parameters: replaced)
    }
    return twins
  }

  private func stringMessage(_ parameter: Parameter) -> String? {
    let label = parameter.label
    switch parameter.type.replacing("?", with: "") {
    case "Words":
      return
        "\(label) takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? \"what shows when it is blank\""
    case "ID":
      return
        "\(label) takes an ID, not a String: pass along the ID the value was made as, or write \"\\(text)\" for a String known to be one token"
    case "URLValue":
      return
        "\(label) takes a URLValue, not a String: write URLValue(text) for a URL made at run time"
    case "FormName":
      return
        "\(label) takes a FormName, not a String: write FormName(id) for the name an ID spells, or \"\\(text)\""
    case "LanguageTag":
      return
        "\(label) takes a LanguageTag, not a String: write it as a literal, as \"en\", or \"\\(text)\" for a String known to be a language tag"
    default:
      return nil
    }
  }
}

/// A parameter as another library or the Go kit writes it.
struct Substitution: Sendable {
  let type: String
  let label: String
  let written: [String]
  let message: String
}

/// Decision 109.
private let iconIsAGlyph =
  "icon is a glyph, an SVG: a Lucide icon called, as Lucide.check(), or the page's own SVG(viewBox:children:); words go in label:"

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
        type: "PillButton", label: "action", written: ["href: URLValue"],
        message: "a pill links by action: .link(\"/path\"); .button() and .submit() are buttons"),
      Substitution(
        type: "PillButton", label: "label", written: ["label: [any Phrasing]"],
        message: "a pill's words are label: Words, its glyph icon:, and it holds nothing else"),
      Substitution(
        type: "PillButton", label: "icon", written: ["icon: any Phrasing"],
        message: iconIsAGlyph),
      Substitution(
        type: "PillButton", label: "scriptData", written: ["dataset: [DataAttribute]"],
        message:
          "a page's data-* on a pill is its script's: scriptData: [PillButton.ScriptData(name:value:)]"
      ),
      Substitution(
        type: "Message", label: "content", written: ["text: String"],
        message: "a message's words are content: .line([\"…\"])"),
      Substitution(
        type: "Message", label: "isError", written: ["error: Bool"],
        message:
          "an error message is isError: true, written role=\"alert\" and drawn in the error color"
      ),
      Substitution(
        type: "GlobalNav.Link", label: "action", written: ["href: URLValue"],
        message: "a nav link goes by action: .link(\"/path\"), or .post(\"/path\")"),
      Substitution(
        type: "TextField", label: "validity", written: ["error: String"],
        message: "an error is validity: .error(\"…\"), which draws the invalid edge with it"),
      Substitution(
        type: "TextField", label: "type", written: ["type: InputType"],
        message:
          "type takes a TextField.Kind, the fields apple.com draws: .email or .tel, or a text field with type left out"
      ),
      Substitution(
        type: "TextField", label: "autocomplete", written: ["autocomplete: String"],
        message:
          "autocomplete takes a TextField.Autocomplete, an autofill field name of HTML's: .email, .currentPassword, .postalCode, or .off and .on"
      ),
      Substitution(
        type: "Page", label: "main", written: ["content: any Flow"],
        message:
          "Page takes main: [...] of the site set's parts; a console page is CiderConsole's ConsolePage(lang:content:)"
      ),
      Substitution(
        type: "Page", label: "main", written: ["children: [any Flow]"],
        message:
          "Page writes the <main id=\"main\" tabindex=\"-1\"> itself: its content is main: [...], what stands before it (the GlobalNav, a Ribbon) beforeMain: [...], what follows it (the GlobalFooter, scripts, dialogs) afterMain: [...]"
      ),
      Substitution(
        type: "Page", label: "main", written: ["main: Main"],
        message:
          "Page writes the <main> itself: main: takes what it holds, [...], and mainClass: its classes"
      ),
    ]),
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
      "ConsoleField.control": ".input(), .textarea() or .select(options: [...])",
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
        type: "ConsoleBanner", label: "color", written: ["color: ConsoleColor?"],
        message:
          "a banner has a color, .info, .success, .warning or .error: neutral is a badge's, color left out"
      ),
      Substitution(
        type: "ConsoleStatus", label: "color", written: ["color: ConsoleColor?"],
        message:
          "a status has a color, .info, .success, .warning or .error: neutral is a badge's, color left out"
      ),
      Substitution(
        type: "ConsoleButton", label: "action", written: ["href: URLValue"],
        message:
          "a console button links by action: .link(\"/path\"); .button(), .submit() and .command(_:for:) are buttons"
      ),
      Substitution(
        type: "ConsoleButton", label: "label", written: ["label: [any Phrasing]"],
        message:
          "a console button's words are label: Words, its glyph icon:, and it holds nothing else"),
      Substitution(
        type: "ConsoleButton", label: "icon", written: ["icon: any Phrasing"],
        message: iconIsAGlyph),
      Substitution(
        type: "ConsoleButton", label: "scriptData", written: ["dataset: [DataAttribute]"],
        message:
          "a page's data-* on a console button is its script's: scriptData: [ConsoleButton.ScriptData(name:value:)]"
      ),
      Substitution(
        type: "ConsoleMessage", label: "isError", written: ["error: Bool"],
        message:
          "an error message is isError: true, written role=\"alert\" and drawn in the error color"
      ),
      Substitution(
        type: "ConsoleTableColumn", label: "isFigure", written: ["figure: Bool"],
        message: "a figure column is isFigure: true, its cells aligned to the end"),
      Substitution(
        type: "ConsoleCode", label: "scriptData", written: ["dataset: [DataAttribute]"],
        message:
          "a page's data-* on a code is its script's: scriptData: [ConsoleCode.ScriptData(name:value:)]"
      ),
      Substitution(
        type: "ConsoleLink", label: "download", written: ["download: Bool"],
        message:
          "download takes the file's name, as \"report.txt\", or \"\" for the name the URL gives"),
      Substitution(
        type: "ConsoleMessage", label: "preservedID", written: ["id: ID? = nil", "preserve: Bool"],
        message:
          "a message htmx keeps through a swap is ConsoleMessage(content:preservedID:), the id htmx keeps it by"
      ),
      Substitution(
        type: "ConsoleMessage", label: "id", written: ["id: ID? = nil", "hx: Hx"],
        message:
          "a message takes no htmx request; one htmx keeps through a swap is ConsoleMessage(content:preservedID:)"
      ),
      Substitution(
        type: "ConsoleField", label: "hx", written: ["hx: Hx? = nil", "pattern: String"],
        message: "pattern is the input's: control: .input(pattern: \"…\")"),
      Substitution(
        type: "ConsoleMessage", label: "content", written: ["text: String"],
        message: "a message's words are content: .line([\"…\"])"),
      Substitution(
        type: "ConsoleSidebar.Item", label: "icon", written: ["icon: any Phrasing"],
        message: iconIsAGlyph),
      Substitution(
        type: "ConsoleChart", label: "peakLabel", written: ["peakLabel: Words"],
        message:
          "peakLabel writes the words at the peak from the peak the chart reads off its bars: peakLabel: { \"peak \\($0)\" }"
      ),
      Substitution(
        type: "ConsoleChart.Bar", label: "value",
        written: ["x: Double", "y: Double", "width: Double", "height: Double"],
        message:
          "a bar is its words and its value, ConsoleChart.Bar(title:value:): the chart lays out every bar"
      ),
      Substitution(
        type: "ConsolePage", label: "content", written: ["title: Words", "children: [any Flow]"],
        message:
          "ConsolePage takes its title and children in content: ConsoleContent(title:children:), which the sidebar's wordmark joins in the page's title"
      ),
      Substitution(
        type: "ConsolePage", label: "content", written: ["content: [any Flow]"],
        message: "content is ConsoleContent(title:children:): the page's title, then its children"
      ),
    ]),
]

struct SourceFile: Sendable {
  let path: String
  let text: String
}

func sourcesPath(of module: String) -> String {
  "swift/Sources/\(module)"
}

/// Not `Refusals.swift`: its unavailable inits are no part's.
func readPartFiles(of module: String) throws -> [SourceFile] {
  let folder = sourcesPath(of: module)
  return try FileManager.default.contentsOfDirectory(
    atPath: repositoryRoot.appending(path: folder).path
  )
  .filter {
    $0.hasSuffix(".swift") && !$0.hasSuffix(".generated.swift") && $0 != "Refusals.swift"
  }.sorted()
  .map { name in
    let path = folder + "/" + name
    return SourceFile(
      path: path, text: try repositoryFile(path))
  }
}

struct PartInit {
  let type: String
  let parameters: [Parameter]
  /// Counted from 1.
  let line: Int
  let text: String
}

struct Parameter: Equatable {
  let label: String
  let type: String
  /// ` = <default>`, or nothing.
  let defaultText: String

  /// Left out, the compiler's "missing argument for parameter" says what to write: a literal, a list or a Bool.
  var isPlain: Bool {
    !defaultText.isEmpty || type.hasPrefix("[")
      || [
        "String", "Words", "ID", "FormName", "LanguageTag", "URLValue", "Bool", "Int", "Double",
        "StaticString",
      ].contains(type)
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

/// A type is read by its indentation, which `swift/scripts/swift-format.sh lint` holds.
func partInits(in file: SourceFile, types declared: inout Set<String>) throws -> [PartInit] {
  var types: [(indent: Int, name: String)] = []
  var inits: [PartInit] = []
  let lines = file.text.split(separator: "\n", omittingEmptySubsequences: false)
  for (place, line) in lines.enumerated() {
    let indent = line.prefix { $0 == " " }.count
    let text = line.dropFirst(indent)
    if let match = text.firstMatch(
      of:
        #/^(?:(?:public|package|internal|fileprivate|private|final|indirect) +)*(?:struct|enum|extension|class|actor) +([\w.]+)/#
    ) {
      types.removeAll { $0.indent >= indent }
      types.append((indent, String(match.output.1)))
      declared.insert(types.map(\.name).joined(separator: "."))
    } else if text.hasPrefix("public init") {
      guard text.hasPrefix("public init(") else {
        throw SpecError(
          description:
            "\(file.path):\(place + 1): a part's public init is read as `public init(` on one line, so its refusals are written: give it no generic parameters and no `?`, or make it not public"
        )
      }
      types.removeAll { $0.indent >= indent }
      guard !types.isEmpty else {
        throw SpecError(description: "an init outside a type: \(text)")
      }
      let rest = lines[place...].joined(separator: "\n").dropFirst(indent + "public init".count)
      inits.append(
        PartInit(
          type: types.map(\.name).joined(separator: "."),
          parameters: try topLevelParts(ofParenthesized: rest).map(parameter), line: place + 1,
          text: try declaration(in: lines, at: place, path: file.path)))
    }
  }
  return inits
}

func declaration(in lines: [Substring], at place: Int, path: String) throws -> String {
  let indent = lines[place].prefix { $0 == " " }
  guard let end = lines[place...].firstIndex(where: { $0 == indent + "}" }) else {
    throw SpecError(
      description:
        "\(path):\(place + 1): the declaration has no closing brace at its indentation, a line of its own that is }, as swift-format writes it: run swift/scripts/swift-format.sh format"
    )
  }
  return lines[place...end].joined(separator: "\n")
}

func topLevelParts(ofParenthesized text: Substring) -> [String] {
  var parts: [String] = []
  var current = ""
  var bracketDepth = 0
  var angleDepth = 0
  var inString = false
  var escaped = false
  var previous: Character = " "
  for character in text {
    defer { previous = character }
    if inString {
      if escaped {
        escaped = false
      } else if character == "\\" {
        escaped = true
      } else if character == "\"" {
        inString = false
      }
    } else if character == "\"" {
      inString = true
    } else if "([".contains(character) {
      bracketDepth += 1
      if bracketDepth == 1 { continue }
    } else if ")]".contains(character) {
      bracketDepth -= 1
      if bracketDepth == 0 { break }
    } else if character == "<", bracketDepth >= 1,
      previous.isLetter || previous.isNumber || previous == "_"
    {
      angleDepth += 1
    } else if character == ">", angleDepth > 0, previous != "-" {
      angleDepth -= 1
    } else if character == ",", bracketDepth == 1, angleDepth == 0 {
      parts.append(current)
      current = ""
      continue
    }
    current.append(character)
  }
  parts.append(current)
  return parts.map { $0.split(whereSeparator: \.isWhitespace).joined(separator: " ") }
    .filter { !$0.isEmpty }
}

/// `content message: Content = …`: the twin keeps the label alone.
func parameter(_ text: String) throws -> Parameter {
  guard let colon = text.firstRange(of: ": "),
    let label = text[..<colon.lowerBound].split(separator: " ").first
  else {
    throw SpecError(description: "a parameter the generator cannot read: \(text)")
  }
  let typeAndDefault = text[colon.upperBound...]
  let equals = typeAndDefault.firstRange(of: " = ")
  return Parameter(
    label: String(label),
    type: String(equals.map { typeAndDefault[..<$0.lowerBound] } ?? typeAndDefault),
    defaultText: equals.map { String(typeAndDefault[$0.lowerBound...]) } ?? "")
}

private func swiftLiteral(_ text: String) -> String {
  "\"" + text.replacing("\\", with: "\\\\").replacing("\"", with: "\\\"") + "\""
}
