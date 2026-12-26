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

/// Its reader changes Plugins/CiderLint/plugin.swift and sees the line in a site's build, where the command itself does not
/// stand and may be of thousands of words: so it names the one that is wrong and its place, and not the others.
func refuse(_ mistake: String) -> Never {
  stop(
    "ciderui-lint: \(mistake); call ciderui-lint (--tests <path>... | <path>... [--dependency <target> <dependent> <path>...]...)"
  )
}

/// The program's own name is the argument at 0, so a word's index is its place, and the index past the last is one more
/// than their count.
func cited(_ word: String, at place: Int, in words: ArraySlice<String>) -> String {
  "\"\(word)\", word \(place) of \(words.endIndex - 1),"
}

extension ArraySlice<String> {
  /// The next word as the name of the target or of the dependent, which `whose` says, or `nil` where none is left or the
  /// next is an option of the program's.
  fileprivate mutating func popName(of whose: String) -> String? {
    if first == "--tests" || first == "--dependency" { return nil }
    guard let place = indices.first, let name = popFirst() else { return nil }
    let given = cited(name, at: place, in: self)
    if name.isEmpty {
      refuse("\(given) is empty and stands where the \(whose) is to be named: \(twoNames)")
    }
    if name.hasPrefix("-") {
      refuse(
        "\(given) is none of its options, --tests and --dependency, and stands where the \(whose) is to be named: a word that begins with \"-\" is read as an option, so a target whose name does is given by its module's name"
      )
    }
    return name
  }
}

let alone = "a test target's files are read alone"
let twoNames =
  "a refusal in a dependency's file names the target it is of and the dependent, the target that depends on that one"
let noneRead =
  "it reads the files it is given and looks for none, so it would pass with none read"
var files: [(path: String, reading: Reading)] = []
var words = CommandLine.arguments.dropFirst()
let count = words.count
let tests = words.first == "--tests"
if tests { words.removeFirst() }
var reading = tests ? Reading.tests : .site
while let place = words.indices.first, let word = words.popFirst() {
  let given = cited(word, at: place, in: words)
  switch word {
  case "--dependency":
    if tests { refuse("\(given) after --tests: \(alone)") }
    if files.isEmpty {
      refuse(
        "\(given) has no file of the site's own target before it: a dependency's files are read after those, and with none given the site's own would pass unread"
      )
    }
    guard let target = words.popName(of: "target") else {
      refuse("\(given) has no target after it: \(twoNames)")
    }
    guard let dependent = words.popName(of: "dependent") else {
      refuse("\(given) has no dependent after its target \"\(target)\": \(twoNames)")
    }
    if words.isEmpty || words.first == "--dependency" {
      refuse(
        "\(given) has no file after its target \"\(target)\" and dependent \"\(dependent)\": \(noneRead)"
      )
    }
    reading = .dependency(target: target, dependent: dependent)
  case "--tests": refuse("\(given) is not the first word: \(alone)")
  case _ where word.hasPrefix("-"):
    refuse(
      "\(given) is none of its options, --tests and --dependency: a word that begins with \"-\" is read as one, so a path that does is given as \"./\(word)\""
    )
  default: files.append((word, reading))
  }
}
if files.isEmpty {
  if count == 0 { refuse("no word is given: \(noneRead)") }
  refuse("\"--tests\", word 1 of 1, has no file after it: \(noneRead)")
}
/// Whole, as its refusals are found in all of its tokens, and let go before the next is read.
func read(_ path: String) -> String {
  do {
    return try String(contentsOfFile: path, encoding: .utf8)
  } catch {
    stop("ciderui-lint: \(path): \(error)")
  }
}

// Each is read once before any is judged, so an unreadable one stops the run with its error alone: a file's refusals are
// written as it is judged, as those of all of them have no bound.
for (path, _) in files { _ = read(path) }
var status: Int32 = 0
for (path, reading) in files {
  let source = read(path)
  let findings =
    switch reading {
    case .site: siteFindings(source)
    case .tests: testFindings(source)
    case .dependency(let target, let dependent):
      dependencyFindings(source, target: target, dependent: dependent)
    }
  if findings.isEmpty { continue }
  status = 1
  let lines = findings.map { "\(path):\($0.line): error: \($0.problem): \($0.fix)\n" }
  FileHandle.standardError.write(Data(lines.joined().utf8))
}
exit(status)
