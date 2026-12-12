import CiderKit
import TypedHTML

public struct TextField: FlowPart {
  public let content: [any Flow]

  /// `type` nil writes no type (decision 112). `.invalid`: the red edge with no words, for a value too short to judge.
  public init(
    id: ID, type: Kind? = nil, label: Words, value: String? = nil,
    autocomplete: Autocomplete? = nil, validity: Validity? = nil, help: Words? = nil,
    prefix: Words? = nil,
    disabled: Bool = false, required: Bool = false, pattern: String? = nil,
    inputmode: Inputmode? = nil, spellcheck: Bool? = nil, autocapitalize: Autocapitalize? = nil,
    autocorrect: Bool? = nil, class: [Class] = [], hx: Hx? = nil,
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    site.check(id, named: "TextField id")
    site.check(FormName(id), named: "TextField id")
    site.check(label, named: "TextField label")
    site.check(help, named: "TextField help")
    site.check(prefix, named: "TextField prefix")
    site.requirePageClasses(`class`, named: "TextField class")
    let prefix = prefix.map {
      (words: $0, id: id.extended(by: "-prefix", fileID: fileID, line: line))
    }
    let help = help.map { (words: $0, id: id.extended(by: "-help", fileID: fileID, line: line)) }
    var error: (words: Words, id: ID)?
    if case .error(let words) = validity {
      site.check(words, named: "TextField validity")
      error = (words, id.extended(by: "-error", fileID: fileID, line: line))
    }
    // placeholder " ": the label reads :placeholder-shown to tell the field empty
    let input = Input(
      autocomplete: autocomplete?.token, disabled: disabled, name: FormName(id),
      pattern: pattern, placeholder: " ", required: required, type: type?.inputType, value: value,
      id: id,
      class: [Kit.fieldInput] + `class`, autocapitalize: autocapitalize, autocorrect: autocorrect,
      inputmode: inputmode, spellcheck: spellcheck,
      aria: prefix == nil && help == nil && validity == nil
        ? nil
        : ARIA(
          describedby: [prefix?.id, help?.id, error?.id].compactMap { $0 },
          invalid: validity == nil ? nil : .true, fileID: fileID, line: line),
      hx: hx, fileID: fileID, line: line)
    var field: [any Flow] = [
      input,
      Label(for: id, class: [Kit.fieldLabel], children: [label], fileID: fileID, line: line),
    ]
    if let prefix {
      field.append(
        Span(
          id: prefix.id, class: [Kit.fieldPrefix], children: [prefix.words], fileID: fileID,
          line: line))
    }
    var pieces: [any Flow] = [
      Div(class: [Kit.field], children: field, fileID: fileID, line: line)
    ]
    if let help {
      pieces.append(
        P(id: help.id, class: [Kit.fieldHelp], children: [help.words], fileID: fileID, line: line))
    }
    if let error {
      pieces.append(
        P(
          id: error.id, class: [Kit.fieldError], children: [Glyph.alert(site), error.words],
          fileID: fileID, line: line))
    }
    content = pieces
  }

  /// The text fields apple.com draws but text, which is `type` left out.
  public enum Kind: Sendable {
    case email
    case tel

    var inputType: InputType {
      switch self {
      case .email: .email
      case .tel: .tel
      }
    }
  }

  public enum Validity: Equatable, Sendable {
    case invalid
    case error(Words)
  }
}
