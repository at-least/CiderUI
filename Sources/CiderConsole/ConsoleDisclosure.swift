import CiderIcons
import CiderKit
public import TypedHTML

public struct ConsoleDisclosure: FlowPart {
  public let content: [any Flow]

  public init(
    title: Words, children: [any Flow], fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let title = title.named("ConsoleDisclosure title", at: CallSite(fileID: fileID, line: line))
    content = [
      Details(
        class: [Kit.disclosure],
        summary: Summary(
          class: [Kit.disclosureSummary],
          children: [
            Lucide.chevronRight(class: [Kit.disclosureChevron], fileID: fileID, line: line),
            title,
          ], fileID: fileID, line: line), children: children, fileID: fileID, line: line)
    ]
  }
}
