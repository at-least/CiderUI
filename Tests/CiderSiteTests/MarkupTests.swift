import Foundation
import Repository
import Testing

@testable import examples

struct StartTag {
  let name: String
  let attributes: [(name: String, value: String)]

  var classes: [String] {
    attributes.first { $0.name == "class" }?.value.split(separator: " ").map(String.init) ?? []
  }
}

func startTags(in markup: String) -> [StartTag] {
  var tags: [StartTag] = []
  var rest = Substring(markup)
  while let open = rest.firstIndex(of: "<") {
    rest = rest[rest.index(after: open)...]
    guard let first = rest.first, first.isLetter else { continue }
    let name = rest.prefix { !$0.isWhitespace && $0 != ">" && $0 != "/" }
    rest = rest.dropFirst(name.count)
    var attributes: [(String, String)] = []
    while true {
      rest = rest.drop { $0.isWhitespace || $0 == "/" }
      guard let next = rest.first, next != ">" else { break }
      let attribute = rest.prefix { !$0.isWhitespace && $0 != "=" && $0 != ">" }
      guard !attribute.isEmpty else {
        rest = rest.dropFirst()
        continue
      }
      rest = rest.dropFirst(attribute.count)
      var value = Substring("")
      if rest.first == "=", rest.dropFirst().first == "\"" {
        rest = rest.dropFirst(2)
        value = rest.prefix { $0 != "\"" }
        rest = rest.dropFirst(value.count + 1)
      }
      attributes.append((String(attribute), String(value)))
    }
    tags.append(StartTag(name: String(name), attributes: attributes))
  }
  return tags
}

private func markup(of set: String) throws -> [(path: String, tags: [StartTag])] {
  try everyExample.filter { $0.path.hasPrefix("components/\(set)/") }.map {
    ($0.path, startTags(in: try $0.markup()))
  }
}

@Test func startTagsReadAQuotedGreaterThanAndABareAttribute() throws {
  let tags = startTags(in: #"<p class="a [&>svg]:b c" hidden data-x="1"><svg/><br = x>t</p>"#)
  #expect(tags.map(\.name) == ["p", "svg", "br"])
  let p = try #require(tags.first)
  #expect(p.classes == ["a", "[&>svg]:b", "c"])
  #expect(p.attributes.map(\.name) == ["class", "hidden", "data-x"])
  #expect(p.attributes.last?.value == "1")
}

struct NoKitClass: Error, CustomStringConvertible {
  let folder: String
  var description: String { "no stylesheet under \(folder) names a cui- class: was it moved?" }
}

private func classesNamed(in folder: String, depth: Int) throws -> Set<String> {
  var names: Set<String> = []
  var entries = [repositoryRoot.appending(path: folder)]
  for _ in 0...depth {
    entries = try entries.flatMap { url -> [URL] in
      let attributes = try? FileManager.default.attributesOfItem(atPath: url.path)
      guard attributes?[.type] as? FileAttributeType == .typeDirectory else { return [] }
      return try FileManager.default.contentsOfDirectory(atPath: url.path).map {
        url.appendingPathComponent($0)
      }
    }
  }
  for file in entries where file.pathExtension == "css" {
    let css = try String(contentsOf: file, encoding: .utf8).replacing(/\/\*[\s\S]*?\*\//, with: "")
    names.formUnion(
      css.matches(of: /(?:\.|@utility\s+)(cui-[a-zA-Z0-9-]+)/).map { String($0.output.1) })
  }
  guard !names.isEmpty else { throw NoKitClass(folder: folder) }
  return names
}

private func editDistance(_ a: String, _ b: String) -> Int {
  let a = Array(a)
  let b = Array(b)
  var row = Array(0...b.count)
  for i in 1...max(a.count, 1) where !a.isEmpty {
    var next = [i] + Array(repeating: 0, count: b.count)
    for j in 1...max(b.count, 1) where !b.isEmpty {
      next[j] = min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1))
    }
    row = next
  }
  return row[b.count]
}

@Test(arguments: [("site", "console"), ("console", "site")])
func eachKitClassAnExampleWritesIsOneOfItsSets(set: String, other: String) throws {
  let classes = try classesNamed(in: "components/\(set)", depth: 1)
    .union(
      classesNamed(in: "styles", depth: 0).subtracting(
        classesNamed(in: "components/\(other)", depth: 1))
    )
  var refused: [String] = []
  for (path, tags) in try markup(of: set) {
    for tag in tags {
      for name in tag.classes where name.hasPrefix("cui-") && !classes.contains(name) {
        let nearest =
          classes.min { (editDistance(name, $0), $0) < (editDistance(name, $1), $1) } ?? ""
        refused.append("\(path): <\(tag.name) class=\"\(name)\">, nearest \(nearest)")
      }
    }
  }
  #expect(
    refused == [],
    "a class no stylesheet of the \(set) set names: write the set's Kit constant (Sources/Cider*/Kit.swift)"
  )
}

