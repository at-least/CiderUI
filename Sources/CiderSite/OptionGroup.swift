import CiderKit
public import TypedHTML

public struct OptionGroup: FlowPart {
  public let content: [any Flow]

  public init(
    name: ID, value: String?, options: [Option], disabled: Bool = false,
    required: Bool = false, class: [Class] = [], hx: Hx? = nil, fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let name = name.named("OptionGroup name", at: site)
    let formName = FormName(name).named("OptionGroup name", at: site)
    let `class` = `class`.map { $0.named("OptionGroup class", at: site) }
    let hx = hx?.named("OptionGroup hx", at: site)
    // Decision 74: a value no option has checks none; of two options of one value, the first. By bytes, as a browser sends
    // them: Swift takes two spellings of an accent as equal, and sorts a run of combining marks in the square of its length
    // to tell.
    let checked = value.flatMap { value in
      options.firstIndex { $0.value.utf8.elementsEqual(value.utf8) }
    }
    let radios: [any Flow] = options.enumerated().map { place, option in
      // Named again at the radio, where an hx: with preserve: true stands beside it, and not at the label: of a name: that is
      // no ID, an extended id that has a name of its own says the refusal twice.
      let id = name.extended(by: "-\(place)", fileID: fileID, line: line)
      var title: [any Phrasing] = [option.title]
      if let detail = option.detail {
        title.append(
          Span(class: [Kit.optionGroupDetail], children: [detail], fileID: fileID, line: line))
      }
      return Div(
        class: [Kit.optionGroup],
        children: [
          Input(
            checked: place == checked, disabled: disabled, name: formName,
            required: required,
            type: .radio, value: option.value, id: id.named("OptionGroup name", at: site),
            class: [Kit.optionGroupInput] + `class`, hx: hx, fileID: fileID, line: line),
          Label(
            for: id, class: [Kit.optionGroupLabel],
            children: [
              Span(class: [Kit.optionGroupTitle], children: title, fileID: fileID, line: line)
            ], fileID: fileID, line: line),
        ], fileID: fileID, line: line)
    }
    // with no option, no input takes the name, form name, classes or hx to refuse them
    let unused: [any Flow] =
      options.isEmpty
      ? [KitRefusal(refusing: name), KitRefusal(refusing: formName)]
        + `class`.map { KitRefusal(refusing: $0) }
        + (hx.map { [KitRefusal(refusing: $0, fileID: fileID, line: line)] } ?? [])
      : []
    content = radios + unused
  }

  public struct Option: Sendable {
    let value: String
    let title: Words
    let detail: Words?

    public init(
      value: String, title: Words, detail: Words? = nil, fileID: StaticString = #fileID,
      line: UInt = #line
    ) {
      let site = CallSite(fileID: fileID, line: line)
      self.value = value
      self.title = title.named("OptionGroup.Option title", at: site)
      self.detail = detail?.named("OptionGroup.Option detail", at: site)
    }
  }
}
