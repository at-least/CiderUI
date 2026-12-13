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
  let manifest = try String(contentsOfFile: package + "package.json", encoding: .utf8)
  let json = try String(contentsOfFile: package + "icon-nodes.json", encoding: .utf8)
  guard
    let fields = try JSONSerialization.jsonObject(with: Data(manifest.utf8)) as? [String: Any],
    let version = fields["version"] as? String
  else {
    throw SpecError(description: "node_modules/lucide-static/package.json names no version")
  }
  return LucideSpec(version: version, icons: try lucideIcons(json))
}

func lucideIcons(_ json: String) throws -> [LucideIcon] {
  var parser = JSONParser(bytes: Array(json.utf8))
  guard case .object(let entries) = try parser.document() else {
    throw SpecError(description: "icon-nodes.json is not an object of icons")
  }
  var icons: [LucideIcon] = []
  var seen: [String: String] = [:]
  for (name, nodes) in entries {
    guard isLucideName(name) else {
      throw SpecError(description: "\(name): not a Lucide name a Swift identifier can carry")
    }
    guard case .array(let elements) = nodes, !elements.isEmpty else {
      throw SpecError(description: "\(name): no elements")
    }
    var shapes: [LucideShape] = []
    for element in elements {
      guard case .array(let pair) = element, pair.count == 2, case .string(let tag) = pair[0],
        case .object(let attributes) = pair[1]
      else {
        throw SpecError(description: "\(name): an element is not [tag, {attributes}]")
      }
      guard let typed = lucideElements[tag] else {
        throw SpecError(description: "\(name): <\(tag)> is no element of TypedHTML's SVG subset")
      }
      var given: [String: String] = [:]
      for (key, value) in attributes {
        guard case .string(let text) = value, typed.attributes.contains(where: { $0.0 == key })
        else {
          throw SpecError(description: "\(name): <\(tag)>'s \(key) is not an attribute it types")
        }
        given[key] = text
      }
      var arguments: [(label: String, value: String)] = []
      for (key, kind) in typed.attributes {
        guard let text = given[key] else { continue }
        guard let value = swiftValue(text, as: kind) else {
          throw SpecError(
            description: "\(name): <\(tag)>'s \(key) \"\(text)\" is not a value its type takes")
        }
        arguments.append((key, value))
      }
      shapes.append(LucideShape(type: typed.type, arguments: arguments))
    }
    let icon = LucideIcon(name: name, shapes: shapes)
    if let other = seen[icon.swiftName] {
      throw SpecError(description: "\(name) and \(other) are both Lucide.\(icon.swiftName)")
    }
    seen[icon.swiftName] = name
    icons.append(icon)
  }
  return icons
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
    return text.contains(where: { "\"\\#\n\r".contains($0) }) ? nil : "\"\(text)\""
  case .paint:
    switch text {
    case "currentColor": return ".currentColor"
    case "none": return ".noPaint"
    default: return nil
    }
  }
}

/// Members in file order, which Foundation's reader sorts.
indirect enum JSON {
  case string(String)
  case array([JSON])
  case object([(String, JSON)])
}

struct JSONParser {
  let bytes: [UInt8]
  var position = 0

  init(bytes: [UInt8]) {
    self.bytes = bytes
  }

  mutating func document() throws -> JSON {
    let value = try self.value()
    skipSpace()
    guard position == bytes.count else { throw error("text after the value") }
    return value
  }

  private mutating func value() throws -> JSON {
    skipSpace()
    guard position < bytes.count else { throw error("the text ends where a value belongs") }
    switch bytes[position] {
    case UInt8(ascii: "\""): return .string(try string())
    case UInt8(ascii: "["):
      position += 1
      var items: [JSON] = []
      skipSpace()
      if consume(UInt8(ascii: "]")) { return .array(items) }
      repeat {
        items.append(try value())
        skipSpace()
      } while consume(UInt8(ascii: ","))
      try expect(UInt8(ascii: "]"))
      return .array(items)
    case UInt8(ascii: "{"):
      position += 1
      var members: [(String, JSON)] = []
      skipSpace()
      if consume(UInt8(ascii: "}")) { return .object(members) }
      repeat {
        skipSpace()
        let key = try string()
        skipSpace()
        try expect(UInt8(ascii: ":"))
        members.append((key, try value()))
        skipSpace()
      } while consume(UInt8(ascii: ","))
      try expect(UInt8(ascii: "}"))
      return .object(members)
    default:
      throw error("a value other than a string, an array or an object")
    }
  }

  private mutating func string() throws -> String {
    try expect(UInt8(ascii: "\""))
    var out: [UInt8] = []
    while position < bytes.count {
      let byte = bytes[position]
      position += 1
      switch byte {
      case UInt8(ascii: "\""):
        return String(decoding: out, as: UTF8.self)
      case UInt8(ascii: "\\"):
        guard position < bytes.count else { break }
        let escaped = bytes[position]
        position += 1
        switch escaped {
        case UInt8(ascii: "n"): out.append(0x0A)
        case UInt8(ascii: "t"): out.append(0x09)
        case UInt8(ascii: "r"): out.append(0x0D)
        case UInt8(ascii: "u"):
          guard position + 4 <= bytes.count,
            let scalar = UInt32(
              String(decoding: bytes[position..<position + 4], as: UTF8.self), radix: 16
            )
            .flatMap(Unicode.Scalar.init)
          else { throw error("a \\u escape of no scalar") }
          position += 4
          out += Array(String(Character(scalar)).utf8)
        default: out.append(escaped)
        }
      default:
        out.append(byte)
      }
    }
    throw error("an unterminated string")
  }

  private mutating func skipSpace() {
    while position < bytes.count, [0x20, 0x0A, 0x0D, 0x09].contains(bytes[position]) {
      position += 1
    }
  }

  private func isNext(_ byte: UInt8) -> Bool {
    position < bytes.count && bytes[position] == byte
  }

  private mutating func consume(_ byte: UInt8) -> Bool {
    guard isNext(byte) else { return false }
    position += 1
    return true
  }

  private mutating func expect(_ byte: UInt8) throws {
    guard consume(byte) else { throw error("\(Character(Unicode.Scalar(byte))) expected") }
  }

  private func error(_ what: String) -> SpecError {
    SpecError(description: "icon-nodes.json at byte \(position): \(what)")
  }
}
