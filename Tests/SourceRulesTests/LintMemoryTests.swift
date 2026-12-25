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
  let folder = FileManager.default.temporaryDirectory.resolvingSymlinksInPath()
    .appending(path: "ciderui-lint-\(UUID())")
  try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: false)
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
