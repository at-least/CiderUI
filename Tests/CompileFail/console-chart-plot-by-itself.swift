// error: 'Plot' is unavailable: the chart draws its own plot: leave plot out, each bar ConsoleChart.Bar(title:value:)
import CiderConsole
import TypedHTML

let plot = ConsoleChart.Plot(
  viewBox: ViewBox(minX: 0, minY: 0, width: 600, height: 140), height: .number(140))
