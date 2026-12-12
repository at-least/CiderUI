import CiderKit
import TypedHTML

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

  /// A button that asks before its request: `hx` with the confirm's question as its `hx-confirm`, and the confirm's
  /// data after the button's own (decision 125).
  public init(
    label: Words, action: Action, icon: SVG? = nil, variant: Variant? = nil,
    size: Size? = nil, destructive: Bool = false, id: ID? = nil, class: [Class] = [],
    aria: ARIA? = nil, hx: Hx, confirm: ConsoleConfirm, scriptData: [ScriptData] = [],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    content = Self.content(
      label: label, action: action, icon: icon, variant: variant, size: size,
      destructive: destructive, id: id, class: `class`, aria: aria,
      hx: confirm.hx(hx, fileID: fileID, line: line), confirm: confirm,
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

  /// The button of no words that asks before its request, as the one with a label.
  public init(
    action: Action, icon: SVG? = nil, variant: Variant? = nil, size: Size? = nil,
    destructive: Bool = false, id: ID, class: [Class] = [], aria: ARIA? = nil, hx: Hx,
    confirm: ConsoleConfirm, scriptData: [ScriptData] = [], fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    content = Self.content(
      label: nil, action: action, icon: icon, variant: variant, size: size,
      destructive: destructive, id: id, class: `class`, aria: aria,
      hx: confirm.hx(hx, fileID: fileID, line: line), confirm: confirm,
      scriptData: scriptData,
      site: CallSite(fileID: fileID, line: line))
  }

  private static func content(
    label: Words?, action: Action, icon: SVG?, variant: Variant?, size: Size?,
    destructive: Bool, id: ID?, class: [Class], aria: ARIA?, hx: Hx?, confirm: ConsoleConfirm?,
    scriptData: [ScriptData], site: CallSite
  ) -> [any Phrasing] {
    site.check(label, named: "ConsoleButton label")
    site.check(id, named: "ConsoleButton id")
    if case .command(let command, let target, _) = action {
      site.check(target, named: "ConsoleButton .command(for:)")
      if case .custom(let name) = command {
        site.require(
          name.hasPrefix("--"),
          "ConsoleButton .custom(\"\(name)\"): a custom command starts with \"--\" (HTML's button element): write .custom(\"--\(name)\")"
        )
      }
    }
    site.requirePageClasses(`class`, named: "ConsoleButton class")
    let (fileID, line) = (site.fileID, site.line)
    let children = ([icon, label] as [(any Phrasing)?]).compactMap { $0 }
    var dataset: [DataAttribute] = []
    if destructive {
      dataset.append(DataAttribute(name: OwnData.color, value: "error", fileID: fileID, line: line))
    }
    if let variant {
      dataset.append(
        DataAttribute(name: OwnData.variant, value: variant.value, fileID: fileID, line: line))
    }
    if let size {
      dataset.append(
        DataAttribute(name: OwnData.size, value: size.value, fileID: fileID, line: line))
    }
    dataset += (confirm?.dataset ?? []) + scriptData.map(\.attribute)
    let classes = [Kit.btn] + `class`
    switch action {
    case .link(let href):
      return [
        A(
          href: href, id: id, class: classes, aria: aria, hx: hx, dataset: dataset,
          children: children, fileID: fileID, line: line)
      ]
    case .button(let disabled):
      return [
        Button(
          disabled: disabled, type: .button, id: id, class: classes, aria: aria, hx: hx,
          dataset: dataset, children: children, fileID: fileID, line: line)
      ]
    case .submit(let disabled, let value):
      return [
        Button(
          disabled: disabled, type: .submit, value: value, id: id, class: classes, aria: aria,
          hx: hx, dataset: dataset, children: children, fileID: fileID, line: line)
      ]
    case .command(let command, let target, let disabled):
      return [
        Button(
          command: command.keyword, commandfor: target, disabled: disabled, type: .button, id: id,
          class: classes, aria: aria, hx: hx, dataset: dataset, children: children,
          fileID: fileID, line: line)
      ]
    }
  }

  public enum Action: Sendable {
    case link(URLValue)
    case button(disabled: Bool = false)
    case submit(disabled: Bool = false, value: String? = nil)
    case command(Command, for: ID, disabled: Bool = false)
  }

  /// HTML's `command` keywords a dialog takes, and a custom one, which only sends the target its `command` event for
  /// the page's script. The popover keywords come with a part that writes a popover.
  public enum Command: Sendable {
    case showModal
    case close
    case requestClose
    /// Starts with `--`, or traps where the button is written.
    case custom(String)

    var keyword: String {
      switch self {
      case .showModal: "show-modal"
      case .close: "close"
      case .requestClose: "request-close"
      case .custom(let name): name
      }
    }
  }

  public enum Variant: Sendable {
    case filled
    case plain

    var value: String {
      switch self {
      case .filled: "filled"
      case .plain: "plain"
      }
    }
  }

  public enum Size: Sendable {
    case small
    case large

    var value: String {
      switch self {
      case .small: "sm"
      case .large: "lg"
      }
    }
  }

  enum OwnData {
    static let color: StaticString = "color"
    static let variant: StaticString = "variant"
    static let size: StaticString = "size"
    /// Each name, and the parameter that writes it.
    static let setters = [
      color.description: "destructive:", variant.description: "variant:", size.description: "size:",
      ConsoleConfirm.action.description: "confirm:", ConsoleConfirm.detail.description: "confirm:",
      ConsoleConfirm.color.description: "confirm:",
    ]
  }

  /// A name the button writes itself traps whether it writes it this time or not, as a page's would draw the button.
  public struct ScriptData: Sendable {
    let attribute: DataAttribute

    public init(
      name: StaticString, value: String, fileID: StaticString = #fileID, line: UInt = #line
    ) {
      attribute = CallSite(fileID: fileID, line: line).scriptData(
        name: name, value: value, typeName: "ConsoleButton.ScriptData", owner: "the button",
        setters: OwnData.setters)
    }
  }
}
