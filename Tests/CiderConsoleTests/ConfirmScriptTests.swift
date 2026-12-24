import Foundation
import Repository
import Testing
import TypedHTML

@testable import CiderConsole
@testable import examples
@testable import generate

/// Decision 135: the script's one source is `ConsoleConfirmDialog.script`, its names read from `Kit`.
@Test func theConfirmScriptFileIsWhatExamplesWritesNow() throws {
  #expect(confirmScript.path == ConfirmScript.distPath)
  let isFresh = try repositoryFile(ConfirmScript.distPath) == ConsoleConfirmDialog.script
  #expect(
    isFresh, "\(ConfirmScript.distPath) is not ConsoleConfirmDialog.script: run npm run generate")
}

/// Decision 135: the script finds what the dialog writes by the names the dialog writes them with.
@Test func theConfirmScriptReadsEachNameTheDialogAndTheConfirmWrite() {
  let html = ConsoleConfirmDialog(cancel: "Cancel").markup.map { $0.render().html }.joined()
  let script = ConsoleConfirmDialog.script
  // each selector's element, once in the dialog's markup, so the script finds it and no other
  let selected: [(selector: String, written: Regex<Substring>)] = [
    (
      "dialog[data-\(ConsoleConfirmDialog.mark)]",
      Regex(verbatim: #" data-\#(ConsoleConfirmDialog.mark)="true""#)
    ),
    (
      ConsoleConfirmDialog.titleSelector, Regex(verbatim: #" class="\#(Kit.dialogTitle.name)""#)
    ),
    (ConsoleConfirmDialog.detailSelector, #/<p[\s>]/#),
    (
      ConsoleConfirmDialog.actionSelector,
      Regex(verbatim: #" value="\#(ConsoleConfirmDialog.confirmed)""#)
    ),
  ]
  for (selector, written) in selected {
    #expect(script.contains(#".querySelector("\#(selector)")"#), "the script reads no \(selector)")
    let found = html.matches(of: written).count
    #expect(
      found == 1,
      "wanted once in the dialog: what the script's \(selector) finds, found \(found) in \(html)")
  }
  #expect(!script.contains("getElementById"), "an id is the page's too, made at run time")
  let asking = ConsoleButton(
    label: "Delete", action: .button(), hx: Hx(request: .post("/d")),
    confirm: ConsoleConfirm(
      question: "Delete?", action: "Delete", detail: "Gone.", destructive: true)
  ).render().html
  for name in [ConsoleConfirm.action, ConsoleConfirm.detail, ConsoleConfirm.color] {
    #expect(asking.contains("data-\(name)="), "the button writes no data-\(name)")
    #expect(script.contains(#""data-\#(name)""#))
  }
}
