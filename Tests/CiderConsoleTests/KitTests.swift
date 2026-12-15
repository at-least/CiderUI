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

/// Decision 133.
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
    let folder = repositoryRoot.appending(path: "Sources/\(module)")
    for file in try FileManager.default.contentsOfDirectory(atPath: folder.path).sorted() {
      let source = try String(contentsOf: folder.appendingPathComponent(file), encoding: .utf8)
      if source.contains(/\bH1\s*[(.]/) { writers.append("\(module)/\(file)") }
    }
  }
  #expect(
    writers == ["CiderConsole/ConsoleContent.swift"],
    "write a heading below the page's title as an H2 or lower")
}

/// Each case of a part's data-* enum is written by an example on each part that takes it, which the browser test reads
/// against its rule.
@Test func eachCaseOfAPartsDataEnumIsInAnExample() throws {
  let written = try dataValuesTheExamplesWrite()
  let colors = [Kit.badge, Kit.banner, Kit.status].flatMap { part in
    ConsoleColor.allCases.map { (part, "ConsoleColor.\($0)", "data-color", $0.value) }
  }
  let cases =
    ConsoleButton.Variant.allCases.map {
      (Kit.button, "ConsoleButton.Variant.\($0)", "data-variant", $0.value)
    }
    + ConsoleButton.Size.allCases.map {
      (Kit.button, "ConsoleButton.Size.\($0)", "data-size", $0.value)
    }
    + ConsoleEmptyState.Size.allCases.map {
      (Kit.emptyState, "ConsoleEmptyState.Size.\($0)", "data-size", $0.value)
    } + colors
  let unshown = cases.filter { !written.contains("\($0.0.name) \($0.2)=\($0.3)") }.map {
    "\($0.1): \($0.0.name) \($0.2)=\"\($0.3)\""
  }
  #expect(
    unshown == [],
    "a case no example writes, whose rule no browser test reads: add an example of it in Sources/examples, then swift run examples"
  )
}
