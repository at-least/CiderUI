import CiderLintRules
import Foundation
import SourceRules

func read(_ path: String) throws -> String {
  do {
    return try String(contentsOfFile: path, encoding: .utf8)
  } catch {
    throw LintUsageError(message: "ciderui-lint: \(path): \(error)")
  }
}

func lines(_ path: String, _ findings: [SourceFinding]) -> [String] {
  findings.map { "\(path):\($0.line): error: \($0.problem): \($0.fix)\n" }
}

// One file's text at a time is in memory, whatever a site depends on; one that cannot be read stops the run with its
// error alone, the refusals found before it dropped.
func run(_ arguments: [String]) throws -> [String] {
  let arguments = try LintArguments(arguments)
  switch arguments.mode {
  case .tests:
    return try arguments.paths.flatMap { lines($0, testFindings(try read($0))) }
  case .site(let target, let list):
    let own = try arguments.paths.flatMap { lines($0, siteFindings(try read($0))) }
    let listed = try read(list).split(separator: "\n").enumerated().map { index, line in
      try DependencyFile(line: line, at: "\(list):\(index + 1)", dependent: target)
    }
    return try own
      + listed.flatMap { lines($0.path, dependencyFindings(try read($0.path), in: $0.dependency)) }
  }
}

do {
  let lines = try run(Array(CommandLine.arguments.dropFirst()))
  FileHandle.standardError.write(Data(lines.joined().utf8))
  exit(lines.isEmpty ? 0 : 1)
} catch let error as LintUsageError {
  FileHandle.standardError.write(Data("\(error.message)\n".utf8))
  exit(2)
}
