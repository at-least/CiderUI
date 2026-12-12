import CiderKit
import TypedHTML

/// Decision 125: `ConsoleButton(hx:confirm:)` and `ConsoleForm(hx:confirm:children:)` take it.
public struct ConsoleConfirm: Sendable {
  let question: Words
  /// The `data-confirm-*` the page's dialog reads.
  let attributes: [DataAttribute]

  public init(
    question: Words, action: Words, detail: Words? = nil, destructive: Bool = false,
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    site.check(question, named: "ConsoleConfirm question")
    site.check(action, named: "ConsoleConfirm action")
    site.check(detail, named: "ConsoleConfirm detail")
    var attributes = [DataAttribute(name: Self.action, value: action, fileID: fileID, line: line)]
    if let detail {
      attributes.append(DataAttribute(name: Self.detail, value: detail, fileID: fileID, line: line))
    }
    if destructive {
      attributes.append(DataAttribute(name: Self.color, value: "error", fileID: fileID, line: line))
    }
    self.question = question
    self.attributes = attributes
  }

  func asking(_ hx: Hx, fileID: StaticString, line: UInt) -> Hx {
    hx.confirming(question, fileID: fileID, line: line)
  }

  static let action: StaticString = "confirm-action"
  static let detail: StaticString = "confirm-detail"
  static let color: StaticString = "confirm-color"
}
