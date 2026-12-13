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

/// Decision 135.
@Test func theConfirmScriptIsWhatTheGeneratorWritesNow() throws {
  let js = try repositoryFile(ConfirmScript.distPath)
  let isFresh = try repositoryFile(ConfirmScript.generatedPath) == ConfirmScript.source(js: js)
  #expect(
    isFresh,
    "\(ConfirmScript.generatedPath) is not \(ConfirmScript.distPath): run swift run generate")
}

/// Decision 135: the script finds what the dialog writes by the names the dialog writes them with.
@Test func theConfirmScriptReadsEachNameTheDialogAndTheConfirmWrite() {
  let html = ConsoleConfirmDialog(cancel: "Cancel").content.map { $0.render().html }.joined()
  let names = [
    Kit.confirm, Kit.confirm + ConsoleDialog.titleSuffix, Kit.confirmDetail, Kit.confirmAction,
  ]
  for name in names {
    #expect(html.contains(#"id="\#(name)""#), "the dialog writes no \(name)")
    #expect(ConsoleConfirmDialog.script.contains(#""\#(name)""#), "the script reads no \(name)")
  }
  #expect(html.contains(#"value="\#(ConsoleConfirmDialog.confirmed)""#))
  let asking = ConsoleButton(
    label: "Delete", action: .button(), hx: Hx(request: .post("/d")),
    confirm: ConsoleConfirm(
      question: "Delete?", action: "Delete", detail: "Gone.", destructive: true)
  ).render().html
  for name in [ConsoleConfirm.action, ConsoleConfirm.detail, ConsoleConfirm.color] {
    #expect(asking.contains("data-\(name)="), "the button writes no data-\(name)")
    #expect(ConsoleConfirmDialog.script.contains(#""data-\#(name)""#))
  }
}
