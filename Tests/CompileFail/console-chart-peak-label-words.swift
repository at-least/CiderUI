// error: peakLabel writes the words at the peak from the peak the chart reads off its bars: peakLabel: { "peak \($0)" }
import CiderConsole

let chart = ConsoleChart(
  ariaLabel: "Events: 8", peakLabel: "peak 8", axis: ConsoleChart.Axis(start: "Mon", end: "Sun"),
  bars: [ConsoleChart.Bar(title: "Mon: 8", value: 8)])
