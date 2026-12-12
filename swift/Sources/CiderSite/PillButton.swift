import CiderKit
import TypedHTML

public struct PillButton: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    label: Words, action: Action, icon: SVG? = nil, variant: Variant? = nil,
    size: Size? = nil, fullWidth: Bool = false, id: ID? = nil, class: [Class] = [],
    aria: ARIA? = nil, hx: Hx? = nil, scriptData: [ScriptData] = [],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    site.check(label, named: "PillButton label")
    site.check(id, named: "PillButton id")
    site.requirePageClasses(`class`, named: "PillButton class")
    let children: [any Phrasing] = (icon.map { [$0] } ?? []) + [label]
    var dataset: [DataAttribute] = []
    if let size {
      dataset.append(
        DataAttribute(name: OwnData.size, value: size.value, fileID: fileID, line: line))
    }
    if let variant {
      dataset.append(
        DataAttribute(name: OwnData.variant, value: variant.value, fileID: fileID, line: line))
    }
    dataset += scriptData.map(\.attribute)
    let classes = (fullWidth ? [Kit.btn, Kit.btnFullWidth] : [Kit.btn]) + `class`
    switch action {
    case .link(let href):
      site.requireURL(href, named: "PillButton action's URL")
      content = [
        A(
          href: href, id: id, class: classes, aria: aria, hx: hx, dataset: dataset,
          children: children, fileID: fileID, line: line)
      ]
    case .button(let disabled), .submit(let disabled):
      content = [
        Button(
          disabled: disabled, type: action.buttonType, id: id, class: classes, aria: aria, hx: hx,
          dataset: dataset, children: children, fileID: fileID, line: line)
      ]
    }
  }

  public enum Action: Sendable {
    case link(URLValue)
    case button(disabled: Bool = false)
    case submit(disabled: Bool = false)

    var buttonType: ButtonType {
      if case .submit = self { .submit } else { .button }
    }
  }

  public enum Variant: Sendable {
    case secondary
    case secondaryNeutral

    var value: String {
      switch self {
      case .secondary: "secondary"
      case .secondaryNeutral: "secondary-neutral"
      }
    }
  }

  public enum Size: Sendable {
    case large

    var value: String {
      switch self {
      case .large: "lg"
      }
    }
  }

  enum OwnData {
    static let size: StaticString = "size"
    static let variant: StaticString = "variant"
    static let setters = [size.description: "size:", variant.description: "variant:"]
  }

  public struct ScriptData: Sendable {
    let attribute: DataAttribute

    public init(
      name: StaticString, value: String, fileID: StaticString = #fileID, line: UInt = #line
    ) {
      attribute = CallSite(fileID: fileID, line: line).scriptData(
        name: name, value: value, typeName: "PillButton.ScriptData", owner: "the pill",
        setters: OwnData.setters)
    }
  }
}
