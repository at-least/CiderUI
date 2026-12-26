import CiderKit
public import TypedHTML

// Decision 107: the refusals `swift run generate` cannot read from a part's init.

/// What a call may give in the place of `Words`, which the twins of a call that gives several texts take (decision 107):
/// a page names it nowhere. `Phrasing` would not do, as TypedHTML has a `Substring`'s conformance to it unavailable, which
/// the compiler matches all the same and then refuses beside the twin.
public protocol ConsoleTextInPlaceOfWords {}
extension String: ConsoleTextInPlaceOfWords {}
extension Substring: ConsoleTextInPlaceOfWords {}
extension Words: ConsoleTextInPlaceOfWords {}

@available(
  *, unavailable,
  message: "an Action is .link(\"/path\"), .button(), .submit() or .command(.showModal, for: id)"
)
extension ConsoleButton.Action: ExpressibleByStringLiteral {
  public init(stringLiteral value: String) {
    fatalError("unavailable")
  }
}

extension ConsoleButton {
  /// Decision 107: TypedHTML's `ButtonCommand` holds HTML's keywords and refuses a custom command (its decision 55).
  @available(*, unavailable, renamed: "ButtonCommand")
  public typealias Command = ButtonCommand
}

extension ConsoleButton.Action {
  @available(
    *, unavailable,
    message:
      "link takes a URLValue, not a String: write .link(URLValue(text)) for a URL made at run time"
  )
  public static func link(_ href: String) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "command's for takes an ID, not a String: pass along the dialog's ID, or write \"\\(text)\" for a String known to be one token"
  )
  public static func command(
    _ command: ButtonCommand, for target: String, disabled: Bool = false
  ) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "a command is TypedHTML's ButtonCommand, HTML's keyword: .command(.showModal, for: id), .close or .requestClose, or .custom(\"--name\") for the page's script"
  )
  public static func command<Target>(
    _ command: String, for target: Target, disabled: Bool = false
  ) -> Self {
    fatalError("unavailable")
  }
}

extension ConsoleButton.Variant {
  @available(*, unavailable, message: "the gray button is the default: leave variant out")
  public static var gray: Self { .filled }

  @available(
    *, unavailable,
    message:
      "secondary is the site's PillButton: a console button is gray with variant left out, or .filled or .plain"
  )
  public static var secondary: Self { .plain }

  @available(
    *, unavailable, message: "a destructive button is destructive: true, beside its variant"
  )
  public static var destructive: Self { .filled }
}

extension ConsoleButton.Size {
  @available(*, unavailable, message: "the medium button is the default: leave size out")
  public static var medium: Self { .small }
}

@available(*, unavailable, message: "a ConsoleColor is .info, .success, .warning or .error")
extension ConsoleColor: ExpressibleByStringLiteral {
  public init(stringLiteral value: String) {
    fatalError("unavailable")
  }
}

extension ConsoleColor {
  @available(
    *, unavailable,
    message:
      "neutral is no color: leave color out where a part takes none (ConsoleBadge); a banner and a status take one of .info, .success, .warning or .error"
  )
  public static var neutral: Self { .info }
}

extension ConsoleEmptyState.Size {
  @available(*, unavailable, message: "an empty state is .small or .large: none is between")
  public static var medium: Self { .small }
}

extension ConsoleField {
  /// Decision 107: the field names stood in an enum of the part's own before decision 114. The name hides the library's in
  /// ConsoleField itself, whose parameters are written `TypedHTML.Autocomplete`.
  @available(
    *, unavailable,
    message:
      "ConsoleField.Autocomplete is TypedHTML's Autocomplete: write Autocomplete in its place, and each of its field names in .field, as .field(.email) for .email; .on and .off stay"
  )
  public typealias Autocomplete = TypedHTML.Autocomplete
}

extension ConsoleField.InputKind {
  @available(*, unavailable, message: "a text input is the default: leave type out")
  public static var text: Self { .email }

  @available(
    *, unavailable,
    message:
      "a number is a control of its own: control: .number(1...100), .number(1...), .number(...100), or .number() of no bounds; it takes no pattern:, which HTML's number input ignores"
  )
  public static var number: Self { .email }

  @available(
    *, unavailable,
    message:
      "a number is a control of its own: control: .number(1...100), .number(1...), .number(...100), or .number() of no bounds; it takes no pattern:, which HTML's number input ignores"
  )
  public static func number<Bounds>(_ bounds: Bounds) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "a number is a control of its own: control: .number(1...100), .number(1...), .number(...100), or .number() of no bounds; it takes no pattern:, which HTML's number input ignores"
  )
  public static func number(min: Int? = nil, max: Int? = nil) -> Self {
    fatalError("unavailable")
  }
}

