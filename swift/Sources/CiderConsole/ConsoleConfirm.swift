import CiderKit
public import TypedHTML

/// Decision 125: `ConsoleButton(hx:confirm:)` and `ConsoleForm(hx:confirm:children:)` take it.
public struct ConsoleConfirm: Sendable {
  let question: Words
  let attributes: [DataAttribute]

  public init(
    question: Words, action: Words, detail: Words? = nil, destructive: Bool = false,
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let question = question.named("ConsoleConfirm question", at: site)
    let action = action.named("ConsoleConfirm action", at: site)
    let detail = detail?.named("ConsoleConfirm detail", at: site)
    var attributes = [DataAttribute(name: Self.action, value: action, fileID: fileID, line: line)]
    if let detail {
      attributes.append(DataAttribute(name: Self.detail, value: detail, fileID: fileID, line: line))
    }
    if destructive {
      attributes.append(
        DataAttribute(
          name: Self.color, value: "\(ConsoleButton.OwnData.destructive)", fileID: fileID,
          line: line))
    }
    self.question = question
    self.attributes = attributes
  }

  func asking(_ hx: Hx, fileID: StaticString, line: UInt) -> Hx {
    hx.confirming(question, fileID: fileID, line: line)
  }

  package static let action: StaticString = "confirm-action"
  package static let detail: StaticString = "confirm-detail"
  package static let color: StaticString = "confirm-color"
}
