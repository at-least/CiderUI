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

/// Compared each with all before it, 20,000 take 200,000,000 comparisons; by their hashes, about one each.
@Test func aRepeatedPageIsFoundInAsManyComparisonsAsThereAreItems() {
  let comparisons = Comparisons()
  let numbers = Array(0..<19_998) + [7, 7]
  let got = repeatedPlaces(in: numbers.map { CountedPage(number: $0, comparisons: comparisons) })
  #expect(got.map(\.first) == [7, 7])
  #expect(got.map(\.place) == [19_998, 19_999])
  #expect(comparisons.count < 10 * numbers.count, "\(comparisons.count) comparisons")
}

@Test func aPlaceIsRepeatedByEachLaterOneInTheirOrderAndNilByNone() {
  let got = repeatedPlaces(in: ["a", nil, "b", "a", nil, "b", "a"])
  #expect(got.map { [$0.first, $0.place] } == [[0, 3], [2, 5], [0, 6]])
}

@Test(arguments: [(24, "12"), (25, "12.5"), (1, "0.5")])
func aChartsHalfIsThePeaksHalfInDigits(peak: Int, half: Words) {
  #expect(ConsoleChart.half(of: peak) == half)
}

@Test(arguments: [1, 6, 7, 30, 300, 301, 365, 2_000, 100_000])
func aChartsLastBarEndsInsideThePlot(count: Int) {
  let layout = ConsoleChart.Layout(count: count, peak: 1)
  let end = layout.x(of: count - 1) + layout.barWidth
  #expect(end <= ConsoleChart.Layout.width, "\(count) bars end at \(end)")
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
