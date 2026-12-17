import Foundation
public import OneGate

/// The Swift kit's package and what every Swift step reads with it: each build runs TypedHTML's lint, which reads its
/// lines and the stylesheets they name.
let swiftKit = [
  "Sources", "Plugins", "Tests", "Package.swift", "Package.resolved", "typedhtml-lint.txt",
  "dist/site.css", "dist/console.css",
]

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
/// test site, and the TypeScript scripts that build and run them (the shell scripts beside them are the Swift steps'),
/// and what npm run dist, which the run calls first, reads and writes of the Swift kit: the sets' Kit.swift and the
/// lint rules' two generated files; and .gitignore, which Tailwind's scan of each part's examples reads for what to skip.
let browserReads = [
  "components", "dist", "fonts", "styles", "browser", "reference", "zola", "scripts/dist.ts",
  ".gitignore",
  "Sources/CiderSite/Kit.swift", "Sources/CiderConsole/Kit.swift",
  "Sources/CiderLintRules/KitNames.generated.swift",
  "Sources/CiderLintRules/SlotUtilities.generated.swift",
  "scripts/generate.ts",
  "scripts/pictures.ts", "scripts/pw.ts", "scripts/records.ts", "scripts/safari.ts",
  "scripts/zola.ts",
  "playwright.config.ts", "package.json", "package-lock.json",
]

/// The cross-compile with the Static Linux SDK: the kit and the script.
let linuxReads = swiftKit + ["scripts/linux.sh"]

/// ciderui's one part: the standard (OneGate's), npm's packages, the two rules of this repository, dist/ and
/// docs/go-last-names.txt end the gate where they fail, then the build; past them each test step runs to its end.
public let ciderui = Part("ciderui") { (steps) throws(PartStopped) in
  // first, as every check and step past it reads node_modules
  try steps.check("packages") { try installTheLockedPackages() }
  try steps.check("source-rules") { try refuseWhatTheSourceRulesFind(repository: ".") }
  try steps.check("dist") { try refuseAStaleDist() }
  try steps.check("go-last-names") { try refuseStaleGoLastNames() }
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
  try steps.step("audit", reads: ["package.json", "package-lock.json"]) {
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
  try steps.step("plugin", reads: swiftKit + ["scripts/plugin.sh", "typedhtml-kit.txt"]) {
    try passing(
      ["scripts/plugin.sh"],
      fix: "CiderLint does not refuse what the fixture plants, or refuses more")
  }
  // Playwright's image needs Docker, which GitHub's Mac has none of
  try steps.step("browsers", on: .linux, reads: browserReads) {
    steps.say(try runBrowsers(report: "\(try steps.folder)/report.json"))
  }
  // the Static Linux SDK of the Linux machine's own Swift
  try steps.step("linux", on: .linux, reads: linuxReads) {
    try passing(
      ["scripts/linux.sh"],
      fix:
        "the products do not cross-compile with the Static Linux SDK: mend what swift build printed above"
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
