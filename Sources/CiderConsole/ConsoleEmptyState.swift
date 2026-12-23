import CiderIcons
import CiderKit
public import TypedHTML

public struct ConsoleEmptyState: FlowPart {
  public let content: [any Flow]

  public init(
    size: Size, title: Words, detail: Words? = nil, fileID: StaticString = #fileID,
    line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let title = title.named("ConsoleEmptyState title", at: site)
    var refused: [KitRefusal] = []
    let detail = site.optionalLine(detail, named: "ConsoleEmptyState detail", refusing: &refused)
    var inside: [any Flow] = []
    if size == .large {
      inside.append(Lucide.inbox(class: [Kit.emptyStateIcon], fileID: fileID, line: line))
    }
    inside.append(P(class: [Kit.emptyStateTitle], children: [title], fileID: fileID, line: line))
    inside += site.optionalP(Kit.emptyStateDetail, words: detail)
    content = [
      Div(
        class: [Kit.emptyState],
        dataset: [DataAttribute(name: "size", value: size.value, fileID: fileID, line: line)],
        children: inside, fileID: fileID, line: line),
      refused,
    ]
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
}
