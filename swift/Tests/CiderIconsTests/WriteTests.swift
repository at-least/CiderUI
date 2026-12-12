import Foundation
import Testing

@testable import generate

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

@Test(arguments: [#"Inter"Bold.woff2"#, #"Inter\Bold.woff2"#])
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
