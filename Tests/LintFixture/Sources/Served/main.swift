// A site's program that takes the kit's four products and imports no Foundation, which scripts/plugin.sh wants linked:
// what a product needs of the C library beyond what Swift links by itself, the kit's manifest asks for.
import CiderConsole
import CiderFonts
import CiderIcons
import CiderSite
import TypedHTML

let chart = ConsoleChart(
  ariaLabel: "Events: 8, peak 5 in one day", peakLabel: { "peak \($0)" },
  axis: ConsoleChart.Axis(start: "Mon", end: "Tue"),
  bars: [ConsoleChart.Bar(title: "3", value: 3), ConsoleChart.Bar(title: "5", value: 5)])
let button = ConsoleButton(label: "Copy", action: .button(), icon: Lucide.copy())
print(chart.render().html, button.render().html)
print(PillButton(label: "Buy", action: .button()).render().html, Font.servedFiles.count)
