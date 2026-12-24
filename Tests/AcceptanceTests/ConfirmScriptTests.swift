import CiderConsole
import Foundation
import Testing
import TypedHTML

/// Decision 135.
@Test func aPageWithTheConfirmDialogWritesItAndLoadsTheKitsScript() throws {
  let html = ConsolePage(
    lang: "en", content: ConsoleContent(title: "Jobs"),
    confirmDialog: ConsoleConfirmDialog(cancel: "Cancel")
  ).document.render().html
  let path = try #require(ConsoleConfirmScript.servedFiles.first?.path)
  #expect(
    html.contains(#"<script src="\#(path)" defer></script></head>"#), "got: \(html)")
  #expect(
    html.contains(
      #"<dialog id="cui-console-confirm" class="cui-console-dialog" aria-describedby="cui-console-confirm-body" aria-labelledby="cui-console-confirm-title" data-confirm-dialog="true"><h2 id="cui-console-confirm-title" class="cui-console-dialog-title"></h2><div id="cui-console-confirm-body"><p id="cui-console-confirm-detail"></p></div><form method="dialog" class="cui-console-dialog-actions"><button type="submit" value="cancel" class="cui-console-button">Cancel</button><button type="submit" value="ok" id="cui-console-confirm-action" class="cui-console-button" hidden data-variant="filled"></button></form></dialog></body>"#
    ), "got: \(html)")
}

/// Decision 135.
@Test func aPageWithoutTheConfirmDialogLoadsNoScript() {
  let html = ConsolePage(lang: "en", content: ConsoleContent(title: "Jobs")).document.render().html
  #expect(!html.contains("<script"), "got: \(html)")
  #expect(!html.contains("<dialog"), "got: \(html)")
}

/// Decision 135: one file, named by its text's hash, as the stylesheets' are (decision 130).
@Test func theConfirmScriptIsServedAloneAtAHashedPath() throws {
  let paths = ConsoleConfirmScript.servedFiles.map(\.path)
  #expect(paths.count == 1)
  #expect(
    try #require(paths.first).wholeMatch(of: #//ciderui/console-confirm\.[0-9a-f]{16}\.js/#)
      != nil, "\(paths)")
}

private func scriptResponse(_ acceptEncoding: String?) throws -> (headers: [String], body: [UInt8])
{
  let file = try #require(ConsoleConfirmScript.servedFiles.first)
  let response = file.response(acceptEncoding)
  return (response.headers.map { "\($0.name): \($0.value)" }, response.body)
}

private let scriptHeaders = [
  "Content-Type: text/javascript; charset=utf-8",
  "Cache-Control: public, max-age=31536000, immutable", "Vary: Accept-Encoding",
]

private let distScript = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
  .appending(path: "../../dist/console-confirm.js").standardized

/// Decision 135: the plain body is the file the browser test loads.
@Test(arguments: [nil, "br", "gzip;q=0"])
func aRequestThatTakesNoGzipIsSentTheScriptPlain(_ acceptEncoding: String?) throws {
  let response = try scriptResponse(acceptEncoding)
  #expect(response.headers == scriptHeaders)
  let isDist = try Data(response.body) == Data(contentsOf: distScript)
  #expect(isDist, "the plain body is not dist/console-confirm.js")
}

/// Decision 135.
@Test(arguments: ["gzip", "br, gzip", "*"])
func aRequestThatTakesGzipIsSentTheScriptGzipped(_ acceptEncoding: String) throws {
  let response = try scriptResponse(acceptEncoding)
  #expect(response.headers == scriptHeaders + ["Content-Encoding: gzip"])
  let plain = try scriptResponse(nil).body
  #expect(try gunzipped(response.body) == plain)
}
