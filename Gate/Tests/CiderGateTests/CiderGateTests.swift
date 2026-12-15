import Foundation
import Testing

@testable import CiderGate

@Test func newCDPSessionIsRefusedOutsideTheAppleProbe() {
  let planted = "  const devTools = await page.context().newCDPSession(page);"
  #expect(
    sourceRuleFindings(in: "browser/harness/input.spec.ts", text: "a\n\(planted)") == [
      "browser/harness/input.spec.ts:2: newCDPSession: a state is put on by real input (decision 102), not forced "
        + "through the DevTools protocol"
    ])
  #expect(sourceRuleFindings(in: "reference/apple.com/probe.ts", text: planted).isEmpty)
}

@Test func aBrowserPackageIsImportedByTheImportersAndTheSpecsAlone() {
  let planted = [
    #"import type { Page } from "@playwright/test";"#, #"import { remote } from "webdriverio";"#,
    #"import { chromium } from "playwright-core";"#, #"const p = await import("playwright/test");"#,
  ]
  for line in planted {
    let found = sourceRuleFindings(in: "browser/harness/plan.ts", text: line)
    #expect(found.count == 1, "\(line)")
    #expect(
      found.first?.contains(
        "take a Driver (browser/harness/driver.ts), or move the code to one of them") == true)
  }
  for file in [
    "browser/harness/page.ts", "browser/harness/stale.setup.ts", "browser/look/look.spec.ts",
    "reference/press/probe.ts",
  ] {
    #expect(sourceRuleFindings(in: file, text: planted[0]).isEmpty, "\(file)")
  }
  for file in [
    "scripts/pw.ts", "components/site/pill-button/pill-button.look.ts",
    "browser/zola/list/list.look.ts",
  ] {
    #expect(sourceRuleFindings(in: file, text: planted[0]).count == 1, "\(file)")
  }
  #expect(
    sourceRuleFindings(in: "scripts/pw.ts", text: #"import { x } from "./playwrightish.ts";"#)
      .isEmpty)
  #expect(
    sourceRuleFindings(in: "scripts/pw.ts", text: #"import { x } from "playwrighter";"#).isEmpty)
}

@Test func aPatternsStarIsOneName() {
  #expect(
    matches("components/site/pill-button/pill-button.look.ts", pattern: "components/*/*/*.look.ts"))
  // joined, so the repository's pointers test reads no path of a file that is not there
  let deeper = ["components", "site", "btn", "x", "pill-button.look.ts"].joined(separator: "/")
  #expect(!matches(deeper, pattern: "components/*/*/*.look.ts"))
  #expect(
    !matches(
      ["browser", "harness", "plan.tsx"].joined(separator: "/"), pattern: "browser/harness/*.ts"))
  #expect(matches("browser/harness/plan.ts", pattern: "browser/harness/*.ts"))
}

@Test func theStaleFilesAreTheLinesDistWroteAgain() {
  #expect(
    staleFiles(in: "dist: built\ndist: rewrote dist/site.css\ndist: rewrote zola/static/cz.css\n")
      == [
        "dist/site.css", "zola/static/cz.css",
      ])
  #expect(staleFiles(in: "dist: built").isEmpty)
}

@Test func theUnitTestsCountIsNodesLastLine() {
  #expect(unitTestsRan("ℹ tests 3\nℹ suites 0\nℹ pass 3\n") == 3)
  #expect(unitTestsRan("no tally") == 0)
}

