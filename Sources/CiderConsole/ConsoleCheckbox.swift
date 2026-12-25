import CiderIcons
import CiderKit
public import TypedHTML

public struct ConsoleCheckbox: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    label: Words, name: FormName, value: String? = nil, checked: Bool = false,
    disabled: Bool = false, required: Bool = false, id: ID? = nil, class: [Class] = [],
    aria: ARIA? = nil, hx: Hx? = nil, fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    // TypedHTML's refusal of blank Words cannot name the box of no label, so the kit's stands in the label's place, where
    // check() takes it for the box's name.
    var refused: [KitRefusal] = []
    if label.isBlank {
      site.refuse(
        "ConsoleCheckbox label is blank: a box whose words stand elsewhere, as in a table's selecting column, is ConsoleCheckbox(ariaLabel:name:)",
        into: &refused)
    }
    content = Self.content(
      label: refused.isEmpty ? [label.named("ConsoleCheckbox label", at: site)] : refused,
      name: name, value: value, checked: checked, disabled: disabled, required: required, id: id,
      class: `class`, aria: aria, hx: hx, site: site)
  }

  /// A box whose words stand elsewhere on the page, as in a table's selecting column.
  public init(
    ariaLabel: Words, name: FormName, value: String? = nil, checked: Bool = false,
    disabled: Bool = false, required: Bool = false, id: ID? = nil, class: [Class] = [],
    hx: Hx? = nil, fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    content = Self.content(
      label: [], name: name, value: value, checked: checked, disabled: disabled,
      required: required, id: id, class: `class`,
      aria: ARIA(
        label: ariaLabel.named("ConsoleCheckbox ariaLabel", at: site), fileID: fileID, line: line),
      hx: hx, site: site)
  }

  private static func content(
    label: [any Phrasing], name: FormName, value: String?, checked: Bool,
    disabled: Bool, required: Bool, id: ID?, class: [Class], aria: ARIA?, hx: Hx?, site: CallSite
  ) -> [any Phrasing] {
    let (fileID, line) = (site.fileID, site.line)
    let name = name.named("ConsoleCheckbox name", at: site)
    let id = id?.named("ConsoleCheckbox id", at: site)
    let `class` = `class`.map { $0.named("ConsoleCheckbox class", at: site) }
    let hx = hx?.named("ConsoleCheckbox hx", at: site)
    let box: [any Phrasing] = [
      Input(
        checked: checked, disabled: disabled, name: name, required: required, type: .checkbox,
        value: value, id: id, class: [Kit.checkboxInput] + `class`,
        aria: aria, hx: hx, fileID: fileID, line: line),
      Span(
        class: [Kit.checkboxBox], aria: ARIA(hidden: true, fileID: fileID, line: line),
        children: [
          Lucide.check(fileID: fileID, line: line), Lucide.minus(fileID: fileID, line: line),
        ], fileID: fileID, line: line),
    ]
    return [
      Label(
        class: [Kit.checkbox], children: box + label, fileID: fileID,
        line: line)
    ]
  }
}
