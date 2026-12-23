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
    var refused: [KitRefusal] = []
    // TypedHTML's refusal of an empty Words cannot name the box of no label, so the kit's stands in its place. A box that
    // aria: names nothing for is refused by check() for its name too, after the kit's: only a Raw in the label would
    // stop that, and no library file has one (decision 92).
    if label == "" {
      site.refuse(
        "ConsoleCheckbox label is empty: a box whose words stand elsewhere, as in a table's selecting column, is ConsoleCheckbox(ariaLabel:name:)",
        into: &refused)
    }
    content = Self.content(
      label: label == "" ? nil : label.named("ConsoleCheckbox label", at: site), refused: refused,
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
      label: nil, refused: [], name: name, value: value, checked: checked, disabled: disabled,
      required: required, id: id, class: `class`,
      aria: ARIA(
        label: ariaLabel.named("ConsoleCheckbox ariaLabel", at: site), fileID: fileID, line: line),
      hx: hx, site: site)
  }

  private static func content(
    label: Words?, refused: [KitRefusal], name: FormName, value: String?, checked: Bool,
    disabled: Bool, required: Bool, id: ID?, class: [Class], aria: ARIA?, hx: Hx?, site: CallSite
  ) -> [any Phrasing] {
    let (fileID, line) = (site.fileID, site.line)
    let name = name.named("ConsoleCheckbox name", at: site)
    let id = id?.named("ConsoleCheckbox id", at: site)
    var refused = refused
    let `class` = site.pageClasses(`class`, named: "ConsoleCheckbox class", refusing: &refused)
    let box: [any Phrasing] = [
      Input(
        checked: checked, disabled: disabled, name: name, required: required, type: .checkbox,
        value: value, id: id, class: [Kit.checkboxInput] + `class`, aria: aria, hx: hx,
        fileID: fileID, line: line),
      Span(
        class: [Kit.checkboxBox], aria: ARIA(hidden: true, fileID: fileID, line: line),
        children: [
          Lucide.check(fileID: fileID, line: line), Lucide.minus(fileID: fileID, line: line),
        ], fileID: fileID, line: line),
    ]
    return [
      Label(
        class: [Kit.checkbox], children: box + [label].compactMap { $0 }, fileID: fileID,
        line: line),
      refused,
    ]
  }
}
