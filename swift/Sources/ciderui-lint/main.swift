import CiderLintRules
import Foundation
import SourceRules

let arguments = Array(CommandLine.arguments.dropFirst())
if arguments.isEmpty || arguments.contains(where: { $0.hasPrefix("-") }) {
  FileHandle.standardError.write(Data("usage: ciderui-lint <path>...\n".utf8))
  exit(2)
}
// Every file is read before any is judged, so an unreadable one stops the run with its error alone.
var sources: [(path: String, text: String)] = []
for path in arguments {
  do {
    sources.append((path, try String(contentsOfFile: path, encoding: .utf8)))
  } catch {
    FileHandle.standardError.write(Data("ciderui-lint: \(path): \(error)\n".utf8))
    exit(2)
  }
}
let lines = sources.flatMap { source in
  siteFindings(source.text).map { "\(source.path):\($0.line): error: \($0.problem): \($0.fix)\n" }
}
FileHandle.standardError.write(Data(lines.joined().utf8))
exit(lines.isEmpty ? 0 : 1)
