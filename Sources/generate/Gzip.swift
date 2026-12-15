/// Decision 127: written here, not by zlib, so its bytes are the same on every machine and toolchain (RFC 1951,
/// RFC 1952).
func gzip(_ text: String) -> [UInt8] {
  let input = Array(text.utf8)
  var bits = BitWriter()
  bits.write(lastBlock, count: 1)
  bits.write(fixedHuffmanCodes, count: 2)
  for token in lz77(input) {
    switch token {
    case .literal(let byte): bits.writeLiteral(Int(byte))
    case .match(let length, let distance): bits.writeMatch(length: length, distance: distance)
    }
  }
  bits.writeLiteral(256)
  let header: [UInt8] = [0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 255]
  return header + bits.flushed + littleEndian(crc32(input))
    + littleEndian(UInt32(truncatingIfNeeded: input.count))
}

private enum Token {
  case literal(UInt8)
  case match(length: Int, distance: Int)
}

private let lastBlock = 1
private let fixedHuffmanCodes = 1
private let window = 32_768
private let minimumMatch = 3
private let maximumMatch = 258
/// zlib level 9's 4,096 wrote the two stylesheets one byte shorter (measured 2026-12-12).
private let chainLimit = 256

private func lz77(_ input: [UInt8]) -> [Token] {
  var head = [Int](repeating: -1, count: 1 << 15)
  var previous = [Int](repeating: -1, count: input.count)
  func hash(_ place: Int) -> Int {
    (Int(input[place]) << 10 ^ Int(input[place + 1]) << 5 ^ Int(input[place + 2])) & 0x7fff
  }
  func insert(_ place: Int) {
    guard place + minimumMatch <= input.count else { return }
    let key = hash(place)
    previous[place] = head[key]
    head[key] = place
  }
  func longest(at place: Int) -> (length: Int, distance: Int) {
    guard place + minimumMatch <= input.count else { return (0, 0) }
    let limit = min(maximumMatch, input.count - place)
    var best = (length: 0, distance: 0)
    var candidate = head[hash(place)]
    var tries = 0
    while candidate >= 0, place - candidate <= window, tries < chainLimit {
      var length = 0
      while length < limit, input[candidate + length] == input[place + length] { length += 1 }
      if length > best.length {
        best = (length, place - candidate)
        if length == limit { break }
      }
      candidate = previous[candidate]
      tries += 1
    }
    return best.length >= minimumMatch ? best : (0, 0)
  }
  var tokens: [Token] = []
  var place = 0
  while place < input.count {
    let match = longest(at: place)
    insert(place)
    // a longer match one byte on is worth a literal first
    if match.length > 0, match.length < maximumMatch, longest(at: place + 1).length > match.length {
      tokens.append(.literal(input[place]))
      place += 1
      continue
    }
    guard match.length > 0 else {
      tokens.append(.literal(input[place]))
      place += 1
      continue
    }
    tokens.append(.match(length: match.length, distance: match.distance))
    for next in place + 1..<place + match.length { insert(next) }
    place += match.length
  }
  return tokens
}

private struct BitWriter {
  var bytes: [UInt8] = []
  private var pending: UInt32 = 0
  private var pendingCount = 0

  mutating func write(_ value: Int, count: Int) {
    pending |= UInt32(value) << UInt32(pendingCount)
    pendingCount += count
    while pendingCount >= 8 {
      bytes.append(UInt8(pending & 0xff))
      pending >>= 8
      pendingCount -= 8
    }
  }

  /// RFC 1951 3.1.1: a Huffman code goes most significant bit first.
  mutating func writeCode(_ code: Int, count: Int) {
    var reversed = 0
    for bit in 0..<count { reversed = reversed << 1 | (code >> bit & 1) }
    write(reversed, count: count)
  }

  /// RFC 1951 3.2.6: the fixed literal/length code.
  mutating func writeLiteral(_ symbol: Int) {
    switch symbol {
    case 0...143: writeCode(0x30 + symbol, count: 8)
    case 144...255: writeCode(0x190 + symbol - 144, count: 9)
    case 256...279: writeCode(symbol - 256, count: 7)
    default: writeCode(0xc0 + symbol - 280, count: 8)
    }
  }

  mutating func writeMatch(length: Int, distance: Int) {
    let lengthCode = (lengthBases.firstIndex { $0 > length } ?? lengthBases.count) - 1
    writeLiteral(257 + lengthCode)
    write(length - lengthBases[lengthCode], count: lengthExtra[lengthCode])
    let distanceCode = (distanceBases.firstIndex { $0 > distance } ?? distanceBases.count) - 1
    writeCode(distanceCode, count: 5)
    write(distance - distanceBases[distanceCode], count: distanceExtra[distanceCode])
  }

  var flushed: [UInt8] {
    pendingCount > 0 ? bytes + [UInt8(pending & 0xff)] : bytes
  }
}

private let lengthBases = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131,
  163, 195, 227, 258,
]
private let lengthExtra = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
]
private let distanceBases = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049,
  3073, 4097, 6145,
  8193, 12289, 16385, 24577,
]
private let distanceExtra = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
]

private let crcTable: [UInt32] = (0..<256).map { byte in
  var crc = UInt32(byte)
  for _ in 0..<8 { crc = crc & 1 == 1 ? 0xedb8_8320 ^ crc >> 1 : crc >> 1 }
  return crc
}

private func crc32(_ bytes: [UInt8]) -> UInt32 {
  ~bytes.reduce(~UInt32(0)) { crc, byte in crcTable[Int((crc ^ UInt32(byte)) & 0xff)] ^ crc >> 8 }
}

private func littleEndian(_ value: UInt32) -> [UInt8] {
  (0..<4).map { UInt8(truncatingIfNeeded: value >> ($0 * 8)) }
}
