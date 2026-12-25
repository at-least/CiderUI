import Foundation
import Repository
import Testing

@testable import generate

/// The one entry of package-lock.json's `packages` this file reads.
private struct PackageLock: Decodable {
  struct Packages: Decodable {
    let lucide: PackageVersion

    enum CodingKeys: String, CodingKey {
      case lucide = "node_modules/lucide-static"
    }
  }

  let packages: Packages
}

@Test func theIconsAreOfTheLucideStaticPackageLockPins() throws {
  let lock = try JSONDecoder().decode(
    PackageLock.self, from: Data(repositoryFile("package-lock.json").utf8))
  #expect(try readLucide().version == lock.packages.lucide.version)
}

/// Decision 88.
@Test func everyIconIsEmittedIntoItsCaller() throws {
  let lucide = try readLucide()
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

@Test func theIconsAreInTheOrderOfTheirNames() throws {
  let icons = try lucideIcons(
    #"{"b": [["path", {"d": "M0"}]], "a-1": [["path", {"d": "M0"}]], "a": [["path", {"d": "M0"}]]}"#
  )
  #expect(icons.map(\.name) == ["a", "a-1", "b"])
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
    "icon-nodes.json is not JSON: install it again with npm ci"
  ),
  (#"[["path", {"d": "M0"}]]"#, "icon-nodes.json is not an object of icons"),
  (#"{"a": {"path": "M0"}}"#, "a: icon-nodes.json holds no list of elements for it"),
  (#"{"a": null}"#, "a: icon-nodes.json holds no list of elements for it"),
  (
    #"{"b": [["path", {"d": "M0"}], ["path"]]}"#,
    "b: element 2 in icon-nodes.json is not [tag, {attributes}]"
  ),
  (
    #"{"a": [["path", {"d": "M0"}, "M1"]]}"#,
    "a: element 1 in icon-nodes.json is not [tag, {attributes}]"
  ),
  (#"{"a": ["path"]}"#, "a: element 1 in icon-nodes.json is not [tag, {attributes}]"),
  (#"{"a": [["circle", {"r": 1}]]}"#, "a: element 1's r in icon-nodes.json is not a string"),
  (
    #"{"a": [["path", {"d": "M0\nL1"}]]}"#, "a: <path>'s d \"M0\nL1\" is not a value its type takes"
  ),
  (
    #"{"a": [["path", {"d": "M0\rL1"}]]}"#, "a: <path>'s d \"M0\rL1\" is not a value its type takes"
  ),
  (
    #"{"a": [["path", {"d": "M0\r\nL1"}]]}"#,
    "a: <path>'s d \"M0\r\nL1\" is not a value its type takes"
  ),
  (
    #"{"a": [["path", {"d": "M0\b"}]]}"#, "a: <path>'s d \"M0\u{8}\" is not a value its type takes"
  ),
])
func theGeneratorRefusesWhatItCannotWrite(json: String, want: String) {
  let error = #expect(throws: SpecError.self) { try lucideIcons(json) }
  #expect(error?.description == want)
}

@Test(arguments: [
  (
    #"{"name": "lucide-static", "vers"#,
    "node_modules/lucide-static/package.json is not JSON: install it again with npm ci"
  ),
  ("", "node_modules/lucide-static/package.json is not JSON: install it again with npm ci"),
  (
    #"{"name": "lucide-static"}"#,
    "node_modules/lucide-static/package.json names no version: install it again with npm ci"
  ),
  (
    #"{"version": 1}"#,
    "node_modules/lucide-static/package.json names no version: install it again with npm ci"
  ),
  (
    #"["1.0.0"]"#,
    "node_modules/lucide-static/package.json names no version: install it again with npm ci"
  ),
])
func aLucidePackageThatIsNotJSONIsToldFromOneThatNamesNoVersion(json: String, want: String) {
  let error = #expect(throws: SpecError.self) { try lucideVersion(json) }
  #expect(error?.description == want)
}
