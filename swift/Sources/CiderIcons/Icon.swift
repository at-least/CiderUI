import TypedHTML

/// In a line of text a page adds `class: ["inline"]`: Tailwind's preflight makes an `<svg>` a block.
public enum Lucide: Sendable {
  package typealias Icon = @Sendable (_ class: [Class], _ fileID: StaticString, _ line: UInt) -> SVG

  @usableFromInline
  static func icon(
    class: [Class], fileID: StaticString, line: UInt, shapes: [any SVGContent]
  ) -> SVG {
    for name in `class` {
      name.check(named: "Lucide class", fileID: fileID, line: line)
    }
    return SVG(
      viewBox: ViewBox(minX: 0, minY: 0, width: 24, height: 24), width: .em(1), height: .em(1),
      fill: .noPaint, stroke: .currentColor, strokeWidth: 2, strokeLinecap: .round,
      strokeLinejoin: .round, class: `class`, aria: ARIA(hidden: true, fileID: fileID, line: line),
      children: shapes, fileID: fileID, line: line)
  }
}
