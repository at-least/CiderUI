import Foundation
import Repository
import Testing

@testable import generate

@Test(arguments: generatedFiles.map(\.path))
func eachGeneratedFileIsWhatTheGeneratorWritesNow(path: String) throws {
  let file = try #require(generatedFiles.first { $0.path == path })
  let want = try file.make().text
  // a Bool, so a failure prints the fix and not both files
  let isFresh = try repositoryFile(path) == want
  #expect(
    isFresh,
    "\(path) is stale: run swift run generate (in a new checkout after npm ci and npm run dist)")
}

@Test func theListHoldsEachFileThatNamesTheGenerator() throws {
  let named = try files(under: "", suffix: ".generated.swift").filter {
    try repositoryFile($0).prefix { $0 != "\n" }.contains("`swift run generate`")
  }
  #expect(!named.isEmpty, "no *.generated.swift names swift run generate in its first line")
  let unlisted = named.filter { path in !generatedFiles.contains { $0.path == path } }
  #expect(
    unlisted == [],
    "swift run generate does not write these, though their first line says so: add each to generatedFiles in Sources/generate/Generate.swift, or delete it"
  )
}

@Test func aGeneratedFileOfUnchangedTextIsNotRewritten() throws {
  let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
  try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
  defer { try? FileManager.default.removeItem(at: folder) }
  let path = folder.appendingPathComponent("A.generated.swift").path
  #expect(try writeIfChanged("let a = 1\n", toFile: path))
  let written = try FileManager.default.attributesOfItem(atPath: path)[.modificationDate] as? Date
  try FileManager.default.setAttributes(
    [.modificationDate: Date(timeIntervalSince1970: 0)], ofItemAtPath: path)
  #expect(try !writeIfChanged("let a = 1\n", toFile: path))
  let kept = try FileManager.default.attributesOfItem(atPath: path)[.modificationDate] as? Date
  #expect(written != nil, "the first write left no modification date")
  #expect(kept == Date(timeIntervalSince1970: 0), "the unchanged text was written again")
  #expect(try writeIfChanged("let a = 2\n", toFile: path))
  #expect(try String(contentsOfFile: path, encoding: .utf8) == "let a = 2\n")
}

@Test(arguments: [
  #"Inter"Bold.woff2"#, #"Inter\Bold.woff2"#, "Inter\"\u{301}Bold.woff2",
  "Inter\\\u{301}Bold.woff2",
])
func aFaceWhoseFileNameASwiftStringCannotHoldIsRefused(name: String) {
  #expect(
    throws: SpecError(
      description:
        "fonts/\(name): a face's file name is written into a Swift string literal, which \" and \\ would end or escape: rename the file"
    )
  ) {
    try fontsSource(faces: [FontFace(name: name, bytes: Data([0]))])
  }
}
