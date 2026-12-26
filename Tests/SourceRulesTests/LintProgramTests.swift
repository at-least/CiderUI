import Foundation
import Testing

/// Beside the test's own bundle, in the folder of what the build made.
private let tool: URL = {
  let bundle = Bundle(for: Marker.self).bundleURL
  let built = bundle.pathExtension == "xctest" ? bundle.deletingLastPathComponent() : bundle
  return built.appending(path: "ciderui-lint")
}()

private final class Marker {}

/// The files of a target and of those it depends on are read one after another, so a run holds as much for all of them as
/// for one, however each is read. Each is a long comment, whose text would be held, and code, whose tokens take many
/// times its text. The last alone holds a refusal, which shows that the run came to it.
@Test(arguments: [
  (before: [String](), said: "ciderui's class or id, written by its parts alone: use PillButton"),
  (["--tests"], "the kit writes no such class or id: "),
  (
    ["Page.swift", "--dependency", "Shared", "Site"],
    "ciderui's class or id, written by its parts alone: take it out of Shared and use PillButton"
  ),
])
func aRunsMemoryDoesNotFollowTheFilesItReads(before: [String], said: String) throws {
  let folder = try newFolder()
  defer { try? FileManager.default.removeItem(at: folder) }
  let comment = "/*" + String(repeating: "x", count: 1 << 20) + "*/\n"
  let code = (0..<100).map {
    "func row\($0)(name: String) -> [String] {\n  [name, \"\\(name.count + \($0)) rows\"]\n}\n"
  }.joined()
  let text = Data((comment + code).utf8)
  try text.write(to: folder.appending(path: "Page.swift"))
  // Names of one file, which the run reads anew by each.
  let files = (0..<72).map { "F\($0).swift" }
  for file in files {
    try FileManager.default.linkItem(
      at: folder.appending(path: "Page.swift"), to: folder.appending(path: file))
  }
  let name = before == ["--tests"] ? "cui-zzz" : "cui-pill-button"
  try Data("let planted = \"\(name)\"\n".utf8).write(to: folder.appending(path: "Last.swift"))
  let bound = 36 << 20
  #expect(files.count * text.count > 2 * bound)

  let run = try runMeasured(before + files + ["Last.swift"], in: folder)
  #expect(run.status == 1, "\(run.said)")
  #expect(run.said.hasPrefix("Last.swift:1: error: \"\(name)\": \(said)"), "\(run.said)")
  #expect(run.peak > 0, "the peak was not read")
  #expect(
    run.peak < bound,
    "ciderui-lint held \(run.peak >> 20) MB, over \(bound >> 20), of \(files.count) files of \(text.count >> 10) kB: hold one file at a time in Sources/ciderui-lint/main.swift"
  )
}

/// The refusals of a file are written as it is judged, in the order of the files: kept to the end, those of all of them
/// have no bound.
@Test func aRunsMemoryDoesNotFollowTheRefusalsItWrites() throws {
  let folder = try newFolder()
  defer { try? FileManager.default.removeItem(at: folder) }
  let refusals = 200
  try Data(String(repeating: "let planted = \"cui-pill-button\"\n", count: refusals).utf8)
    .write(to: folder.appending(path: "Page.swift"))
  // Of long names, as each refusal begins with its file's.
  let files = (0..<200).map { "\(String(repeating: "x", count: 200))\($0).swift" }
  for file in files {
    try FileManager.default.linkItem(
      at: folder.appending(path: "Page.swift"), to: folder.appending(path: file))
  }
  let bound = 30 << 20

  let run = try runMeasured(files, in: folder)
  #expect(run.status == 1)
  let refusal = try #require(run.said.firstMatch(of: /: error: .*\n/)).output
  let wanted = files.flatMap { file in (1...refusals).map { "\(file):\($0)\(refusal)" } }
  #expect(
    run.said == wanted.joined(),
    "got \(run.said.utf8.count) bytes that begin \(run.said.prefix(600)), and not each file's \(refusals) refusals in the order of the files"
  )
  #expect(run.peak > 0, "the peak was not read")
  #expect(
    run.peak < bound,
    "ciderui-lint held \(run.peak >> 20) MB, over \(bound >> 20), of \(wanted.count) refusals: write each file's as it is judged in Sources/ciderui-lint/main.swift"
  )
}

