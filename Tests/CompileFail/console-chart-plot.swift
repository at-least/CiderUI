// error: the chart lays out its bars and writes its scale from them: leave scale and plot out, each bar ConsoleChart.Bar(title:value:), the words at the peak peakLabel: { "peak \($0)" }
import CiderConsole
import TypedHTML

let chart = ConsoleChart(
  ariaLabel: "Events: 8", axis: ConsoleChart.Axis(start: "Mon", end: "Sun"),
  plot: ConsoleChart.Plot(
    viewBox: ViewBox(minX: 0, minY: 0, width: 600, height: 140), height: .number(140)),
  bars: [ConsoleChart.Bar(title: "Mon: 8", value: 8)])
