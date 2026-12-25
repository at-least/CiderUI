package import Foundation

/// From this file's place, not the working directory, so the tools and tests run from any directory.
package let repositoryRoot = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
  .deletingLastPathComponent().deletingLastPathComponent()

package func repositoryFile(_ path: String) throws -> String {
  try String(contentsOf: repositoryRoot.appending(path: path), encoding: .utf8)
}

struct MissingFolder: Error, CustomStringConvertible {
  let folder: String
  var description: String { "no folder \(folder) in the repository, whose files are read" }
}

/// Each file under the folder whose name ends in `suffix`, its subfolders' too, as SwiftPM compiles those: by its path
/// from the root, in the order of the paths. `""` is the root; what a tool puts into it (packages, builds, worktrees) is
/// left out. A folder that is not there is a `MissingFolder`, and one that may not be read is Foundation's error, which
/// names it: `contentsOfDirectory` throws it, where `enumerator(atPath:)` gives an empty list.
package func files(
  under folder: String, suffix: String, in root: URL = repositoryRoot
) throws -> [String] {
  let skipped: Set<String> = [".build", "node_modules", ".git", ".claude"]
  let place = { (path: String) in path.isEmpty ? root.path : root.appending(path: path).path }
  let isThere: Bool
  do {
    isThere = try isFolder(place(folder))
  } catch let error as CocoaError where error.code == .fileReadNoSuchFile {
    isThere = false
  }
  guard isThere else { throw MissingFolder(folder: folder) }
  var found: [String] = []
  var left = [folder]
  while let next = left.popLast() {
    for name in try FileManager.default.contentsOfDirectory(atPath: place(next))
    where !skipped.contains(name) {
      let path = next.isEmpty ? name : next + "/" + name
      if try isFolder(place(path)) {
        left.append(path)
      } else if name.hasSuffix(suffix) {
        found.append(path)
      }
    }
  }
  return found.sorted()
}

/// attributesOfItem, not fileExists(atPath:isDirectory:), whose pointer argument is unsafe (decision 134).
private func isFolder(_ path: String) throws -> Bool {
  let attributes = try FileManager.default.attributesOfItem(atPath: path)
  return attributes[.type] as? FileAttributeType == .typeDirectory
}

/// Whether the text was written. A file that holds its bytes already is left as it is, so that its stat stays: a build
/// does not compile its module again, and SwiftPM's `git status`, run by each later build's manifest load, does not open
/// it. The bytes, as `==` of two Strings takes two spellings of é for one. A file that is not there is written, and one
/// that cannot be read is Foundation's error, which names it.
package func writeIfChanged(_ text: String, to file: URL) throws -> Bool {
  let bytes = Data(text.utf8)
  do {
    if try Data(contentsOf: file) == bytes { return false }
  } catch let error as CocoaError where error.code == .fileReadNoSuchFile {
    // written below, as a new file
  }
  try bytes.write(to: file, options: .atomic)
  return true
}

/// What the `main()` of a program of this repository does with the work it is there for: an error that the work throws is
/// written to stderr in its own words and ends the program with status 1. Thrown out of `main()` it would end it as a crash,
/// "Fatal error: Error raised at top level" and a stack.
package func runAsProgram(_ work: () throws -> Void) {
  do {
    try work()
  } catch {
    FileHandle.standardError.write(Data("\(error)\n".utf8))
    exit(1)
  }
}