@Test func anUnreadableFileStopsTheRunWithItsErrorAlone() throws {
  let folder = try newFolder()
  defer { try? FileManager.default.removeItem(at: folder) }
  try Data("let planted = \"cui-pill-button\"\n".utf8)
    .write(to: folder.appending(path: "Page.swift"))
  try Data([0x2F, 0x2F, 0xFF, 0x0A]).write(to: folder.appending(path: "Latin.swift"))
  for unreadable in ["Latin.swift", "Absent.swift"] {
    let run = try runMeasured(["Page.swift", unreadable], in: folder)
    #expect(run.status == 2, "\(run.said)")
    #expect(run.said.hasPrefix("ciderui-lint: \(unreadable): "), "\(run.said)")
    #expect(!run.said.contains("Page.swift:1:"), "\(run.said)")
  }
}

struct WrongCommandLine {
  let words: [String]
  let said: String
}

private let anOptionAmongHundredsOfFiles: [String] =
  (0..<200).map { "Page\($0).swift" } + ["-v"] + (0..<200).map { "Row\($0).swift" }

private let wrongCommandLines: [WrongCommandLine] = [
  WrongCommandLine(
    words: [],
    said:
      "no word is given: it reads the files it is given and looks for none, so it would pass with none read"
  ),
  WrongCommandLine(
    words: ["--tests"],
    said:
      "\"--tests\", word 1 of 1, has no file after it: it reads the files it is given and looks for none, so it would pass with none read"
  ),
  WrongCommandLine(
    words: ["--dependency", "Shared", "Site", "Skip.swift"],
    said:
      "\"--dependency\", word 1 of 4, has no file of the site's own target before it: a dependency's files are read after those, and with none given the site's own would pass unread"
  ),
  WrongCommandLine(
    words: ["--dependency", "Shared", "Site"],
    said:
      "\"--dependency\", word 1 of 3, has no file of the site's own target before it: a dependency's files are read after those, and with none given the site's own would pass unread"
  ),
  WrongCommandLine(
    words: ["Page.swift", "--dependency"],
    said:
      "\"--dependency\", word 2 of 2, has no target after it: a refusal in a dependency's file names the target it is of and the dependent, the target that depends on that one"
  ),
  WrongCommandLine(
    words: ["Page.swift", "--dependency", "--dependency", "Shared", "Site", "Skip.swift"],
    said:
      "\"--dependency\", word 2 of 6, has no target after it: a refusal in a dependency's file names the target it is of and the dependent, the target that depends on that one"
  ),
  WrongCommandLine(
    words: ["Page.swift", "--dependency", "Shared"],
    said:
      "\"--dependency\", word 2 of 3, has no dependent after its target \"Shared\": a refusal in a dependency's file names the target it is of and the dependent, the target that depends on that one"
  ),
  WrongCommandLine(
    words: ["Page.swift", "--dependency", "Shared", "--dependency", "Names", "Site", "Skip.swift"],
    said:
      "\"--dependency\", word 2 of 7, has no dependent after its target \"Shared\": a refusal in a dependency's file names the target it is of and the dependent, the target that depends on that one"
  ),
  WrongCommandLine(
    words: ["Page.swift", "--dependency", "Shared", "Site"],
    said:
      "\"--dependency\", word 2 of 4, has no file after its target \"Shared\" and dependent \"Site\": it reads the files it is given and looks for none, so it would pass with none read"
  ),
  WrongCommandLine(
    words: [
      "Page.swift", "--dependency", "Shared", "Site", "--dependency", "Names", "Site", "Skip.swift",
    ],
    said:
      "\"--dependency\", word 2 of 8, has no file after its target \"Shared\" and dependent \"Site\": it reads the files it is given and looks for none, so it would pass with none read"
  ),
  WrongCommandLine(
    words: ["Page.swift", "--dependency", "", "Site", "Skip.swift"],
    said:
      "\"\", word 3 of 5, is empty and stands where the target is to be named: a refusal in a dependency's file names the target it is of and the dependent, the target that depends on that one"
  ),
  WrongCommandLine(
    words: ["Page.swift", "--dependency", "Shared", "", "Skip.swift"],
    said:
      "\"\", word 4 of 5, is empty and stands where the dependent is to be named: a refusal in a dependency's file names the target it is of and the dependent, the target that depends on that one"
  ),
  WrongCommandLine(
    words: ["--tests", "Markup.swift", "--dependency", "Shared", "Site", "Skip.swift"],
    said:
      "\"--dependency\", word 3 of 6, after --tests: a test target's files are read alone"
  ),
  WrongCommandLine(
    words: ["Page.swift", "--tests", "Markup.swift"],
    said:
      "\"--tests\", word 2 of 3, is not the first word: a test target's files are read alone"
  ),
  WrongCommandLine(
    words: ["--test", "Markup.swift"],
    said:
      "\"--test\", word 1 of 2, is none of its options, --tests and --dependency: a word that begins with \"-\" is read as one, so a path that does is given as \"./--test\""
  ),
  WrongCommandLine(
    words: anOptionAmongHundredsOfFiles,
    said:
      "\"-v\", word 201 of 401, is none of its options, --tests and --dependency: a word that begins with \"-\" is read as one, so a path that does is given as \"./-v\""
  ),
]

