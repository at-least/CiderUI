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
/// left out.
package func files(under folder: String, suffix: String) throws -> [String] {
  let skipped: Set<String> = [".build", "node_modules", ".git", ".claude"]
  let place = folder.isEmpty ? repositoryRoot : repositoryRoot.appending(path: folder)
  // attributesOfItem, not fileExists(atPath:isDirectory:), whose pointer argument is unsafe (decision 134).
  let attributes = try? FileManager.default.attributesOfItem(atPath: place.path)
  guard attributes?[.type] as? FileAttributeType == .typeDirectory,
    let walk = FileManager.default.enumerator(atPath: place.path)
  else { throw MissingFolder(folder: folder) }
  var found: [String] = []
  while let path = walk.nextObject() as? String {
    let name = path.split(separator: "/").last.map(String.init) ?? path
    if skipped.contains(name) {
      walk.skipDescendants()
    } else if name.hasSuffix(suffix) {
      found.append(folder.isEmpty ? path : folder + "/" + path)
    }
  }
  return found.sorted()
}
