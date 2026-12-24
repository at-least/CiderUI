// error: the chart writes its scale from its bars: peakLabel: { "peak \($0)" } gives the words at the peak, and the chart writes the whole number at its middle line, where one belongs there
import CiderConsole

let scale = ConsoleChart.Scale(peak: "peak 24", half: "12")
