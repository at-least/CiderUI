import Foundation
import OneGate

/// Decision 102: a state is put on by real input, never forced through the DevTools protocol. The apple.com probe alone
/// forces on apple.com's page what no real input reaches (a :focus-visible with no keyboard path).
let devToolsAllowed: Set = ["reference/apple.com/probe.ts"]

/// The files that load in node with no browser, so the tables, the planning and the judge run without one and Safari's
/// run loads no Playwright: each but these importers and the specs.
let browserFree = [
  "browser/harness/*.ts", "browser/safari/*.ts", "scripts/*.ts", "components/*/*/*.look.ts",
  "browser/zola/*/*.look.ts",
]
let browserImporters = [
  "browser/harness/page.ts", "browser/harness/sweep.ts", "browser/harness/stale.setup.ts",
  "browser/safari/safari.ts",
]
let browserPackages = ["@playwright/", "playwright", "playwright-core", "webdriverio"]

/// Each line of a TypeScript file that breaks one of the two rules, as `<file>:<line>: <why>`.
func sourceRuleFindings(in file: String, text: String) -> [String] {
  let checksImports =
    browserFree.contains { matches(file, pattern: $0) } && !browserImporters.contains(file)
    && !file.hasSuffix(".spec.ts")
  var found: [String] = []
  for (number, line) in text.split(separator: "\n", omittingEmptySubsequences: false).enumerated() {
    let at = "\(file):\(number + 1)"
    if !devToolsAllowed.contains(file), line.contains("newCDPSession") {
      found.append(
        "\(at): newCDPSession: a state is put on by real input (decision 102), not forced through the DevTools "
          + "protocol")
    }
    if checksImports, let package = importedPackage(String(line)),
      browserPackages.contains(where: { isPackage(package, $0) })
    {
      found.append(
        "\(at): imports \(package): a browser package is imported by \(browserImporters.joined(separator: ", ")) "
          + "and the specs alone: take a Driver (browser/harness/driver.ts), or move the code to one of them"
      )
    }
  }
  return found
}

/// The module a line imports from, `import … from "x"`, `import "x"` or `import("x")`, or nil.
func importedPackage(_ line: String) -> String? {
  let trimmed = line.trimmingCharacters(in: .whitespaces)
  let starts =
    trimmed.hasPrefix("import ") || trimmed.hasPrefix("import(") || trimmed.hasPrefix("export ")
    || trimmed.hasPrefix("} from ")
  guard starts || line.contains("import(") else { return nil }
  for quote in ["\"", "'"] {
    let parts = line.components(separatedBy: quote)
    guard parts.count >= 3 else { continue }
    let before = parts[0]
    if before.hasSuffix("from ") || before.hasSuffix("import ") || before.hasSuffix("import(") {
      return parts[1]
    }
  }
  return nil
}

/// `@playwright/` names a scope, every package in it; a name alone is that package and its subpaths.
private func isPackage(_ module: String, _ package: String) -> Bool {
  package.hasSuffix("/")
    ? module.hasPrefix(package) : module == package || module.hasPrefix(package + "/")
}

/// A path against a pattern whose `*` stands for one name, no slash.
func matches(_ path: String, pattern: String) -> Bool {
  let names = path.split(separator: "/", omittingEmptySubsequences: false)
  let wanted = pattern.split(separator: "/", omittingEmptySubsequences: false)
  guard names.count == wanted.count else { return false }
  return zip(names, wanted).allSatisfy { name, want in
    let pieces = want.split(separator: "*", omittingEmptySubsequences: false).map(String.init)
    guard pieces.count > 1 else { return name == want }
    var rest = Substring(name)
    guard let first = pieces.first, rest.hasPrefix(first) else { return false }
    rest = rest.dropFirst(first.count)
    for piece in pieces.dropFirst().dropLast() {
      guard let found = rest.range(of: piece) else { return false }
      rest = rest[found.upperBound...]
    }
    guard let last = pieces.last else { return true }
    return rest.hasSuffix(last) && rest.count >= last.count
  }
}

/// The two rules over every TypeScript file git lists.
func refuseWhatTheSourceRulesFind(repository: String) throws {
  let read = try files(under: ["."], endingIn: ".ts", repository: repository)
  guard !read.isEmpty else {
    throw Refused(
      "the source rules found no .ts file in \(repository) to read: run the gate from the repository's root"
    )
  }
  let found = try read.flatMap { file in
    sourceRuleFindings(
      in: file, text: try String(contentsOfFile: "\(repository)/\(file)", encoding: .utf8))
  }
  guard found.isEmpty else {
    throw Refused(found.prefix(60).joined(separator: "\n"))
  }
}
