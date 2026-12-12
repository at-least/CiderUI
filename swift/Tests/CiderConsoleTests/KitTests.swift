import Foundation
import Repository
import Testing
import TypedHTML

@testable import CiderConsole
@testable import examples

@Test func theConsoleTypeLadderIsConsolePageCSS() throws {
  let css = try repositoryFile("components/console/console-page/console-page.css")
  let want = css.split(separator: "\n").compactMap { line -> String? in
    guard line.hasPrefix("@utility cui-") else { return nil }
    return String(line.dropFirst("@utility ".count).prefix { $0 != " " && $0 != "{" })
  }
  #expect(ConsoleTypeStyle.allCases.map(\.class.name) == want)
}

/// Decision 133: the sheet a console page links draws what the console writes, and no other class of the kit's.
@Test func theConsoleSheetsClassesAreTheClassesTheConsoleWrites() throws {
  let css = try repositoryFile("dist/console.css")
  let drawn = Set(css.matches(of: /\.(cui-[a-z0-9-]+)/).map { String($0.output.1) })
  let written = Set(
    (Kit.classes + ConsoleTypeStyle.allCases.map(\.class) + ConsoleScheme.allCases.map(\.class))
      .map(\.name))
  #expect(
    drawn.subtracting(written).sorted() == [],
    "dist/console.css draws classes no console part writes: take each out of the console sheet's sources (base.css, theme.css, components/console/, console.css), or put it in the site set's (site.css, type.css)"
  )
  #expect(
    written.subtracting(drawn).sorted() == [],
    "CiderConsole writes classes dist/console.css does not draw: write each one's rule in its part's components/console/<name>/<name>.css, then npm run dist, or stop writing it"
  )
}

/// Decision 101.
@Test func onlyConsoleContentWritesAnH1() throws {
  var writers: [String] = []
  for module in ["CiderConsole", "CiderKit"] {
    let folder = URL(fileURLWithPath: repositoryRoot + "/swift/Sources/\(module)")
    for file in try FileManager.default.contentsOfDirectory(atPath: folder.path).sorted() {
      let source = try String(contentsOf: folder.appendingPathComponent(file), encoding: .utf8)
      if source.contains(/\bH1\s*[(.]/) { writers.append("\(module)/\(file)") }
    }
  }
  #expect(
    writers == ["CiderConsole/ConsoleContent.swift"],
    "write a heading below the page's title as an H2 or lower")
}
