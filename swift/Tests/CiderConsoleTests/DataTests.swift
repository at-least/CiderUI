import Testing
import TypedHTML

@testable import CiderConsole

@Test(arguments: [(24, "12"), (25, "12.5"), (1, "0.5")])
func aChartsHalfIsThePeaksHalfInDigits(peak: Int, half: Words) {
  #expect(ConsoleChart.half(of: peak) == half)
}

@Test(arguments: [1, 6, 7, 30, 365])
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
