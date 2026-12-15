import CiderKit
public import TypedHTML

public struct ConsoleButton: PhrasingPart {
  public let content: [any Phrasing]

  public init(
    label: Words, action: Action, icon: SVG? = nil, variant: Variant? = nil,
    size: Size? = nil, destructive: Bool = false, id: ID? = nil, class: [Class] = [],
    aria: ARIA? = nil, hx: Hx? = nil, scriptData: [ScriptData] = [],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    content = Self.content(
      label: label, action: action, icon: icon, variant: variant, size: size,
      destructive: destructive, id: id, class: `class`, aria: aria, hx: hx, confirm: nil,
      scriptData: scriptData,
      site: CallSite(fileID: fileID, line: line))
  }

  /// Decision 125; a nil `confirm` asks nothing.
  public init(
    label: Words, action: Action, icon: SVG? = nil, variant: Variant? = nil,
    size: Size? = nil, destructive: Bool = false, id: ID? = nil, class: [Class] = [],
    aria: ARIA? = nil, hx: Hx, confirm: ConsoleConfirm?, scriptData: [ScriptData] = [],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    content = Self.content(
      label: label, action: action, icon: icon, variant: variant, size: size,
      destructive: destructive, id: id, class: `class`, aria: aria,
      hx: confirm?.asking(hx, fileID: fileID, line: line) ?? hx, confirm: confirm,
      scriptData: scriptData,
      site: CallSite(fileID: fileID, line: line))
  }

  public init(
    action: Action, icon: SVG? = nil, variant: Variant? = nil, size: Size? = nil,
    destructive: Bool = false, id: ID, class: [Class] = [], aria: ARIA? = nil, hx: Hx? = nil,
    scriptData: [ScriptData] = [], fileID: StaticString = #fileID, line: UInt = #line
  ) {
    content = Self.content(
      label: nil, action: action, icon: icon, variant: variant, size: size,
      destructive: destructive, id: id, class: `class`, aria: aria, hx: hx, confirm: nil,
      scriptData: scriptData,
      site: CallSite(fileID: fileID, line: line))
  }

  public init(
    action: Action, icon: SVG? = nil, variant: Variant? = nil, size: Size? = nil,
    destructive: Bool = false, id: ID, class: [Class] = [], aria: ARIA? = nil, hx: Hx,
    confirm: ConsoleConfirm?, scriptData: [ScriptData] = [], fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    content = Self.content(
      label: nil, action: action, icon: icon, variant: variant, size: size,
      destructive: destructive, id: id, class: `class`, aria: aria,
      hx: confirm?.asking(hx, fileID: fileID, line: line) ?? hx, confirm: confirm,
      scriptData: scriptData,
      site: CallSite(fileID: fileID, line: line))
  }

  /// A button another part writes, its words refused under that part's `parameter` (decision 135).
  init(label: Words, named parameter: StaticString, action: Action, site: CallSite) {
    content = Self.content(
      label: label, action: action, icon: nil, variant: nil, size: nil, destructive: false,
      id: nil, class: [], aria: nil, hx: nil, confirm: nil, scriptData: [], site: site,
      labelParameter: parameter)
  }

  /// The confirm dialog's ok button: no words and hidden until the kit's script gives it the asking
  /// element's action, so the dialog never shows a nameless button (decision 135).
  init(scriptNamedSubmit value: String, id: ID, site: CallSite) {
    content = Self.content(
      label: nil, action: .submit(value: value), icon: nil, variant: .filled, size: nil,
      destructive: false, id: id, class: [], aria: nil, hx: nil, confirm: nil, scriptData: [],
      site: site, hidden: true)
  }