@Test(arguments: ["site", "console"])
func noExampleWritesAThemeSlotsUtility(set: String) throws {
  var slots: [String] = []
  for (path, tags) in try markup(of: set) {
    for tag in tags {
      for name in tag.classes where name.contains("-(--cui-c-") {
        slots.append("\(path): \(name)")
      }
    }
  }
  #expect(
    slots == [],
    "write the utility of the color's name the set binds (theme.css's --cui-set-*), not of its slot"
  )
}

@Test(arguments: ["site", "console"])
func eachDataValueOnAKitClassIsOneThatClassSelects(set: String) throws {
  let read = dataValuesNoRuleSelects(
    css: try repositoryFile("dist/\(set).css"),
    markup: try markup(of: set))
  #expect(read.rules > 0, "no data-* selector read from dist/\(set).css")
  #expect(
    read.unread == [],
    "dist/\(set).css has [data-*] selectors not on a .cui- class's compound, which this test does not read: read their form in dataValuesNoRuleSelects"
  )
  #expect(
    read.unselected == [],
    "a data-* value no rule of the element's classes in dist/\(set).css selects: give the part's enum a case the stylesheet selects, or the stylesheet a rule for it"
  )
}

@Test func aDataValueOfADrawingNameNoRuleOfTheSetNamesIsRefused() {
  let read = dataValuesNoRuleSelects(
    css: ".cui-a[data-variant=filled]{color:red}",
    markup: [
      (
        "planted.html",
        startTags(
          in:
            #"<a class="cui-a" data-variant="filled" data-color="error" data-confirm-color="x"><b class="cui-a" data-variant="danger">"#
        )
      )
    ])
  #expect(
    read.unselected == [
      #"planted.html: <a class="cui-a" data-color="error">: none of its classes takes data-color"#,
      #"planted.html: <b class="cui-a" data-variant="danger">: cui-a takes "filled""#,
    ])
}

/// What `eachDataValueOnAKitClassIsOneThatClassSelects` finds. A name of `drawingNames`, or one a rule of the sheet
/// names, is read on every element of a kit class, so a value no rule selects draws the default silently and is
/// refused; any other attribute is the page's own (a button's `ScriptData`, a confirm's script data) and not read.
func dataValuesNoRuleSelects(css: String, markup: [(path: String, tags: [StartTag])])
  -> (
    unread: [String], unselected: [String], rules: Int
  )
{
  var selected: Set<String> = []
  var named: Set<String> = drawingNames
  var takes: [String: Set<String>] = [:]
  let compounds = css.matches(
    of: /\.(cui-[a-z0-9-]+)((?:\.cui-[a-z0-9-]+)*)((?:\[data-[a-z-]+(?:=[^\]]*)?\])+)/)
  let read = compounds.map { $0.range }
  let unread = css.matches(of: /\[data-([a-z-]+)/).filter { attribute in
    !["label", "empty"].contains(attribute.output.1)
      && !read.contains { $0.contains(attribute.range.lowerBound) }
  }.map { attribute in
    let from =
      css.index(attribute.range.lowerBound, offsetBy: -40, limitedBy: css.startIndex)
      ?? css.startIndex
    return String(css[from..<attribute.range.upperBound])
  }
  for selector in compounds {
    let classes =
      [String(selector.output.1)]
      + selector.output.2.split(separator: ".").map(String.init)
    for attribute in selector.output.3.matches(of: /\[(data-[a-z-]+)(?:=([^\]]*))?\]/) {
      let name = String(attribute.output.1)
      named.insert(name)
      let value = attribute.output.2.map {
        $0.trimmingCharacters(in: CharacterSet(charactersIn: "\""))
      }
      for owner in classes {
        selected.insert("\(owner) \(name)=\(value ?? "*")")
        takes["\(owner) \(name)", default: []].insert(value.map { "\"\($0)\"" } ?? "any value")
      }
    }
  }
  var unselected: [String] = []
  for (path, tags) in markup {
    for tag in tags {
      let kit = tag.classes.filter { $0.hasPrefix("cui-") }
      guard !kit.isEmpty else { continue }
      for (name, value) in tag.attributes where named.contains(name) {
        let taken = kit.contains {
          selected.contains("\($0) \(name)=\(value)") || selected.contains("\($0) \(name)=*")
        }
        if !taken {
          let offered = kit.compactMap { owner in
            takes["\(owner) \(name)"].map {
              "\(owner) takes \($0.sorted().joined(separator: ", "))"
            }
          }
          unselected.append(
            "\(path): <\(tag.name) class=\"\(kit.joined(separator: " "))\" \(name)=\"\(value)\">: "
              + (offered.isEmpty
                ? "none of its classes takes \(name)" : offered.joined(separator: "; ")))
        }
      }
    }
  }
  return (unread, unselected, compounds.count)
}

/// The data-* names a part writes for its look, each value of which draws through a rule of its own.
let drawingNames: Set<String> = ["data-variant", "data-size", "data-color", "data-state"]

/// `eachKitClassAnExampleWritesIsOneOfItsSets` reads a class's set off its folder.
@Test func noClassIsNamedByBothSetsParts() throws {
  let both = try classesNamed(in: "components/site", depth: 1)
    .intersection(classesNamed(in: "components/console", depth: 1))
  #expect(
    both.sorted() == [], "a class is one set's: rename it, or move it to the root's stylesheets")
}
