import Foundation
public import OneGate

/// The Swift kit's package and what every Swift step reads with it.
let swiftKit = ["Sources", "Plugins", "Tests", "Package.swift", "Package.resolved"]

/// What each Swift test target reads past the kit's sources: the stylesheets its generated Swift is compared with, the
/// examples, the fonts and Lucide's lockfile. SourceRulesTests reads every document, TypeScript file and stylesheet
/// (decision 100), so it always runs.
let swiftTestReads: [String: [String]?] = [
  "AcceptanceTests": swiftKit + ["dist", "fonts"],
  "CiderConsoleTests": swiftKit + ["components", "dist"],
  "CiderIconsTests": swiftKit + ["fonts", "package-lock.json"],
  "CiderSiteTests": swiftKit + ["components", "dist", "fonts", "README.md", "styles"],
  "SourceRulesTests": nil,
]

/// What the browsers read: every part's stylesheet, examples and look table, the sweeps, the records, the Zola theme's
/// test site, and the TypeScript scripts that build and run them (the shell scripts beside them are the Swift steps').
let browserReads = [
  "components", "dist", "fonts", "styles", "browser", "reference", "zola", "scripts/dist.ts",
  "scripts/generate.ts",
  "scripts/pictures.ts", "scripts/pw.ts", "scripts/records.ts", "scripts/safari.ts",
  "scripts/zola.ts",
  "playwright.config.ts", "package.json", "package-lock.json",
]

/// The Linux build and tests: the kit and the data its tests read; the documents SourceRulesTests reads are read the
/// same on either system, and the host's run reads them every time.
let linuxReads =
  swiftKit + [
    "components", "dist", "fonts", "styles", "README.md", "package-lock.json", "scripts/linux.sh",
    "scripts/test-failures.sh", "scripts/plugin.sh",
  ]

/// ciderui's one part: the standard (OneGate's), the two rules of this repository and dist/ end the gate where they
/// fail, then the build; past them each test step runs to its end.
public let ciderui = Part("ciderui") { (steps) throws(PartStopped) in
  try steps.check("source-rules") { try refuseWhatTheSourceRulesFind(repository: ".") }
  try steps.check("dist") { try refuseAStaleDist() }
  try steps.check("build") {
    try passing(
      ["swift", "build", "--build-tests"],
      fix: "the Swift kit does not build: mend the errors above")
  }
  let targets = try steps.check("test-list") {
    try testTargets(counts: try swiftTests(package: "."))
  }

  // the unit tests take seconds and read the whole repository, the documents' pointers among it
  try steps.step("unit") { try runUnitTests(try unitTestFiles()) }
  try steps.step("unit-mac", on: .macOS) { try runUnitTests(macUnitTests) }
  try steps.step("audit", reads: ["package-lock.json"]) {
    try passing(
      ["npm", "audit"],
      fix:
        "an advisory in a package the lockfile pins: a fixed version (package.json's overrides, tried with what "
        + "needs it) or the reason it stays; npm audit needs the network")
  }
  try steps.step("examples", reads: swiftKit + ["components", "dist"]) {
    try refuseExamplesOtherThanWritten(in: try steps.folder)
  }
  for (target, count, reads) in targets {
    try steps.step(target, reads: reads) {
      let (end, output) = try attempt([
        "swift", "test", "--skip-build", "--filter", "^\(target)\\.",
      ])
      try refuseSwiftTestsOtherThan([target: count], end: end, output: output)
      steps.say("\(target): \(count) tests ran")
    }
  }
  try steps.step(
    "compile-fail", reads: swiftKit + ["scripts/compile-fail.sh", "docs/compile-errors.md"]
  ) {
    try passing(
      ["scripts/compile-fail.sh"],
      fix: "a refusal moved or a row of docs/compile-errors.md is missing")
  }
  try steps.step("plugin", reads: swiftKit + ["scripts/plugin.sh"]) {
    try passing(
      ["scripts/plugin.sh"],
      fix: "CiderLint does not refuse what the fixture plants, or refuses more")
  }
  // Playwright's image and Docker's swift image need Docker, which GitHub's Mac has none of
  try steps.step("browsers", on: .linux, reads: browserReads) {
    steps.say(try runBrowsers(report: "\(try steps.folder)/report.json"))
  }
  try steps.step("linux", on: .linux, reads: linuxReads) {
    try passing(
      ["scripts/linux.sh"],
      fix:
        "the products do not cross-compile with the Static Linux SDK, or the tests fail in Docker's swift image"
    )
  }
}

/// Each test target with its count and its reads, refusing one the gate names no reads for, which `gate test` would run
/// unseen: the manifest gained one.
func testTargets(counts: [String: Int]) throws -> [(String, Int, [String]?)] {
  try counts.sorted { $0.key < $1.key }.map { target, count in
    guard let reads = swiftTestReads[target] else {
      throw Refused(
        "the test target \(target) has no reads in Gate/Sources/CiderGate/CiderPart.swift's swiftTestReads: name the "
          + "paths its tests read, or nil where they read the whole repository")
    }
    return (target, count, reads)
  }
}
