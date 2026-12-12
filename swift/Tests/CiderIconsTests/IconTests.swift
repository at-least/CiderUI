import Foundation
import Repository
import Testing

@testable import generate

@Test func theGeneratedFileIsWhatTheGeneratorWritesNow() throws {
  let want = try readLucide(root: repositoryRoot).source
  let got = try repositoryFile(lucidePath)
  // a Bool, so a failure prints the fix and not both files
  let isFresh = got == want
  #expect(isFresh, "\(lucidePath) is stale: run swift run generate")
}

@Test func theIconsAreOfTheLucideStaticPackageLockPins() throws {
  let lock = try JSONSerialization.jsonObject(with: Data(repositoryFile("package-lock.json").utf8))
  let packages = try #require((lock as? [String: Any])?["packages"] as? [String: Any])
  let pinned = try #require(packages["node_modules/lucide-static"] as? [String: Any])
  #expect(try readLucide(root: repositoryRoot).version == pinned["version"] as? String)
}

/// Decision 88.
@Test func everyIconIsEmittedIntoItsCaller() throws {
  let lucide = try readLucide(root: repositoryRoot)
  let functions = lucide.source.components(separatedBy: "public static func ").count - 1
  let emitted =
    lucide.source.components(separatedBy: "@_alwaysEmitIntoClient\n  public static func ").count - 1
  #expect(functions == lucide.icons.count)
  #expect(emitted == functions)
}

@Test func anIconKeepsLucidesElements() throws {
  let icons = try lucideIcons(
    #"{"x-shape": [["polyline", {"points": "1 2 3 4"}], ["ellipse", {"ry": "4", "cx": ".5", "cy": "-2", "rx": "3"}], ["circle", {"cx": "1", "cy": "1", "r": "1", "fill": "currentColor"}], ["circle", {"r": "2", "fill": "none"}], ["line", {"x1": "1", "y1": "2", "x2": "3", "y2": "4"}]]}"#
  )
  #expect(
    icons.flatMap(\.shapes).map(\.call) == [
      #"Polyline(points: "1 2 3 4", fileID: fileID, line: line)"#,
      "Ellipse(cx: 0.5, cy: -2, rx: 3, ry: 4, fileID: fileID, line: line)",
      "Circle(cx: 1, cy: 1, r: 1, fill: .currentColor, fileID: fileID, line: line)",
      "Circle(r: 2, fill: .noPaint, fileID: fileID, line: line)",
      "Line(x1: .number(1), y1: .number(2), x2: .number(3), y2: .number(4), fileID: fileID, line: line)",
    ])
  #expect(icons.map(\.swiftName) == ["xShape"])
}

@Test func aNameThatIsASwiftKeywordIsWrittenInBackquotes() throws {
  let icons = try lucideIcons(#"{"repeat": [["path", {"d": "M0"}]]}"#)
  #expect(icons.map(\.swiftName) == ["`repeat`"])
}

@Test func aStringsEscapesAreReadAsJSONWritesThem() throws {
  let icons = try lucideIcons(#"{"a": [["path", {"d": "M0\u00e9\/"}]]}"#)
  #expect(icons.flatMap(\.shapes).map(\.call) == [#"Path(d: "M0é/", fileID: fileID, line: line)"#])
}

@Test(arguments: [
  (#"{"Bad": [["path", {"d": "M0"}]]}"#, "Bad: not a Lucide name a Swift identifier can carry"),
  (#"{"2x": [["path", {"d": "M0"}]]}"#, "2x: not a Lucide name a Swift identifier can carry"),
  (#"{"a-": [["path", {"d": "M0"}]]}"#, "a-: not a Lucide name a Swift identifier can carry"),
  (#"{"a": [["text", {"x": "0"}]]}"#, "a: <text> is no element of TypedHTML's SVG subset"),
  (
    ##"{"a": [["path", {"d": "M0\"#"}]]}"##,
    ##"a: <path>'s d "M0"#" is not a value its type takes"##
  ),
  (#"{"a": [["path", {"d": "M0#"}]]}"#, #"a: <path>'s d "M0#" is not a value its type takes"#),
  (#"{"a": [["circle", {"r": "1e3"}]]}"#, #"a: <circle>'s r "1e3" is not a value its type takes"#),
  (#"{"a": [["circle", {"r": "1."}]]}"#, #"a: <circle>'s r "1." is not a value its type takes"#),
  (
    #"{"a": [["circle", {"r": "1.2.3"}]]}"#,
    #"a: <circle>'s r "1.2.3" is not a value its type takes"#
  ),
  (
    #"{"a": [["circle", {"r": "1", "fill": "red"}]]}"#,
    #"a: <circle>'s fill "red" is not a value its type takes"#
  ),
  (
    #"{"a": [["path", {"d": "M0", "stroke": "red"}]]}"#,
    "a: <path>'s stroke is not an attribute it types"
  ),
  (#"{"a": []}"#, "a: no elements"),
  (
    #"{"x-1": [["path", {"d": "M0"}]], "x1": [["path", {"d": "M0"}]]}"#,
    "x1 and x-1 are both Lucide.x1"
  ),
  (
    #"{"a": [["path", {"d": "M0"}]]} x"#,
    "icon-nodes.json at byte 31: text after the value"
  ),
  (
    #"{"a": [["path", {"d": "M0\nL1"}]]}"#, "a: <path>'s d \"M0\nL1\" is not a value its type takes"
  ),
  (
    #"{"a": [["path", {"d": "M0\rL1"}]]}"#, "a: <path>'s d \"M0\rL1\" is not a value its type takes"
  ),
])
func theGeneratorRefusesWhatItCannotWrite(json: String, want: String) {
  let error = #expect(throws: SpecError.self) { try lucideIcons(json) }
  #expect(error?.description == want)
}
