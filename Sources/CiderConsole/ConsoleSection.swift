import CiderKit
public import TypedHTML

public struct ConsoleSection: FlowPart {
  public let content: [any Flow]
  /// `package` for the example that shows it alone (decision 78).
  package let header: ConsoleHeader

  public init(
    title: Words, detail: Words? = nil, children: [any Flow], fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let title = title.named("ConsoleSection title", at: site)
    var refused: [KitRefusal] = []
    let detail = site.optionalLine(detail, named: "ConsoleSection detail", refusing: &refused)
    let heading = H2(
      class: [ConsoleTypeStyle.h4Emph.class], children: [title], fileID: fileID, line: line)
    header = ConsoleHeader(heading: [heading], detail: detail, at: site)
    content = [
      Section(
        class: [Kit.section], children: [header.element] + children, fileID: fileID, line: line),
      refused,
    ]
  }
}