extension ConsoleField.Control {
  @available(
    *, unavailable,
    message:
      "autocomplete takes an Autocomplete, not a String: write the field that the text names, as .field(.email), or .off; for a name made at run time, AutofillField(rawValue: text).map { .field($0) }, or, where text is a String?, text.flatMap { AutofillField(rawValue: $0) }.map { .field($0) }: nil where HTML has no such field"
  )
  public static func input(
    type: ConsoleField.InputKind? = nil, value: String? = nil, placeholder: String? = nil,
    autocomplete: String?, pattern: String? = nil
  ) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "min and max are a number's bounds, a control of its own: control: .number(1...100), .number(1...) or .number(...100)"
  )
  public static func input<Bound>(
    type: ConsoleField.InputKind? = nil, value: String? = nil, placeholder: String? = nil,
    autocomplete: Autocomplete? = nil, pattern: String? = nil, min: Bound,
    max: Bound? = nil
  ) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "min and max are a number's bounds, a control of its own: control: .number(1...100), .number(1...) or .number(...100)"
  )
  public static func input<Bound>(
    type: ConsoleField.InputKind? = nil, value: String? = nil, placeholder: String? = nil,
    autocomplete: Autocomplete? = nil, pattern: String? = nil, max: Bound
  ) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable, message: "autofocus is the field's: ConsoleField(..., autofocus: true)"
  )
  public static func input(
    type: ConsoleField.InputKind? = nil, value: String? = nil, placeholder: String? = nil,
    autocomplete: Autocomplete? = nil, pattern: String? = nil, autofocus: Bool
  ) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "a number's bounds are a range of Int that holds both its ends: .number(1...100), .number(1...) or .number(...100)"
  )
  public static func number<Bounds>(
    _ bounds: Bounds, value: String? = nil, placeholder: String? = nil,
    autocomplete: Autocomplete? = nil
  ) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "a number's bounds are a range of Int that holds both its ends: .number(1...100), .number(1...) or .number(...100)"
  )
  public static func number<Bound>(
    min: Bound, max: Bound? = nil, value: String? = nil, placeholder: String? = nil,
    autocomplete: Autocomplete? = nil
  ) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "a number's bounds are a range of Int that holds both its ends: .number(1...100), .number(1...) or .number(...100)"
  )
  public static func number<Bound>(
    max: Bound, value: String? = nil, placeholder: String? = nil,
    autocomplete: Autocomplete? = nil
  ) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "autocomplete takes an Autocomplete, not a String: write the field that the text names, as .field(.email), or .off; for a name made at run time, AutofillField(rawValue: text).map { .field($0) }, or, where text is a String?, text.flatMap { AutofillField(rawValue: $0) }.map { .field($0) }: nil where HTML has no such field"
  )
  public static func number(
    value: String? = nil, placeholder: String? = nil, autocomplete: String?
  ) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "autocomplete takes an Autocomplete, not a String: write the field that the text names, as .field(.email), or .off; for a name made at run time, AutofillField(rawValue: text).map { .field($0) }, or, where text is a String?, text.flatMap { AutofillField(rawValue: $0) }.map { .field($0) }: nil where HTML has no such field"
  )
  public static func number<Bounds>(
    _ bounds: Bounds, value: String? = nil, placeholder: String? = nil, autocomplete: String?
  ) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "a number takes no pattern:, which HTML's number input ignores: bound it, .number(1...100), or take digits as text, .input(pattern: \"[0-9]+\")"
  )
  public static func number(
    value: String? = nil, placeholder: String? = nil,
    autocomplete: Autocomplete? = nil, pattern: String?
  ) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "a number takes no pattern:, which HTML's number input ignores: bound it, .number(1...100), or take digits as text, .input(pattern: \"[0-9]+\")"
  )
  public static func number<Bounds>(
    _ bounds: Bounds, value: String? = nil, placeholder: String? = nil,
    autocomplete: Autocomplete? = nil, pattern: String?
  ) -> Self {
    fatalError("unavailable")
  }
}

// Decision 107: a sidebar or a confirm dialog in a list of flow, where the compiler's own words name no fix. A target of
// the Swift 5 language mode is given a warning alone and writes the page, so each content is the refusal (decision 131).

@available(
  *, unavailable,
  message:
    "a sidebar is no flow a page places: give it to ConsoleContent(sidebar:), which writes it with the button that opens it below 1024px"
)
extension ConsoleSidebar: FlowPart {
  public var content: [any Flow] {
    [
      KitRefusal(
        "a sidebar is no flow a page places: give it to ConsoleContent(sidebar:), which writes it with the button that opens it below 1024px",
        fileID: site.fileID, line: site.line)
    ]
  }
}

