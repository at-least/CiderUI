import CiderKit
import TypedHTML

/// A request the page asks before through its one confirm dialog (decision 125): the question, which the asking
/// element's `Hx` carries as htmx's `hx-confirm` (htmx raises `htmx:confirm` with it, which the page's script answers
/// with its dialog, and asks through the browser's `confirm()` where the script is not loaded), and what the dialog
/// reads from that element: the go-ahead button's words, the detail under the question, and whether the go-ahead
/// destroys. `ConsoleButton(hx:confirm:)` writes both; any other element that asks (a `Form`) takes
/// `hx: confirm.hx(Hx(request: …))` and `dataset: confirm.dataset`.
public struct ConsoleConfirm: Sendable {
  let question: Words

  /// `data-confirm-action`, `data-confirm-detail` where there is a detail, `data-confirm-color="error"` where it
  /// destroys.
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

  /// The request `hx` with the question as its `hx-confirm`, every other attribute kept; an `hx` that already asks
  /// traps on the line given (TypedHTML decision 51).
  public func hx(_ hx: Hx, fileID: StaticString = #fileID, line: UInt = #line) -> Hx {
    hx.confirming(question, fileID: fileID, line: line)
  }

  static let action: StaticString = "confirm-action"
  static let detail: StaticString = "confirm-detail"
  static let color: StaticString = "confirm-color"
}