/// Who changes Plugins/CiderLint/plugin.swift reads the line in a site's build, where the command does not stand: so it
/// says which word is wrong and where among the words, and never the words whole.
@Test(arguments: wrongCommandLines)
func aWrongCommandLineIsRefusedByTheWordThatIsWrong(_ wrong: WrongCommandLine) throws {
  let folder = try newFolder()
  defer { try? FileManager.default.removeItem(at: folder) }
  let run = try runMeasured(wrong.words, in: folder)
  #expect(run.status == 2, "\(run.said)")
  #expect(
    run.said
      == "ciderui-lint: \(wrong.said); call ciderui-lint (--tests <path>... | <path>... [--dependency <target> <dependent> <path>...]...)\n"
  )
}

/// SwiftPM takes a target whose name begins with "-", and a refusal names it as the manifest does.
@Test func aTargetWhoseNameBeginsWithAHyphenIsNamedAsItIsGiven() throws {
  let folder = try newFolder()
  defer { try? FileManager.default.removeItem(at: folder) }
  try Data("let page = 1\n".utf8).write(to: folder.appending(path: "Page.swift"))
  try Data("let planted = \"cui-skip\"\n".utf8).write(to: folder.appending(path: "Skip.swift"))
  for (target, dependent) in [("-Shared", "Site"), ("Shared", "-Site"), ("--test", "-v")] {
    let run = try runMeasured(
      ["Page.swift", "--dependency", target, dependent, "Skip.swift"], in: folder)
    #expect(run.status == 1, "\(run.said)")
    #expect(
      run.said
        == "Skip.swift:1: error: \"cui-skip\": ciderui's class or id, written by its parts alone: take it out of \(target) and use GlobalNav in a target that depends on CiderSite or CiderConsole, as \(target) does not (\(dependent) depends on \(target), directly or through another target)\n"
    )
  }
}

private func newFolder() throws -> URL {
  let folder = FileManager.default.temporaryDirectory.resolvingSymlinksInPath()
    .appending(path: "ciderui-lint-\(UUID())")
  try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: false)
  return folder
}

private struct MeasuredRun {
  let status: Int32
  let said: String
  /// The most memory the program held, in bytes.
  let peak: Int
}

private func runMeasured(_ arguments: [String], in folder: URL) throws -> MeasuredRun {
  let output = folder.appending(path: "output")
  try Data().write(to: output)
  let written = try FileHandle(forWritingTo: output)
  let process = Process()
  process.currentDirectoryURL = folder
  process.standardOutput = written
  process.standardError = written
  #if os(Linux)
    process.executableURL = tool
    process.arguments = arguments
    try process.run()
    var peak = 0
    while process.isRunning {
      peak = max(peak, peakSoFar(of: process) ?? 0)
      Thread.sleep(forTimeInterval: 0.002)
    }
    let said = try String(contentsOf: output, encoding: .utf8)
  #else
    process.executableURL = URL(filePath: "/usr/bin/time")
    process.arguments = ["-l", "-o", "measured", tool.path] + arguments
    try process.run()
    process.waitUntilExit()
    let said = try String(contentsOf: output, encoding: .utf8)
    let measured = try String(contentsOf: folder.appending(path: "measured"), encoding: .utf8)
    let peak =
      measured.firstMatch(of: /(\d+)\s+maximum resident set size/).flatMap { Int($0.output.1) } ?? 0
  #endif
  return MeasuredRun(status: process.terminationStatus, said: said, peak: peak)
}

#if os(Linux)
  /// As Linux counts it since the program began, so the last reading before the end misses what was reached after it
  /// alone. `nil` before the program has begun, while the process holds these tests' own memory, which the count that a
  /// parent is given of an ended child (`ru_maxrss`) has in it, and once it has ended.
  private func peakSoFar(of process: Process) -> Int? {
    let entry = "/proc/\(process.processIdentifier)"
    let program = try? FileManager.default.destinationOfSymbolicLink(atPath: entry + "/exe")
    let status = try? String(contentsOfFile: entry + "/status", encoding: .utf8)
    guard program == tool.resolvingSymlinksInPath().path else { return nil }
    return status?.firstMatch(of: /VmHWM:\s+(\d+) kB/).flatMap { Int($0.output.1) }.map {
      $0 * 1024
    }
  }
#endif
