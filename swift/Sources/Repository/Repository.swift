import Foundation

/// From this file's place, not the working directory, so the tools and tests run from any directory.
/// The one name of the repository's root in Swift: every tool and test reads its files under it.
package let repositoryRoot = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
  .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()

package func repositoryFile(_ path: String) throws -> String {
  try String(contentsOf: repositoryRoot.appending(path: path), encoding: .utf8)
}
