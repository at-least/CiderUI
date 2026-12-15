import CiderKit
import TypedHTML

// Inline, so a strict Content-Security-Policy draws them; their numbers are apple.com's glyphs'.

enum Glyph {
  /// Two lines, which global-nav.css turns into the close button's X.
  static func menu(_ site: CallSite) -> SVG {
    SVG(
      viewBox: ViewBox(minX: 0, minY: 0, width: 18, height: 18), width: .number(18),
      height: .number(18), aria: ARIA(hidden: true, fileID: site.fileID, line: site.line),
      children: [menuLine("M2 5H16", site: site), menuLine("M2 12H16", site: site)],
      fileID: site.fileID, line: site.line)
  }

  private static func menuLine(_ d: String, site: CallSite) -> Path {
    Path(
      d: d, fill: .noPaint, stroke: .currentColor, strokeWidth: 1.2, strokeLinecap: .round,
      fileID: site.fileID, line: site.line)
  }

  static func disclosure(_ site: CallSite) -> SVG {
    SVG(
      viewBox: ViewBox(minX: 0, minY: 0, width: 17, height: 8.85), width: .number(17),
      height: .number(17), aria: ARIA(hidden: true, fileID: site.fileID, line: site.line),
      children: [
        Path(
          d: "M15 1.13 8.5 7.72 2 1.13", fill: .noPaint, stroke: .currentColor, strokeWidth: 2.25,
          strokeLinecap: .round, strokeLinejoin: .round, fileID: site.fileID, line: site.line)
      ],
      fileID: site.fileID, line: site.line)
  }

  static func alert(_ site: CallSite) -> SVG {
    SVG(
      viewBox: ViewBox(minX: 0, minY: 0, width: 1171, height: 995), width: .em(1.171),
      height: .em(0.995), aria: ARIA(hidden: true, fileID: site.fileID, line: site.line),
      children: [
        Circle(
          cx: 585, cy: 497.5, r: 456.25, fill: .noPaint, stroke: .currentColor, strokeWidth: 82.5,
          fileID: site.fileID, line: site.line),
        Path(
          d: "M584 280V550", fill: .noPaint, stroke: .currentColor, strokeWidth: 70,
          strokeLinecap: .round, fileID: site.fileID, line: site.line),
        Circle(
          cx: 585, cy: 692.5, r: 50, fill: .currentColor, fileID: site.fileID, line: site.line),
      ],
      fileID: site.fileID, line: site.line)
  }
}
