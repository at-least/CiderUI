import CiderIcons
import CiderKit
public import TypedHTML

public struct ConsoleBanner: FlowPart {
  public let content: [any Flow]

  public init(
    color: ConsoleColor, title: Words? = nil, body: [any Flow] = [], actions: [ConsoleButton] = [],
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    var refused: [KitRefusal] = []
    let title = site.optionalLine(title, named: "ConsoleBanner title", refusing: &refused)
    guard title != nil || !body.isEmpty || !actions.isEmpty else {
      content = [refused]
      return
    }
    var words = site.optionalP(Kit.bannerTitle, words: title)
    if !body.isEmpty {
      words.append(Div(class: [Kit.bannerBody], children: body, fileID: fileID, line: line))
    }
    if !actions.isEmpty {
      words.append(P(class: [Kit.bannerActions], children: actions, fileID: fileID, line: line))
    }
    let icon: Lucide.Icon =
      switch color {
      case .info: Lucide.info
      case .success: Lucide.circleCheck
      case .warning: Lucide.triangleAlert
      case .error: Lucide.circleAlert
      }
    content = [
      Div(
        class: [Kit.banner], role: color == .error ? .alert : .status,
        dataset: [DataAttribute(name: "color", value: color.value, fileID: fileID, line: line)],
        children: [
          icon([Kit.bannerIcon], fileID, line), Div(children: words, fileID: fileID, line: line),
        ], fileID: fileID, line: line),
      refused,
    ]
  }
}
