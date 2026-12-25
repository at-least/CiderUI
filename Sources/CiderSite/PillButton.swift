import CiderKit
public import TypedHTML

public struct PillButton: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    label: Words, action: Action, icon: SVG? = nil, variant: Variant? = nil,
    size: Size? = nil, fullWidth: Bool = false, id: ID? = nil, class: [Class] = [],
    aria: ARIA? = nil, hx: Hx? = nil, scriptData: [ScriptData] = [],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    var refused: [KitRefusal] = []
    let label = label.named("PillButton label", at: site)
    let id = id?.named("PillButton id", at: site)
    let `class` = `class`.map { $0.named("PillButton class", at: site) }
    let hx = hx?.named("PillButton hx", at: site)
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
    dataset += scriptData.compactMap(\.attribute)
    refused += scriptData.flatMap(\.refused)
    let classes =
      (fullWidth ? [Kit.pillButton, Kit.pillButtonFullWidth] : [Kit.pillButton]) + `class`
    switch action {
    case .link(let href):
      let href = site.linkTarget(href, named: "PillButton action's URL", refusing: &refused)
      content = [
        A(
          href: href, id: id, class: classes, aria: aria, hx: hx, dataset: dataset,
          children: children, fileID: fileID, line: line),
        refused,
      ]
    case .button(let disabled), .submit(let disabled):
      content = [
        Button(
          disabled: disabled, type: action.buttonType, id: id, class: classes, aria: aria, hx: hx,
          dataset: dataset, children: children, fileID: fileID, line: line),
        refused,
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

  public enum Variant: Sendable, CaseIterable {
    case secondary
    case secondaryNeutral

    var value: String {
      switch self {
      case .secondary: "secondary"
      case .secondaryNeutral: "secondary-neutral"
      }
    }
  }

  public enum Size: Sendable, CaseIterable {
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
    let attribute: DataAttribute?
    let refused: [KitRefusal]

    public init(
      name: StaticString, value: String, fileID: StaticString = #fileID, line: UInt = #line
    ) {
      var refused: [KitRefusal] = []
      attribute = CallSite(fileID: fileID, line: line).scriptData(
        name: name, value: value, typeName: "PillButton.ScriptData", owner: "the pill",
        setters: OwnData.setters, refusing: &refused)
      self.refused = refused
    }
  }
}
