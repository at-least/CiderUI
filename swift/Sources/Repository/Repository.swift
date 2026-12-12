import Foundation

/// From this file's place, not the working directory, so the tools and tests run from any directory.
package let repositoryRoot = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
  .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent().path

package func repositoryFile(_ path: String) throws -> String {
  try String(contentsOfFile: repositoryRoot + "/" + path, encoding: .utf8)
}
