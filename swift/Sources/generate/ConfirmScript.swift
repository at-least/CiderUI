/// Decision 135: the console's confirm script, which `swift run examples` writes to `distPath` from
/// `ConsoleConfirmDialog`, served as the stylesheets are (decision 130).
enum ConfirmScript {
  static let distPath = "dist/console-confirm.js"
  static let generatedPath = "swift/Sources/CiderConsole/ConsoleConfirmScript.generated.swift"

  /// The plain body is `ConsoleConfirmDialog.script` itself, so its names are read from `Kit` alone; the
  /// path's hash and the gzip are of the file, which a test holds to that text.
  static func source(js: String) -> String {
    servedTextSource(
      type: "ConsoleConfirmScript", from: distPath,
      doc:
        "Decision 135: `ConsolePage(confirmDialog:)` writes the tag that loads `path`, and a site's route sends each of `servedFiles`.",
      path: "static let path = \"/ciderui/console-confirm.\(fnv1a(js)).js\"",
      contentType: "text/javascript; charset=utf-8", text: js)
      + "  static let plain = Array(ConsoleConfirmDialog.script.utf8)\n}\n"
  }
}
