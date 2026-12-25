import CiderLintRules
import Foundation
import SourceRules

/// How a file is read (decision 104).
enum Reading {
  /// One of a target that takes CiderLint.
  case site
  /// After `--tests`, the first word: one of a test target, whose `cui-` names the kit writes pass.
  case tests
  /// After `--dependency <target> <dependent>`: one of a target without the kit that the dependent depends on.
  case dependency(target: String, dependent: String)
}

func stop(_ message: String) -> Never {
  FileHandle.standardError.write(Data("\(message)\n".utf8))
  exit(2)
}

let usage =
  "usage: ciderui-lint (--tests <path>... | <path>... [--dependency <target> <dependent> <path>...]...)"
var files: [(path: String, reading: Reading)] = []
var words = CommandLine.arguments.dropFirst()
let tests = words.first == "--tests"
if tests { words.removeFirst() }
var reading = tests ? Reading.tests : .site
while let word = words.popFirst() {
  switch word {
  case "--dependency" where !tests:
    guard let target = words.popFirst(), let dependent = words.popFirst() else { stop(usage) }
    reading = .dependency(target: target, dependent: dependent)
  case _ where word.hasPrefix("-"): stop(usage)
  default: files.append((word, reading))
  }
}
if files.isEmpty { stop(usage) }
// Nothing is written before every file is judged, so an unreadable one stops the run with its error alone.
var lines: [String] = []
for (path, reading) in files {
  do {
    // One file is held whole with its tokens, and let go before the next is read; of each, its refusals alone are kept.
    let source = try String(contentsOfFile: path, encoding: .utf8)
    let findings =
      switch reading {
      case .site: siteFindings(source)
      case .tests: testFindings(source)
      case .dependency(let target, let dependent):
        dependencyFindings(source, target: target, dependent: dependent)
      }
    lines += findings.map { "\(path):\($0.line): error: \($0.problem): \($0.fix)\n" }
  } catch {
    stop("ciderui-lint: \(path): \(error)")
  }
}
FileHandle.standardError.write(Data(lines.joined().utf8))
exit(lines.isEmpty ? 0 : 1)
