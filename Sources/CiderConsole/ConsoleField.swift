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
    var refused: [KitRefusal] = []
    let `class` = site.pageClasses(`class`, named: "ConsoleField class", refusing: &refused)
    // decision 86: the id spells the name, as TextField's
    let name =
      name?.named("ConsoleField name", at: site) ?? FormName(id).named("ConsoleField id", at: site)
    if case .input(let type, _, _, _, .some) = control, type?.inputType == .number {
      site.refuse(
        "ConsoleField pattern: a number input ignores pattern (HTML's input element): bound it by .number(1...10), or take digits as text with the pattern",
        into: &refused)
    }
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
    let written: any Flow =
      switch control {
      case .input(let type, let value, let placeholder, let autocomplete, let pattern):
        Self.input(
          type: type, value: value, placeholder: placeholder, autocomplete: autocomplete,
          pattern: pattern, disabled: disabled, name: name, required: required,
          autofocus: autofocus, id: id, class: classes, aria: aria, hx: hx, site: site)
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
    content = [Div(class: [Kit.field], children: inside, fileID: fileID, line: line), refused]
  }

  private static func input(
    type: InputKind?, value: String?, placeholder: String?, autocomplete: Autocomplete?,
    pattern: String?, disabled: Bool, name: FormName, required: Bool, autofocus: Bool, id: ID,
    class: [Class], aria: ARIA?, hx: Hx?, site: CallSite
  ) -> Input {
    Input(
      autocomplete: autocomplete?.token, disabled: disabled, max: type?.max.map(String.init),
      min: type?.min.map(String.init), name: name, pattern: pattern, placeholder: placeholder,
      required: required, type: type?.inputType, value: value, id: id, class: `class`,
      autofocus: autofocus, aria: aria, hx: hx, fileID: site.fileID, line: site.line)
  }

  public enum Control: Sendable {
    case input(
      type: InputKind? = nil, value: String? = nil, placeholder: String? = nil,
      autocomplete: Autocomplete? = nil, pattern: String? = nil)
    case textarea(text: String = "", placeholder: String? = nil, rows: Int? = nil)
    case select(options: [any SelectOption])
  }

  public struct InputKind: Hashable, Sendable {
    let inputType: InputType
    let min: Int?
    let max: Int?

    private init(_ inputType: InputType, min: Int? = nil, max: Int? = nil) {
      self.inputType = inputType
      self.min = min
      self.max = max
    }

    public static let email = Self(.email)
    public static let number = Self(.number)
    public static let password = Self(.password)
    public static let search = Self(.search)
    public static let tel = Self(.tel)
    public static let url = Self(.url)

    public static func number(_ bounds: ClosedRange<Int>) -> Self {
      Self(.number, min: bounds.lowerBound, max: bounds.upperBound)
    }

    public static func number(_ bounds: PartialRangeFrom<Int>) -> Self {
      Self(.number, min: bounds.lowerBound)
    }

    public static func number(_ bounds: PartialRangeThrough<Int>) -> Self {
      Self(.number, max: bounds.upperBound)
    }
  }
}
