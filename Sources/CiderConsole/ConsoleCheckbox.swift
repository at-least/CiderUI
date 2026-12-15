import CiderIcons
import CiderKit
public import TypedHTML

public struct ConsoleCheckbox: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    label: String, name: FormName, value: String? = nil, checked: Bool = false,
    disabled: Bool = false, required: Bool = false, id: ID? = nil, class: [Class] = [],
    aria: ARIA? = nil, hx: Hx? = nil, fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let name = name.named("ConsoleCheckbox name", at: site)
    let id = id?.named("ConsoleCheckbox id", at: site)
    var refused: [KitRefusal] = []
    let `class` = site.pageClasses(`class`, named: "ConsoleCheckbox class", refusing: &refused)
    content = [
      Label(
        class: [Kit.checkbox],
        children: [
          Input(
            checked: checked, disabled: disabled, name: name, required: required, type: .checkbox,
            value: value, id: id, class: [Kit.checkboxInput] + `class`, aria: aria, hx: hx,
            fileID: fileID, line: line),
          Span(
            class: [Kit.checkboxBox], aria: ARIA(hidden: true, fileID: fileID, line: line),
            children: [
              Lucide.check(fileID: fileID, line: line), Lucide.minus(fileID: fileID, line: line),
            ], fileID: fileID, line: line),
          label,
        ], fileID: fileID, line: line),
      refused,
    ]
  }
}
