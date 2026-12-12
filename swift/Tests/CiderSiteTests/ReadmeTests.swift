import Foundation
import Repository
import Testing

@testable import examples

@Test func readmesExamplesAreTheExampleFilesTheAcceptanceTestsCompile() throws {
  let readme = try repositoryFile("README.md")
  let blocks = readme.components(separatedBy: "```swift\n").dropFirst().map {
    $0.components(separatedBy: "```").first
  }
  let examples = try [
    "ReadmeExample.swift", "ReadmeServedFilesExample.swift", "ReadmeConsoleExample.swift",
  ].map {
    try repositoryFile("swift/Tests/AcceptanceTests/\($0)")
  }
  #expect(
    blocks == examples,
    "README.md's swift blocks, in order, are the files of swift/Tests/AcceptanceTests named here: copy each file into its block"
  )
}