@Test func aBrowserRunPassesWithTestsThatPassedAndNoneThatFailed() throws {
  // the stale project's test passed, and two of an engine's, one in a suite inside another
  let ran = #"""
    [{"specs":[{"tests":[{"projectName":"stale","status":"expected"}]}]},
     {"specs":[{"tests":[{"projectName":"chromium","status":"expected"},{"projectName":"webkit","status":"skipped"}]}],
      "suites":[{"specs":[{"tests":[{"projectName":"webkit","status":"expected"}]}]}]}]
    """#
  let staleAlone = #"[{"specs":[{"tests":[{"projectName":"stale","status":"expected"}]}]}]"#
  func tally(_ stats: String, errors: String = "[]", suites: String = ran) throws -> BrowserTally {
    try BrowserTally(
      reading: Data(#"{"suites":\#(suites),"errors":\#(errors),"stats":{\#(stats)}}"#.utf8))
  }
  let passed = try tally(#""expected":3,"unexpected":0,"flaky":0,"skipped":2,"duration":61500.5"#)
  #expect(passed.passed == "2 browser tests passed, 2 skipped in 61s")
  let failed = try tally(#""expected":11,"unexpected":1,"flaky":0,"skipped":0,"duration":1"#)
  #expect(failed.passed == nil)
  #expect(failed.why == "1 tests failed, 0 passed only on a retry")
  #expect(
    try tally(
      #""expected":1,"unexpected":0,"flaky":0,"skipped":0,"duration":1"#, suites: staleAlone
    ).why
      == "no test of an engine's project ran")
  #expect(
    try tally(
      #""expected":3,"unexpected":0,"flaky":0,"skipped":0,"duration":1"#,
      errors: #"[{"message":"x"}]"#
    )
    .why == "1 errors outside any test")
}

@Test func aBrowserRefusalSaysEachFailuresPlaceItsMessagesAndItsRerun() throws {
  let failures = try JSONDecoder().decode(
    [BrowserFailure].self,
    from: Data(
      #"""
      [{"place":"browser/look/look.spec.ts:40","title":"[webkit] pill-button default","messages":["a wrong color\nwant red"],
        "rerun":"npm run pw -- browser/look/look.spec.ts --project=webkit -g ' pill-button default$'"},
       {"place":"outside any test","title":"","messages":["a setup failed"],"rerun":"npm run pw"}]
      """#.utf8))
  #expect(
    failureLines(failures)
      == """
      ✘ [webkit] pill-button default (browser/look/look.spec.ts:40)
        a wrong color
        want red
        rerun: npm run pw -- browser/look/look.spec.ts --project=webkit -g ' pill-button default$'
      ✘ outside any test
        a setup failed
        rerun: npm run pw
      """)
}

@Test func theExamplesDifferWhereTheTreeLacksOrHoldsOtherwise() throws {
  let root = FileManager.default.temporaryDirectory.appending(
    path: "cider-gate-\(UUID().uuidString)")
  defer { try? FileManager.default.removeItem(at: root) }
  let written = root.appending(path: "written")
  let repository = root.appending(path: "repository")
  for (base, files) in [
    (written, ["a/same.html": "x", "a/other.html": "new", "a/added.html": "y"]),
    (repository, ["a/same.html": "x", "a/other.html": "old", "a/kept.html": "z"]),
  ] {
    for (path, text) in files {
      let file = base.appending(path: path)
      try FileManager.default.createDirectory(
        at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
      try Data(text.utf8).write(to: file)
    }
  }
  #expect(
    try differingFiles(written: written.path, repository: repository.path) == [
      "a/added.html", "a/other.html",
    ])
}

@Test func everyTestTargetHasItsReads() throws {
  #expect(throws: (any Error).self) { try testTargets(counts: ["NewTests": 1]) }
  let known = try testTargets(counts: ["SourceRulesTests": 2, "AcceptanceTests": 1])
  #expect(known.map(\.0) == ["AcceptanceTests", "SourceRulesTests"])
  #expect(known[1].2 == nil)
}

@Test func theSourceRulesRefuseARepositoryWithNoTypeScript() throws {
  let empty = FileManager.default.temporaryDirectory.appending(
    path: "cider-gate-\(UUID().uuidString)")
  try FileManager.default.createDirectory(at: empty, withIntermediateDirectories: true)
  defer { try? FileManager.default.removeItem(at: empty) }
  // a repository, so git lists its files and finds none
  let initialize = try Process.run(
    URL(fileURLWithPath: "/usr/bin/git"), arguments: ["init", "-q", empty.path])
  initialize.waitUntilExit()
  #expect(throws: (any Error).self) { try refuseWhatTheSourceRulesFind(repository: empty.path) }
}
