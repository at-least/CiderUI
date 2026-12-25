// error: the chart lays out its bars and writes its scale from them: leave scale and plot out, each bar ConsoleChart.Bar(title:value:), the words at the peak peakLabel: { "peak \($0)" }
import CiderConsole

let chart = ConsoleChart(
  ariaLabel: "Events: 24", scale: ConsoleChart.Scale(peak: "peak 24", half: "12"),
  axis: ConsoleChart.Axis(start: "Mon", end: "Sun"),
  bars: [ConsoleChart.Bar(title: "Mon: 24", value: 24)])
