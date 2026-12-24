import CiderKit
import Testing
import TypedHTML

@testable import CiderConsole

private final class Comparisons {
  var count = 0
}

/// A page's address that counts how often two are compared.
private struct CountedPage: Hashable {
  let number: Int
  let comparisons: Comparisons

  static func == (left: CountedPage, right: CountedPage) -> Bool {
    left.comparisons.count += 1
    return left.number == right.number
  }

  func hash(into hasher: inout Hasher) {
    hasher.combine(number)
  }
}

/// What `refuseRepeated`, which the tabs and the sidebar call, refuses of the pages, without the fix each refusal names.
private func repeated<Page: Hashable>(_ pages: [Page?]) -> [String] {
  var refused: [KitRefusal] = []
  CallSite(fileID: #fileID, line: #line)
    .refuseRepeated(pages, part: "Part", items: "items", into: &refused)
  return P(children: refused).check().map { String($0.rule.prefix { $0 != ":" }) }
}

/// Compared each with all before it, 20,000 take 200,000,000 comparisons; by their hashes, about one each.
@Test func aRepeatedPageIsRefusedInAsManyComparisonsAsThereAreItems() {
  let comparisons = Comparisons()
  let numbers = Array(0..<19_998) + [7, 7]
  let got = repeated(numbers.map { CountedPage(number: $0, comparisons: comparisons) })
  #expect(
    got == ["Part items 8 and 19999 have one href", "Part items 8 and 20000 have one href"])
  #expect(comparisons.count < 10 * numbers.count, "\(comparisons.count) comparisons")
}

@Test func eachLaterItemOfOnePageIsRefusedInTheirOrderAndOneOfNoPageIsNot() {
  let got = repeated(["a", nil, "b", "a", nil, "b", "a"])
  #expect(
    got == [
      "Part items 1 and 4 have one href", "Part items 3 and 6 have one href",
      "Part items 1 and 7 have one href",
    ])
}

@Test(arguments: [1, 6, 7, 30, 300, 301, 365, 2_000, 100_000])
func aChartsLastBarEndsInsideThePlot(count: Int) {
  let layout = ConsoleChart.Layout(count: count, peak: 1)
  let end = layout.x(of: count - 1) + layout.barWidth
  #expect(end <= ConsoleChart.Layout.width, "\(count) bars end at \(end)")
}

@Test func noChartsBarEndsAfterTheNextOneBeginsAndEachHasAWidth() {
  var wrong: [String] = []
  for count in 1...2_000 {
    let layout = ConsoleChart.Layout(count: count, peak: 1)
    let width = layout.barWidth
    let overlaps = (1..<count).count { layout.x(of: $0 - 1) + width > layout.x(of: $0) }
    if overlaps > 0 || width <= 0 {
      wrong.append("\(count) bars \(width) wide: \(overlaps) end after the next one begins")
    }
  }
  #expect(wrong == [])
}

@Test(arguments: [(6, [3.0, 89, 80]), (7, [3.0, 89, 80])])
func aChartsBarsShareThePlotOnceMoreThanSixWouldOverflowIt(count: Int, firstTwoXAndWidth: [Double])
{
  let layout = ConsoleChart.Layout(count: count, peak: 1)
  #expect([layout.x(of: 0), layout.x(of: 1), layout.barWidth] == firstTwoXAndWidth)
}

@Test(arguments: [(10, 136.0), (5, 68), (0, 0), (-3, 0)])
func aBarsHeightIsItsShareOfThePeakUnderTheTopGridline(value: Int, height: Double) {
  #expect(ConsoleChart.Layout(count: 1, peak: 10).height(of: value) == height)
}

@Test(arguments: [
  (1, 1.0, true), (1, 2, false), (150, 2, false), (151, 2, true), (2_000, 136, true),
])
func aMarkThatTheLineOfTheGroundWouldCoverHasNone(count: Int, height: Double, isThin: Bool) {
  let got = ConsoleChart.Layout(count: count, peak: 10).markClass(height: height)
  #expect(got == (isThin ? [Kit.chartMark, Kit.chartMarkThin] : [Kit.chartMark]))
}

@Test(arguments: [
  (0, nil), (1, nil), (2, 1), (3, nil), (10, 5), (97, nil), (48_213, 24_106),
  (Int.max, Int.max / 2),
])
func aWholeNumberStandsAtTheMiddleLineWhereItsBarIsHalfAsHighAsTheTallest(peak: Int, count: Int?) {
  #expect(ConsoleChart.Layout(count: 1, peak: peak).countAtMiddleLine == count)
}
