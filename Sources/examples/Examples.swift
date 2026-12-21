import CiderConsole
import Foundation
import Repository
import TypedHTML

@main
enum WriteExamples {
  static func main() throws {
    let arguments = CommandLine.arguments.dropFirst()
    guard arguments.count <= 1 else {
      FileHandle.standardError.write(Data("usage: swift run examples [<directory>]\n".utf8))
      exit(2)
    }
    let directory = arguments.first.map { URL(fileURLWithPath: $0) } ?? repositoryRoot
    // Every example is made before any is written, so a throw leaves the directory as it was.
    let markups =
      try everyExample.map { (path: $0.path, text: try $0.markup()) } + [confirmScript]
    // A file that holds its text already is left as it is, so its stat stays the index's: SwiftPM's `git status`, run
    // by every later build's manifest load, then opens none of them, and a step after this one reads no example.
    var written = 0
    for markup in markups {
      let file = directory.appending(path: markup.path)
      if (try? String(contentsOf: file, encoding: .utf8)) == markup.text { continue }
      try FileManager.default.createDirectory(
        at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
      try markup.text.write(to: file, atomically: true, encoding: .utf8)
      written += 1
    }
    print(
      "wrote \(written) of \(markups.count) files, the \(everyExample.count) examples under \(directory.path)/components/ and \(confirmScript.path); each other one held its text already"
    )
  }
}

/// Decision 135: the console's confirm script, which `swift run generate` serves and the browser test loads.
let confirmScript = (path: "dist/console-confirm.js", text: ConsoleConfirmDialog.script)

let everyExample = siteExamples + consoleExamples

/// Each data-* value an example writes on a `cui-` class, as `<class> <attribute>=<value>`: a part's case no example
/// writes is read by no browser test, so a rule it lacks goes unseen.
func dataValuesTheExamplesWrite() throws -> Set<String> {
  var written: Set<String> = []
  for example in everyExample {
    for tag in try example.markup().matches(of: /<[a-z][^>]*>/) {
      let classes =
        tag.output.firstMatch(of: /\sclass="([^"]*)"/)?.output.1.split(separator: " ") ?? []
      for attribute in tag.output.matches(of: /\s(data-[a-z-]+)="([^"]*)"/) {
        for name in classes where name.hasPrefix("cui-") {
          written.insert("\(name) \(attribute.output.1)=\(attribute.output.2)")
        }
      }
    }
  }
  return written
}

/// Decision 47: no Swift part writes the Zola theme's footer directory.
let handWritten: Set = ["components/site/global-footer/examples/directory.html"]

struct Example: Sendable, CustomStringConvertible {
  let path: String
  let nodes: @Sendable () throws -> [any Flow]

  init(site part: String, id: String, nodes: @escaping @Sendable () throws -> [any Flow]) {
    path = "components/site/\(part)/examples/\(id).html"
    self.nodes = nodes
  }

  init(console part: String, id: String, nodes: @escaping @Sendable () throws -> [any Flow]) {
    path = "components/console/console-\(part)/examples/\(id).html"
    self.nodes = nodes
  }

  var description: String {
    path
  }

  /// The file's text: each node's markup on its own line, so the space between two inline nodes is kept.
  func markup() throws -> String {
    try nodes().map { $0.render().html + "\n" }.joined()
  }
}

/// Nodes checked by TypedHTML's page check as the fragment of a page an example is (TypedHTML decision 33).
struct Fragment: FlowPart {
  let content: [any Flow]

  init(_ content: [any Flow]) {
    self.content = content
  }
}
