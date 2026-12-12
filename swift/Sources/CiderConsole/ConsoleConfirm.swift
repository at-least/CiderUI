import CiderKit
import TypedHTML

/// Decision 125. An element that asks other than `ConsoleButton(hx:confirm:)` (a `Form`) takes both
/// `hx: confirm.hx(Hx(request: …))` and `dataset: confirm.dataset`: the page's dialog reads the dataset.
public struct ConsoleConfirm: Sendable {
  let question: Words

  public let dataset: [DataAttribute]

  public init(
    question: Words, action: Words, detail: Words? = nil, destructive: Bool = false,
    fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    site.check(question, named: "ConsoleConfirm question")
    site.check(action, named: "ConsoleConfirm action")
    site.check(detail, named: "ConsoleConfirm detail")
    var dataset = [DataAttribute(name: Self.action, value: action, fileID: fileID, line: line)]
    if let detail {
      dataset.append(DataAttribute(name: Self.detail, value: detail, fileID: fileID, line: line))
    }
    if destructive {
      dataset.append(DataAttribute(name: Self.color, value: "error", fileID: fileID, line: line))
    }
    self.question = question
    self.dataset = dataset
  }

  public func hx(_ hx: Hx, fileID: StaticString = #fileID, line: UInt = #line) -> Hx {
    hx.confirming(question, fileID: fileID, line: line)
  }

  static let action: StaticString = "confirm-action"
  static let detail: StaticString = "confirm-detail"
  static let color: StaticString = "confirm-color"
}
