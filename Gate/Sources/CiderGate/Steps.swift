import Foundation
import OneGate

/// scripts/dist.ts's line for each committed file it found stale and wrote again.
let distRewrote = "dist: rewrote "

/// dist/, the Zola theme's sheet and CiderLint's tables of slots and kit names, built from the tree: one it wrote again was stale.
/// The packages package-lock.json pins, installed by `npm ci` where node_modules was installed from another lockfile or
/// none, as in a fresh worktree: every check and step past this one reads them. OneGate installs them with its standard,
/// which a run skips when the files met it already, and `gate reads` skips always. The lockfile it installed from is
/// kept beside them, so an unchanged one installs nothing.
func installTheLockedPackages() throws {
  let lock = "package-lock.json"
  let installedFrom = "node_modules/.ciderui-installed-from-package-lock.json"
  let wanted = try Data(contentsOf: URL(fileURLWithPath: lock))
  if (try? Data(contentsOf: URL(fileURLWithPath: installedFrom))) == wanted {
    return
  }
  _ = try passing(
    ["npm", "ci", "--no-audit", "--no-fund"], fix: "npm ci failed: mend what it printed above")
  try wanted.write(to: URL(fileURLWithPath: installedFrom))
}

func refuseAStaleDist() throws {
  let output = try passing(
    ["node", "scripts/dist.ts"], fix: "npm run dist failed: mend the error above")
  let rewritten = staleFiles(in: output)
  guard rewritten.isEmpty else {
    throw Refused(
      "\(rewritten.joined(separator: " ")) were stale and are written again now: keep them with the change (npm run "
        + "generate writes every generated file)")
  }
}

/// docs/go-last-names.txt, written again by scripts/go-last-names.sh from the Go kit's history and the documents:
/// one it changed was stale, as a document gained or lost a word of that history since it was last written.
func refuseStaleGoLastNames() throws {
  let file = URL(fileURLWithPath: "docs/go-last-names.txt")
  let before = try? Data(contentsOf: file)
  _ = try passing(
    ["scripts/go-last-names.sh"],
    fix:
      "scripts/go-last-names.sh failed: mend the error above (it reads the tag go-last, which "
      + "git fetch origin tag go-last brings to a checkout that lacks it)")
  guard (try? Data(contentsOf: file)) == before else {
    throw Refused(
      "docs/go-last-names.txt was stale and is written again now: keep it with the change (git diff "
        + "docs/go-last-names.txt shows the words the documents gained or lost)")
  }
}

func staleFiles(in output: String) -> [String] {
  output.split(separator: "\n").filter { $0.hasPrefix(distRewrote) }.map {
    String($0.dropFirst(distRewrote.count))
  }
}

/// The unit tests of the Mac's Safari run alone: its screen's lock is macOS's lockf and its appearance osascript's.
let macUnitTests = ["browser/safari/safari.test.ts"]

/// Every unit test file under browser/ and reference/ but the Mac's, which the step on macOS runs.
func unitTestFiles() throws -> [String] {
  try ["browser", "reference"].flatMap { folder in
    guard let found = FileManager.default.enumerator(atPath: folder) else {
      throw Refused("\(folder)/ cannot be read, which holds unit tests")
    }
    return found.compactMap { $0 as? String }.filter { $0.hasSuffix(".test.ts") }.map {
      "\(folder)/\($0)"
    }
  }.filter { !macUnitTests.contains($0) && !$0.contains("/node_modules/") }.sorted()
}

/// node's test runner over `files`, refused when it ran none.
func runUnitTests(_ files: [String]) throws {
  let output = try passing(
    ["node", "--test"] + files, fix: "fix what each failing test names (✖ above)")
  guard unitTestsRan(output) > 0 else {
    throw Refused(
      "node --test ran no test, or printed no \"ℹ tests <n>\" line: read its output and match its form here"
    )
  }
}

/// The count node's runner prints last, `ℹ tests 812`, or 0.
func unitTestsRan(_ output: String) -> Int {
  output.split(separator: "\n").reversed().lazy.compactMap { line -> Int? in
    guard line.hasPrefix("ℹ tests ") else { return nil }
    return Int(line.dropFirst("ℹ tests ".count))
  }.first ?? 0
}

/// Decisions 78 and 135: the examples and the confirm script, written again into a folder of the gate's own so the
/// tree is left as it is, match the tree's (the working tree's, so a change not yet staged passes and a new file
/// shows).
func refuseExamplesOtherThanWritten(in folder: String) throws {
  let written = "\(folder)/written"
  try passing(
    ["swift", "run", "--skip-build", "examples", written],
    fix: "swift run examples failed: mend the part it names")
  guard try !FileManager.default.subpathsOfDirectory(atPath: written).isEmpty else {
    throw Refused("swift run examples wrote no file: the examples target lost its parts; mend it")
  }
  let differing = try differingFiles(written: written, repository: ".")
  guard differing.isEmpty else {
    throw Refused(
      "\(differing.joined(separator: " ")): not what the parts write: swift run examples writes them; look at the "
        + "change (git diff) and keep it with the part's, or fix the part")
  }
}

