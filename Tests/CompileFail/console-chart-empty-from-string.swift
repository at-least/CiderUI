// error: empty takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderConsole

let text = "No unhandled errors"
let chart = ConsoleChart(
  ariaLabel: "Events: 0", empty: text, axis: ConsoleChart.Axis(start: "Mon", end: "Sun"), bars: [])
