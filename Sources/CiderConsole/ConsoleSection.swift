import CiderKit
public import TypedHTML

public struct ConsoleSection: FlowPart {
  public let content: [any Flow]

  public init(
    title: Words, detail: String? = nil, children: [any Flow], fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let title = title.named("ConsoleSection title", at: site)
    let heading = H2(
      class: [ConsoleTypeStyle.h4Emph.class], children: [title], fileID: fileID, line: line)
    content = [
      Section(
        class: [Kit.section],
        children: [ConsoleHeader(heading: [heading], detail: detail, at: site).element] + children,
        fileID: fileID, line: line)
    ]
  }
}
