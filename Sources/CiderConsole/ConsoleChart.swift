import CiderKit
public import TypedHTML

/// The scale and the axis are hidden from assistive technology, so `ariaLabel` says what the chart shows ("Events: 96,
/// peak 24 in one day"). `peakLabel` and `empty` follow one rule: with a bar above zero the scale is written and `empty`
/// is not; with none, `empty` is written and the scale is not.
public struct ConsoleChart: FlowPart {
  public let content: [any Flow]

  public init(
    ariaLabel: Words, peakLabel: ((Int) -> Words)? = nil, empty: Words? = nil, axis: Axis,
    bars: [Bar], fileID: StaticString = #fileID, line: UInt = #line
  ) {
    let site = CallSite(fileID: fileID, line: line)
    let ariaLabel = ariaLabel.named("ConsoleChart ariaLabel", at: site)
    let hidden = ARIA(hidden: true, fileID: fileID, line: line)
    let peak = bars.map(\.value).max() ?? 0
    let layout = Layout(count: bars.count, peak: peak)
    var peakLine: [any Flow] = []
    var middleNumber: [any Flow] = []
    var inside: [any Flow] = []
    if let peakLabel, peak > 0 {
      let peakWords = peakLabel(peak).named("ConsoleChart peakLabel", at: site)
      let half = layout.countAtMiddleLine
      inside.append(Self.grid(middleLine: half != nil, site))
      peakLine.append(
        Span(
          class: [Kit.chartScale], aria: hidden, children: [peakWords], fileID: fileID,
          line: line))
      if let half {
        middleNumber.append(
          Span(
            class: [Kit.chartScale], aria: hidden,
            dataset: [DataAttribute(name: "at", value: "half", fileID: fileID, line: line)],
            children: ["\(half)"], fileID: fileID, line: line))
      }
    }
    let empty = empty?.named("ConsoleChart empty", at: site)
    // Decision 131: with a bar above zero no element takes it, and a mistake that its line tells too is told once.
    inside += empty.map { [KitRefusal(refusing: $0)] } ?? []
    if peak <= 0 {
      inside += site.optionalP(Kit.chartEmpty, words: empty)
    }
    // preserveAspectRatio none: the bars stretch to the plot's box, as the grid's lines do
    inside.append(
      SVG(
        viewBox: ViewBox(minX: 0, minY: 0, width: Layout.width, height: Layout.height),
        preserveAspectRatio: .noAlignment, height: .number(Layout.height),
        class: [Kit.chartSVG],
        children: bars.enumerated().map { place, bar in
          let height = layout.height(of: bar.value)
          return G(
            class: [Kit.chartBar],
            children: [
              SVGTitle(text: bar.title, fileID: bar.site.fileID, line: bar.site.line),
              Rect(
                x: layout.x(of: place), y: Layout.height - height, width: layout.barWidth,
                height: height, class: layout.markClass(height: height), fileID: bar.site.fileID,
                line: bar.site.line),
            ], fileID: bar.site.fileID, line: bar.site.line)
        }, fileID: fileID, line: line))
    content = [
      Figure(
        class: [Kit.chart], aria: ARIA(label: ariaLabel, fileID: fileID, line: line),
        children: peakLine + [
          Div(class: [Kit.chartPlot], children: inside, fileID: fileID, line: line)
        ] + middleNumber + [
          Div(
            class: [Kit.chartAxis], aria: hidden,
            children: [
              Span(children: [axis.start], fileID: axis.site.fileID, line: axis.site.line),
              Span(children: [axis.end], fileID: axis.site.fileID, line: axis.site.line),
            ], fileID: fileID, line: line)
        ], fileID: fileID, line: line)
    ]
  }

  struct Layout {
    static let width = 600.0
    static let height = 140.0
    static let widestSlot = 86.0
    static let barInSlot = 80.0
    static let gapAboveTallest = 4.0
    static let narrowestWholeSlot = 4.0
    static let barInDenseSlot = 0.8
    static let lowestMark = 1.0
    let slot: Double
    let peak: Int

    init(count: Int, peak: Int) {
      slot = min(Self.widestSlot, Self.width / Double(max(count, 1)))
      self.peak = peak
    }

    /// Many bars share the plot by exact numbers, as whole units are too coarse for them: a gap one unit wider than the
    /// next is more than a quarter of such a slot, and of more than 600 bars several would share a place and none have a
    /// width.
    var isDense: Bool { slot < Self.narrowestWholeSlot }

    /// The line of the ground round a mark covers half a pixel inside each edge: all of a mark one unit high, and of a
    /// narrow one the more the smaller the plot is. A dense chart's gaps, a share of the slot, set its bars apart instead.
    func markClass(height: Double) -> [Class] {
      isDense || height == Self.lowestMark ? [Kit.chartMark, Kit.chartMarkThin] : [Kit.chartMark]
    }

    /// In whole units no wider than those the slot holds, as two places next to each other may be no further apart.
    var barWidth: Double {
      isDense
        ? slot * Self.barInDenseSlot
        : min((slot * Self.barInSlot / Self.widestSlot).rounded(), slot.rounded(.down))
    }

    func x(of place: Int) -> Double {
      let start = Double(place) * slot
      return isDense
        ? start + slot * (1 - Self.barInDenseSlot) / 2
        : (start + slot * ((Self.widestSlot - Self.barInSlot) / 2) / Self.widestSlot).rounded()
    }

    /// One unit at least above zero, so that a small count beside a large one is told from none.
    func height(of value: Int) -> Double {
      guard peak > 0, value > 0 else { return 0 }
      return max(
        Self.lowestMark,
        (Double(value) / Double(peak) * (Self.height - Self.gapAboveTallest)).rounded())
    }

    /// Half of the peak rounded down, where its bar is drawn as high as half of the tallest one; else no whole number
    /// stands at the middle line, as every bar's value is one.
    var countAtMiddleLine: Int? {
      let half = peak / 2
      return peak > 0 && height(of: half) == height(of: peak) / 2 ? half : nil
    }
  }

  private static func grid(middleLine: Bool, _ site: CallSite) -> SVG {
    let heights: [SVGLength] = middleLine ? [.number(0), .percent(50)] : [.number(0)]
    return SVG(
      class: [Kit.chartGrid], aria: ARIA(hidden: true, fileID: site.fileID, line: site.line),
      children: heights.map {
        Line(
          x1: .number(0), y1: $0, x2: .percent(100), y2: $0, fileID: site.fileID, line: site.line)
      }, fileID: site.fileID, line: site.line)
  }

  public struct Axis: Sendable {
    let start: Words
    let end: Words
    let site: CallSite

    public init(start: Words, end: Words, fileID: StaticString = #fileID, line: UInt = #line) {
      site = CallSite(fileID: fileID, line: line)
      let start = start.named("ConsoleChart.Axis start", at: site)
      let end = end.named("ConsoleChart.Axis end", at: site)
      self.start = start
      self.end = end
    }
  }

  public struct Bar: Sendable {
    let title: Words
    let value: Int
    let site: CallSite

    public init(title: Words, value: Int, fileID: StaticString = #fileID, line: UInt = #line) {
      site = CallSite(fileID: fileID, line: line)
      let title = title.named("ConsoleChart.Bar title", at: site)
      self.title = title
      self.value = value
    }
  }
}
