/// Decisions 130 and 135: a stylesheet's and the confirm script's.
package func textResponse(
  contentType: String, acceptEncoding: String?, plain: [UInt8], gzip: [UInt8]
) -> (headers: [(name: String, value: String)], body: [UInt8]) {
  let headers = [
    (name: "Content-Type", value: contentType),
    // For good: the file's path changes with its text.
    (name: "Cache-Control", value: "public, max-age=31536000, immutable"),
    (name: "Vary", value: "Accept-Encoding"),
  ]
  guard acceptsGzip(acceptEncoding) else { return (headers, plain) }
  return (headers + [(name: "Content-Encoding", value: "gzip")], gzip)
}

/// RFC 9110's Accept-Encoding: gzip's own weight decides before `*`'s, a weight that is no qvalue
/// takes nothing, and a coding listed twice is refused where any of its entries refuses it.
///
/// Any client writes the header, so it is compared by bytes: Swift compares and hashes a String in one Unicode form,
/// which takes the square of the length of a run of combining marks that do not stand in Unicode's order.
func acceptsGzip(_ acceptEncoding: String?) -> Bool {
  var taken: [String: Bool] = [:]
  for item in (acceptEncoding ?? "").map(lowercasedByte).split(separator: UInt8(ascii: ",")) {
    let parts = item.split(separator: UInt8(ascii: ";"), omittingEmptySubsequences: false)
      .map(trimmed)
    guard let coding = ["gzip", "x-gzip", "*"].first(where: { parts[0].elementsEqual($0.utf8) })
    else { continue }
    let isTaken = parts.dropFirst().allSatisfy { parameter in
      let pair = parameter.split(
        separator: UInt8(ascii: "="), maxSplits: 1, omittingEmptySubsequences: false
      ).map(trimmed)
      return !pair[0].elementsEqual("q".utf8) || (pair.count == 2 && isPositiveWeight(pair[1]))
    }
    taken[coding] = (taken[coding] ?? true) && isTaken
  }
  if taken["gzip"] == nil && taken["x-gzip"] == nil { return taken["*"] ?? false }
  return taken["gzip"] == true || taken["x-gzip"] == true
}

/// A character of one byte as that byte, an ASCII capital as its small letter; any other as a byte UTF-8 never has, so
/// a comma with a combining mark on it is no comma. The Greek question mark is Unicode's other spelling of a semicolon.
private func lowercasedByte(_ character: Character) -> UInt8 {
  guard let byte = character.utf8.first, character.utf8.count == 1 else {
    return character.utf8.elementsEqual("\u{37E}".utf8) ? UInt8(ascii: ";") : 0xFF
  }
  return (UInt8(ascii: "A")...UInt8(ascii: "Z")).contains(byte) ? byte + 32 : byte
}

private func trimmed(_ text: ArraySlice<UInt8>) -> ArraySlice<UInt8> {
  let isSpace = { (byte: UInt8) in byte == UInt8(ascii: " ") || byte == UInt8(ascii: "\t") }
  guard let first = text.firstIndex(where: { !isSpace($0) }),
    let last = text.lastIndex(where: { !isSpace($0) })
  else { return [] }
  return text[first...last]
}

private func isPositiveWeight(_ weight: ArraySlice<UInt8>) -> Bool {
  let parts = weight.split(
    separator: UInt8(ascii: "."), maxSplits: 1, omittingEmptySubsequences: false)
  let decimals = parts.count == 2 ? parts[1] : []
  guard decimals.count <= 3,
    decimals.allSatisfy({ (UInt8(ascii: "0")...UInt8(ascii: "9")).contains($0) })
  else { return false }
  let isZero = decimals.allSatisfy { $0 == UInt8(ascii: "0") }
  return parts[0].elementsEqual("1".utf8)
    ? isZero : parts[0].elementsEqual("0".utf8) && !isZero
}