/// Each file under `written`, as its path in the repository, that the repository lacks or holds otherwise.
func differingFiles(written: String, repository: String) throws -> [String] {
  var differing: [String] = []
  for path in try FileManager.default.subpathsOfDirectory(atPath: written) {
    // a folder has no contents
    guard let made = FileManager.default.contents(atPath: "\(written)/\(path)") else { continue }
    if FileManager.default.contents(atPath: "\(repository)/\(path)") != made {
      differing.append(path)
    }
  }
  return differing.sorted()
}

/// npm run pw writes it beside the report the gate names (browser/harness/environment.ts's failuresFile).
let failuresFile = "failures.json"

/// A failure as browser/harness/report.ts's failureRecords writes it.
struct BrowserFailure: Decodable {
  let place: String
  let title: String
  let messages: [String]
  let rerun: String
}

/// Each failure's title and place, its messages and the line that reruns it alone.
func failureLines(_ failures: [BrowserFailure]) -> String {
  failures.map { failure in
    let messages = failure.messages.flatMap {
      $0.split(separator: "\n", omittingEmptySubsequences: false)
    }
    let shown = messages.prefix(40).map { "  \($0)" } + (messages.count > 40 ? ["  …"] : [])
    let head =
      failure.title.isEmpty ? "✘ \(failure.place)" : "✘ \(failure.title) (\(failure.place))"
    return ([head] + shown + ["  rerun: \(failure.rerun)"]).joined(separator: "\n")
  }.joined(separator: "\n")
}

/// Every look table and sweep in Playwright's image, Chromium, WebKit and Firefox, by npm run pw, which copies the
/// run's report.json to `report` and writes each failure beside it; the run passes only where that report holds tests
/// that passed and none that failed.
func runBrowsers(report: String) throws -> String {
  let (end, output) = try attempt(
    ["node", "scripts/pw.ts"], environment: ["CIDERUI_FIREFOX": "1", "CIDERUI_REPORT": report])
  let tally: BrowserTally
  do {
    tally = try BrowserTally(reading: Data(contentsOf: URL(fileURLWithPath: report)))
  } catch {
    throw Refused(
      "\(why(output))\nnpm run pw ended with \(end) and left no report.json the gate reads (\(error)): its "
        + "output is above")
  }
  guard end == .exited(0), let passed = tally.passed else {
    let written = URL(fileURLWithPath: report).deletingLastPathComponent().appending(
      path: failuresFile)
    let failures = (try? Data(contentsOf: written)).flatMap {
      try? JSONDecoder().decode([BrowserFailure].self, from: $0)
    }
    let said = failures.map(failureLines) ?? why(output)
    throw Refused("\(said)\n\(tally.why ?? "npm run pw ended with \(end)")")
  }
  return passed
}

/// The project every engine's depends on (browser/harness/page.ts): its one test passes in any run, so it is not counted
/// as a browser test.
let staleProject = "stale"

/// The stats of Playwright's JSON report, and each test's project and outcome.
struct BrowserTally: Decodable {
  struct Suite: Decodable {
    let suites: [Self]?
    let specs: [Spec]

    /// The tests of an engine's project that passed, in this suite and the ones it holds.
    var enginePassed: Int {
      specs.reduce(0) {
        $0 + $1.tests.filter { $0.projectName != staleProject && $0.status == "expected" }.count
      }
        + (suites ?? []).reduce(0) { $0 + $1.enginePassed }
    }
  }
  struct Spec: Decodable {
    let tests: [Run]
  }
  struct Run: Decodable {
    let projectName: String
    let status: String
  }
  struct Stats: Decodable {
    let expected: Int
    let unexpected: Int
    let flaky: Int
    let skipped: Int
    let duration: Double
  }
  struct Problem: Decodable {}
  let stats: Stats
  let errors: [Problem]
  let suites: [Suite]

  /// The tests of an engine's project that passed.
  var enginePassed: Int { suites.reduce(0) { $0 + $1.enginePassed } }

  init(reading data: Data) throws {
    self = try JSONDecoder().decode(Self.self, from: data)
  }

  /// Why the run failed, or nil.
  var why: String? {
    if !errors.isEmpty { return "\(errors.count) errors outside any test" }
    if stats.unexpected > 0 || stats.flaky > 0 {
      return "\(stats.unexpected) tests failed, \(stats.flaky) passed only on a retry"
    }
    if enginePassed == 0 { return "no test of an engine's project ran" }
    return nil
  }

  /// The run's line, or nil where it failed.
  var passed: String? {
    guard why == nil else { return nil }
    let skipped = stats.skipped > 0 ? ", \(stats.skipped) skipped" : ""
    return "\(enginePassed) browser tests passed\(skipped) in \(Int(stats.duration / 1000))s"
  }
}
