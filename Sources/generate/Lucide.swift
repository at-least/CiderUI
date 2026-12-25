import Foundation
import Repository

struct LucideSpec {
  let version: String
  let icons: [LucideIcon]

  var source: String {
    var out = """
      \(generatedHeader(from: "npm's lucide-static \(version)"))

      public import TypedHTML

      extension Lucide {

      """
    for (index, icon) in icons.enumerated() {
      if index > 0 { out += "\n" }
      out += """
          @_alwaysEmitIntoClient
          public static func \(icon.swiftName)(
            class: [Class] = [], fileID: StaticString = #fileID, line: UInt = #line
          ) -> SVG {
            icon(
              class: `class`, fileID: fileID, line: line,
              shapes: [

        """
      for shape in icon.shapes {
        out += "        \(shape.call),\n"
      }
      out += """
              ])
          }

        """
    }
    out += "}\n"
    return out
  }
}

struct LucideIcon {
  let name: String
  let shapes: [LucideShape]

  var swiftName: String {
    let words = name.split(separator: "-").map(String.init)
    let camel =
      words[0] + words.dropFirst().map { $0.prefix(1).uppercased() + $0.dropFirst() }.joined()
    return swiftKeywords.contains(camel) ? "`\(camel)`" : camel
  }
}

struct LucideShape {
  let type: String
  let arguments: [(label: String, value: String)]

  var call: String {
    let written = arguments.map { "\($0.label): \($0.value)" } + ["fileID: fileID", "line: line"]
    return "\(type)(\(written.joined(separator: ", ")))"
  }
}

let swiftKeywords: Set<String> = [
  "associatedtype", "class", "deinit", "enum", "extension", "fileprivate", "func", "import", "init",
  "inout", "internal", "let", "open", "operator", "private", "precedencegroup", "protocol",
  "public",
  "rethrows", "static", "struct", "subscript", "typealias", "var", "break", "case", "catch",
  "continue", "default", "defer", "do", "else", "fallthrough", "for", "guard", "if", "in", "repeat",
  "return", "throw", "switch", "where", "while", "Any", "as", "await", "false", "is", "nil", "self",
  "Self", "super", "throws", "true", "try",
]

enum LucideValue {
  case number
  case length
  case string
  case paint
}

let lucideElements: [String: (type: String, attributes: [(String, LucideValue)])] = [
  "path": ("Path", [("d", .string)]),
  "circle": ("Circle", [("cx", .number), ("cy", .number), ("r", .number), ("fill", .paint)]),
  "ellipse": ("Ellipse", [("cx", .number), ("cy", .number), ("rx", .number), ("ry", .number)]),
  "rect": (
    "Rect",
    [
      ("x", .number), ("y", .number), ("width", .number), ("height", .number), ("rx", .number),
      ("ry", .number),
    ]
  ),
  "line": ("Line", [("x1", .length), ("y1", .length), ("x2", .length), ("y2", .length)]),
  "polyline": ("Polyline", [("points", .string)]),
  "polygon": ("Polygon", [("points", .string)]),
]

func readLucide() throws -> LucideSpec {
  let package = repositoryRoot.path + "/node_modules/lucide-static/"
  guard FileManager.default.fileExists(atPath: package + "icon-nodes.json") else {
    throw SpecError(description: "node_modules/lucide-static is not installed: run npm ci")
  }
  let icons = try String(contentsOfFile: package + "icon-nodes.json", encoding: .utf8)
  let manifest = try String(contentsOfFile: package + "package.json", encoding: .utf8)
  return LucideSpec(version: try lucideVersion(manifest), icons: try lucideIcons(icons))
}

func lucideVersion(_ json: String) throws -> String {
  do {
    return try JSONDecoder().decode(PackageVersion.self, from: Data(json.utf8)).version
  } catch DecodingError.dataCorrupted(let context) where context.codingPath.isEmpty {
    throw SpecError(
      description:
        "node_modules/lucide-static/package.json is not JSON: install it again with npm ci")
  } catch is DecodingError {
    throw SpecError(
      description:
        "node_modules/lucide-static/package.json names no version: install it again with npm ci")
  }
}

/// Of a package.json, or of a package's entry in package-lock.json.
struct PackageVersion: Decodable {
  let version: String
}

/// An element of an icon in icon-nodes.json: `["path", {"d": "M0 0"}]`.
private struct IconNode: Decodable {
  let tag: String
  let attributes: [String: String]

  init(from decoder: any Decoder) throws {
    var pair = try decoder.unkeyedContainer()
    tag = try pair.decode(String.self)
    attributes = try pair.decode([String: String].self)
    guard pair.isAtEnd else {
      throw DecodingError.dataCorruptedError(
        in: pair, debugDescription: "more than a tag and its attributes")
    }
  }
}

