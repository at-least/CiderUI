/// Decision 130: every header a server sends for a set's stylesheet, in order, and the body, gzip to a request whose
/// Accept-Encoding takes it.
package func stylesheetResponse(acceptEncoding: String?, plain: [UInt8], gzip: [UInt8]) -> (
  headers: [(name: String, value: String)], body: [UInt8]
) {
  let headers = [
    (name: "Content-Type", value: "text/css; charset=utf-8"),
    // For good: the stylesheet's path changes with its text.
    (name: "Cache-Control", value: "public, max-age=31536000, immutable"),
    (name: "Vary", value: "Accept-Encoding"),
  ]
  guard acceptsGzip(acceptEncoding) else { return (headers, plain) }
  return (headers + [(name: "Content-Encoding", value: "gzip")], gzip)
}

/// RFC 9110's Accept-Encoding: gzip's own weight decides before `*`'s, a weight that is no qvalue
/// takes nothing, and a coding listed twice is refused where any of its entries refuses it.
func acceptsGzip(_ acceptEncoding: String?) -> Bool {
  var taken: [Substring: Bool] = [:]
  for item in (acceptEncoding ?? "").split(separator: ",") {
    let parts = item.split(separator: ";", omittingEmptySubsequences: false).map(trimmed)
    let coding = Substring(parts[0].lowercased())
    guard ["gzip", "x-gzip", "*"].contains(coding) else { continue }
    let isTaken = parts.dropFirst().allSatisfy { parameter in
      let pair = parameter.split(separator: "=", maxSplits: 1, omittingEmptySubsequences: false)
        .map(trimmed)
      return pair[0].lowercased() != "q" || (pair.count == 2 && isPositiveWeight(pair[1]))
    }
    taken[coding] = (taken[coding] ?? true) && isTaken
  }
  if taken["gzip"] == nil && taken["x-gzip"] == nil { return taken["*"] ?? false }
  return taken["gzip"] == true || taken["x-gzip"] == true
}

private func trimmed(_ text: Substring) -> Substring {
  let isSpace = { (character: Character) in character == " " || character == "\t" }
  guard let first = text.firstIndex(where: { !isSpace($0) }),
    let last = text.lastIndex(where: { !isSpace($0) })
  else { return "" }
  return text[first...last]
}

/// A qvalue above 0: `1`, `1.000`, `0.001`; not `0`, `0.0`, `0.5000`, `2`.
private func isPositiveWeight(_ weight: Substring) -> Bool {
  let parts = weight.split(separator: ".", maxSplits: 1, omittingEmptySubsequences: false)
  let decimals = parts.count == 2 ? parts[1] : ""
  guard decimals.count <= 3, decimals.allSatisfy({ $0.isASCII && $0.isWholeNumber }) else {
    return false
  }
  let isZero = decimals.allSatisfy { $0 == "0" }
  return parts[0] == "1" ? isZero : parts[0] == "0" && !isZero
}