@available(
  *, unavailable,
  message:
    "a confirm dialog is no flow a page places: give it to ConsolePage(confirmDialog:), which writes it with the script that opens it"
)
extension ConsoleConfirmDialog: FlowPart {
  public var content: [any Flow] {
    [
      KitRefusal(
        "a confirm dialog is no flow a page places: give it to ConsolePage(confirmDialog:), which writes it with the script that opens it",
        fileID: site.fileID, line: site.line)
    ]
  }
}

extension ConsoleScheme {
  @available(
    *, unavailable,
    message:
      "the console follows the system's appearance with scheme left out; .light holds it light, and no scheme holds it dark"
  )
  public static var dark: Self { .light }
}

extension ConsolePage {
  @available(*, unavailable, message: "a ConsolePage's markup is page.document.render().html")
  public func render() -> Rendered {
    fatalError("unavailable")
  }

  @available(*, unavailable, message: "a ConsolePage is checked as page.document.check()")
  public func check() -> [Refusal] {
    fatalError("unavailable")
  }
}

extension ConsoleTable {
  @available(
    *, unavailable,
    message:
      "a table's body for a reply that swaps its rows is bodySwap; body: is what its init takes, a ConsoleTableBody"
  )
  public var body: Tbody {
    fatalError("unavailable")
  }

  /// Decision 124: a page wrapped it in a `<table>` and gave the body the swap.
  @available(
    *, unavailable,
    message:
      "a reply that swaps the table's rows holds bodySwap, its <tbody> in a <template> with the swap written: write table.bodySwap in place of tbody, and of the <table> around it where there is one, and leave swapOOB: out of the ConsoleTableBody's hx:"
  )
  public var tbody: Tbody {
    fatalError("unavailable")
  }
}

extension ConsoleConfirm {
  @available(
    *, unavailable,
    message:
      "a form that asks is ConsoleForm(hx:confirm:children:), which writes the question as hx-confirm and the dialog's data-confirm-* together"
  )
  public func hx(_ hx: Hx, fileID: StaticString = #fileID, line: UInt = #line) -> Hx {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "a form that asks is ConsoleForm(hx:confirm:children:), which writes the question as hx-confirm and the dialog's data-confirm-* together"
  )
  public var dataset: [DataAttribute] {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "a ConsoleConfirm holds its question: ConsoleConfirm(question: \"Delete job 12?\", action: …), which ConsoleButton(hx:confirm:) and ConsoleForm(hx:confirm:children:) write as hx-confirm: leave confirm: out of the Hx"
  )
  public init(
    action: Words, detail: Words? = nil, destructive: Bool = false,
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "a go-ahead that destroys is destructive: true, written data-confirm-color=\"error\", the one color the dialog's button takes"
  )
  public init(
    question: Words, action: Words, detail: Words? = nil, color: ConsoleColor,
    fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    fatalError("unavailable")
  }
}

extension ConsoleMessage.Content {
  @available(
    *, unavailable,
    message: "a line takes phrasing content: flow content is .blocks([...]), written in a <div>"
  )
  public static func line(_ children: [any Flow]) -> Self {
    fatalError("unavailable")
  }
}

// Decision 117: the chart's form whose page gave the plot's geometry and the scale's words.

extension ConsoleChart {
  @available(
    *, unavailable,
    message:
      "the chart lays out its bars and writes its scale from them: leave scale and plot out, each bar ConsoleChart.Bar(title:value:), the words at the peak peakLabel: { \"peak \\($0)\" }"
  )
  public init(
    ariaLabel: Words, scale: Scale? = nil, empty: Words? = nil, axis: Axis, plot: Plot? = nil,
    bars: [Bar], fileID: StaticString = #fileID, line: UInt = #line
  ) {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message: "the chart draws its own plot: leave plot out, each bar ConsoleChart.Bar(title:value:)"
  )
  public struct Plot: Sendable {
    public init(
      viewBox: ViewBox, height: SVGLength, class: [Class] = [], fileID: StaticString = #fileID,
      line: UInt = #line
    ) {
      fatalError("unavailable")
    }
  }

  @available(
    *, unavailable,
    message:
      "the chart writes its scale from its bars: peakLabel: { \"peak \\($0)\" } gives the words at the peak, and the chart writes the whole number at its middle line, where one belongs there"
  )
  public struct Scale: Sendable {
    public init(peak: Words, half: Words, fileID: StaticString = #fileID, line: UInt = #line) {
      fatalError("unavailable")
    }
  }
}

extension ConsoleDialog {
  /// Decision 135: the confirm dialog is the kit's, written with the script that fills it.
  @available(
    *, unavailable,
    message:
      "the confirm dialog and its script are the kit's: ConsolePage(confirmDialog: ConsoleConfirmDialog(cancel:)) writes both"
  )
  public init(
    scriptTitledID id: ID, children: [any Flow] = [], action: any Phrasing,
    otherActions: [any Phrasing] = [], class: [Class] = [], hx: Hx? = nil,
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    fatalError("unavailable")
  }
}