  private static func content(
    label: Words?, action: Action, icon: SVG?, variant: Variant?, size: Size?,
    destructive: Bool, id: ID?, class: [Class], aria: ARIA?, hx: Hx?, confirm: ConsoleConfirm?,
    scriptData: [ScriptData], site: CallSite, labelParameter: StaticString = "ConsoleButton label",
    hidden: Bool = false
  ) -> [any Phrasing] {
    let label = label?.named(labelParameter, at: site)
    let id = id?.named("ConsoleButton id", at: site)
    var refused: [KitRefusal] = []
    let `class` = site.pageClasses(`class`, named: "ConsoleButton class", refusing: &refused)
    let (fileID, line) = (site.fileID, site.line)
    let children = ([icon, label] as [(any Phrasing)?]).compactMap { $0 }
    var dataset: [DataAttribute] = []
    if destructive {
      dataset.append(
        DataAttribute(name: OwnData.color, value: OwnData.destructive, fileID: fileID, line: line))
    }
    if let variant {
      dataset.append(
        DataAttribute(name: OwnData.variant, value: variant.value, fileID: fileID, line: line))
    }
    if let size {
      dataset.append(
        DataAttribute(name: OwnData.size, value: size.value, fileID: fileID, line: line))
    }
    dataset += (confirm?.attributes ?? []) + scriptData.compactMap(\.attribute)
    refused += scriptData.flatMap(\.refused)
    let classes = [Kit.button] + `class`
    switch action {
    case .link(let href):
      return [
        A(
          href: href, id: id, class: classes, aria: aria, hx: hx, dataset: dataset,
          children: children, fileID: fileID, line: line),
        refused,
      ]
    case .button(let disabled):
      return [
        Button(
          disabled: disabled, type: .button, id: id, class: classes, aria: aria, hx: hx,
          dataset: dataset, children: children, fileID: fileID, line: line),
        refused,
      ]
    case .submit(let disabled, let value):
      return [
        Button(
          disabled: disabled, type: .submit, value: value, id: id, class: classes,
          hidden: hidden, aria: aria, hx: hx, dataset: dataset, children: children, fileID: fileID,
          line: line),
        refused,
      ]
    case .command(let command, let target, let disabled):
      return [
        Button(
          command: command, commandfor: target.named("ConsoleButton .command(for:)", at: site),
          disabled: disabled, type: .button, id: id,
          class: classes, aria: aria, hx: hx, dataset: dataset, children: children,
          fileID: fileID, line: line),
        refused,
      ]
    }
  }

  public enum Action: Sendable {
    case link(URLValue)
    case button(disabled: Bool = false)
    case submit(disabled: Bool = false, value: String? = nil)
    case command(ButtonCommand, for: ID, disabled: Bool = false)
  }

  public enum Variant: Sendable, CaseIterable {
    case filled
    case plain

    var value: String {
      switch self {
      case .filled: "filled"
      case .plain: "plain"
      }
    }
  }

  public enum Size: Sendable, CaseIterable {
    case small
    case large

    var value: String {
      switch self {
      case .small: "sm"
      case .large: "lg"
      }
    }
  }

  package enum OwnData {
    package static let color: StaticString = "color"
    /// `color`'s value on a destructive button, which a destructive confirm's action takes (decision 135).
    package static let destructive = "error"
    static let variant: StaticString = "variant"
    static let size: StaticString = "size"
    static let setters = [
      color.description: "destructive:", variant.description: "variant:", size.description: "size:",
      ConsoleConfirm.action.description: "confirm:", ConsoleConfirm.detail.description: "confirm:",
      ConsoleConfirm.color.description: "confirm:",
    ]
  }

  public struct ScriptData: Sendable {
    let attribute: DataAttribute?
    let refused: [KitRefusal]

    public init(
      name: StaticString, value: String, fileID: StaticString = #fileID, line: UInt = #line
    ) {
      var refused: [KitRefusal] = []
      attribute = CallSite(fileID: fileID, line: line).scriptData(
        name: name, value: value, typeName: "ConsoleButton.ScriptData", owner: "the button",
        setters: OwnData.setters, refusing: &refused)
      self.refused = refused
    }
  }
}
