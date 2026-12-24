import CiderIcons
import CiderKit
public import TypedHTML

public struct ConsoleField: FlowPart {
  public let content: [any Flow]

  public init(
    label: Words, error: Words? = nil, id: ID, control: Control, name: FormName? = nil,
    disabled: Bool = false, required: Bool = false, autofocus: Bool = false,
    class: [Class] = [], hx: Hx? = nil, fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let label = label.named("ConsoleField label", at: site)
    let id = id.named("ConsoleField id", at: site)
    let `class` = `class`.map { $0.named("ConsoleField class", at: site) }
    // decision 86: the id spells the name, as TextField's
    let name =
      name?.named("ConsoleField name", at: site) ?? FormName(id).named("ConsoleField id", at: site)
    let error = error.map {
      (
        words: $0.named("ConsoleField error", at: site),
        id: id.extended(by: "-error", fileID: fileID, line: line)
      )
    }
    let aria = error.map {
      ARIA(describedby: [$0.id], invalid: .true, fileID: fileID, line: line)
    }
    let classes = [Kit.fieldInput] + `class`
    var refused: [KitRefusal] = []
    if case .input(let type, _, _, _, _, let autocomplete, _) = control.kind {
      site.refuse(
        autocomplete, on: type, named: "ConsoleField autocomplete",
        spelling:
          "what that calls type .text is .input() with type: left out, which a code of digits takes too, another type is .input(type:)'s, no control takes inputmode:, .textarea() takes no autocomplete:, and .field(.addressLine1) is the first line of a street address",
        into: &refused)
    }
    let written: any Flow =
      switch control.kind {
      case .input(
        let type, let min, let max, let value, let placeholder, let autocomplete, let pattern):
        Input(
          autocomplete: autocomplete, disabled: disabled, max: max.map(String.init),
          min: min.map(String.init), name: name, pattern: pattern, placeholder: placeholder,
          required: required, type: type, value: value, id: id, class: classes,
          autofocus: autofocus, aria: aria, hx: hx, fileID: fileID, line: line)
      case .textarea(let text, let placeholder, let rows):
        Textarea(
          disabled: disabled, name: name, placeholder: placeholder, required: required, rows: rows,
          id: id, class: classes, autofocus: autofocus, aria: aria, hx: hx, text: text,
          fileID: fileID, line: line)
      case .select(let options):
        Span(
          class: [Kit.select],
          children: [
            Select(
              disabled: disabled, name: name, required: required, id: id, class: classes,
              autofocus: autofocus, aria: aria, hx: hx, options: options, fileID: fileID,
              line: line),
            Lucide.chevronsUpDown(class: [Kit.selectChevron], fileID: fileID, line: line),
          ], fileID: fileID, line: line)
      }
    var inside: [any Flow] = [
      Label(for: id, class: [Kit.fieldLabel], children: [label], fileID: fileID, line: line),
      written,
    ]
    if let error {
      inside.append(
        P(
          id: error.id, class: [Kit.fieldError], children: [error.words], fileID: fileID,
          line: line))
    }
    content = [refused, Div(class: [Kit.field], children: inside, fileID: fileID, line: line)]
  }

  public struct Control: Sendable {
    enum Kind {
      case input(
        type: InputType?, min: Int?, max: Int?, value: String?, placeholder: String?,
        autocomplete: Autocomplete?, pattern: String?)
      case textarea(text: String, placeholder: String?, rows: Int?)
      case select(options: [any SelectOption])
    }

    let kind: Kind

    public static func input(
      type: InputKind? = nil, value: String? = nil, placeholder: String? = nil,
      autocomplete: Autocomplete? = nil, pattern: String? = nil
    ) -> Self {
      Self(
        kind: .input(
          type: type?.inputType, min: nil, max: nil, value: value, placeholder: placeholder,
          autocomplete: autocomplete, pattern: pattern))
    }

    public static func number(
      value: String? = nil, placeholder: String? = nil, autocomplete: Autocomplete? = nil
    ) -> Self {
      number(
        min: nil, max: nil, value: value, placeholder: placeholder, autocomplete: autocomplete)
    }

    public static func number(
      _ bounds: ClosedRange<Int>, value: String? = nil, placeholder: String? = nil,
      autocomplete: Autocomplete? = nil
    ) -> Self {
      number(
        min: bounds.lowerBound, max: bounds.upperBound, value: value, placeholder: placeholder,
        autocomplete: autocomplete)
    }

    public static func number(
      _ bounds: PartialRangeFrom<Int>, value: String? = nil, placeholder: String? = nil,
      autocomplete: Autocomplete? = nil
    ) -> Self {
      number(
        min: bounds.lowerBound, max: nil, value: value, placeholder: placeholder,
        autocomplete: autocomplete)
    }

    public static func number(
      _ bounds: PartialRangeThrough<Int>, value: String? = nil, placeholder: String? = nil,
      autocomplete: Autocomplete? = nil
    ) -> Self {
      number(
        min: nil, max: bounds.upperBound, value: value, placeholder: placeholder,
        autocomplete: autocomplete)
    }

    private static func number(
      min: Int?, max: Int?, value: String?, placeholder: String?, autocomplete: Autocomplete?
    ) -> Self {
      Self(
        kind: .input(
          type: .number, min: min, max: max, value: value, placeholder: placeholder,
          autocomplete: autocomplete, pattern: nil))
    }

    public static func textarea(
      text: String = "", placeholder: String? = nil, rows: Int? = nil
    ) -> Self {
      Self(kind: .textarea(text: text, placeholder: placeholder, rows: rows))
    }

    public static func select(options: [any SelectOption]) -> Self {
      Self(kind: .select(options: options))
    }
  }

  public enum InputKind: Sendable {
    case email
    case password
    case search
    case tel
    case url

    var inputType: InputType {
      switch self {
      case .email: .email
      case .password: .password
      case .search: .search
      case .tel: .tel
      case .url: .url
      }
    }
  }
}