private func iconNodes(_ json: String) throws -> [String: [IconNode]] {
  do {
    return try JSONDecoder().decode([String: [IconNode]].self, from: Data(json.utf8))
  } catch DecodingError.dataCorrupted(let context) where context.codingPath.isEmpty {
    throw SpecError(description: "icon-nodes.json is not JSON: install it again with npm ci")
  } catch DecodingError.typeMismatch(_, let context), DecodingError.valueNotFound(_, let context),
    DecodingError.keyNotFound(_, let context), DecodingError.dataCorrupted(let context)
  {
    throw misshapen(context)
  }
}

/// The icon's name is in a `DecodingError`'s `codingPath` alone: the name, the element's place, then 0 for its tag or 1
/// for its attributes, then the attribute.
private func misshapen(_ context: DecodingError.Context) -> SpecError {
  let path = context.codingPath
  guard let name = path.first?.stringValue else {
    return SpecError(description: "icon-nodes.json is not an object of icons")
  }
  guard let place = path.dropFirst().first?.intValue else {
    return SpecError(description: "\(name): icon-nodes.json holds no list of elements for it")
  }
  if let attribute = path.dropFirst(3).first?.stringValue {
    return SpecError(
      description: "\(name): element \(place + 1)'s \(attribute) in icon-nodes.json is not a string"
    )
  }
  return SpecError(
    description: "\(name): element \(place + 1) in icon-nodes.json is not [tag, {attributes}]")
}

func lucideIcons(_ json: String) throws -> [LucideIcon] {
  var icons: [LucideIcon] = []
  var seen: [String: String] = [:]
  for (name, nodes) in try iconNodes(json).sorted(by: { $0.key < $1.key }) {
    guard isLucideName(name) else {
      throw SpecError(description: "\(name): not a Lucide name a Swift identifier can carry")
    }
    guard !nodes.isEmpty else { throw SpecError(description: "\(name): no elements") }
    let icon = LucideIcon(name: name, shapes: try nodes.map { try lucideShape($0, of: name) })
    if let other = seen[icon.swiftName] {
      throw SpecError(description: "\(name) and \(other) are both Lucide.\(icon.swiftName)")
    }
    seen[icon.swiftName] = name
    icons.append(icon)
  }
  return icons
}

private func lucideShape(_ node: IconNode, of name: String) throws -> LucideShape {
  let tag = node.tag
  guard let typed = lucideElements[tag] else {
    throw SpecError(description: "\(name): <\(tag)> is no element of TypedHTML's SVG subset")
  }
  if let key = node.attributes.keys.sorted().first(where: { key in
    !typed.attributes.contains { $0.0 == key }
  }) {
    throw SpecError(description: "\(name): <\(tag)>'s \(key) is not an attribute it types")
  }
  var arguments: [(label: String, value: String)] = []
  for (key, kind) in typed.attributes {
    guard let text = node.attributes[key] else { continue }
    guard let value = swiftValue(text, as: kind) else {
      throw SpecError(
        description: "\(name): <\(tag)>'s \(key) \"\(text)\" is not a value its type takes")
    }
    arguments.append((key, value))
  }
  return LucideShape(type: typed.type, arguments: arguments)
}

func isLucideName(_ name: String) -> Bool {
  let words = name.split(separator: "-", omittingEmptySubsequences: false)
  return !name.isEmpty
    && words.allSatisfy {
      !$0.isEmpty && $0.allSatisfy { $0.isASCII && ($0.isLowercase || $0.isNumber) }
    }
    && name.first?.isLetter == true
}

func swiftValue(_ text: String, as kind: LucideValue) -> String? {
  switch kind {
  case .number:
    let sign = text.hasPrefix("-") ? "-" : ""
    let parts = text.dropFirst(sign.count).split(separator: ".", omittingEmptySubsequences: false)
    guard (1...2).contains(parts.count), !parts[parts.count - 1].isEmpty,
      parts.allSatisfy({ $0.allSatisfy { $0.isASCII && $0.isNumber } })
    else { return nil }
    let whole = parts[0].isEmpty ? "0" : String(parts[0])
    return sign + whole + (parts.count == 2 ? ".\(parts[1])" : "")
  case .length:
    return swiftValue(text, as: .number).map { ".number(\($0))" }
  case .string:
    // by scalars, as "\r\n" is one Character; a tab is the one control character a Swift literal holds as it is
    return text.unicodeScalars.contains {
      "\"\\#".unicodeScalars.contains($0) || $0 != "\t" && $0.properties.generalCategory == .control
    } ? nil : "\"\(text)\""
  case .paint:
    switch text {
    case "currentColor": return ".currentColor"
    case "none": return ".noPaint"
    default: return nil
    }
  }
}
