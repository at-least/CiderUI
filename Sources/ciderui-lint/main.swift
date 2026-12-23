import CiderLintRules
import Foundation
import SourceRules

/// How the paths after it on the command line are read (decision 104).
enum Reading {
  /// Those of a target that takes CiderLint, before any option.
  case site
  /// `--tests`: a test target's, for a `cui-` name the kit does not write alone.
  case tests
  /// `--dependency <target> <dependent>`: those of a target without the kit that the dependent depends on.
  case dependency(target: String, dependent: String)
}

func stop(_ message: String) -> Never {
  FileHandle.standardError.write(Data("\(message)\n".utf8))
  exit(2)
}

let usage =
  "usage: ciderui-lint [--tests] <path>... [--dependency <target> <dependent> <path>...]..."
var reading = Reading.site
var files: [(path: String, reading: Reading)] = []
var words = CommandLine.arguments.dropFirst()
while let word = words.popFirst() {
  switch word {
  case "--tests": reading = .tests
  case "--dependency":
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
