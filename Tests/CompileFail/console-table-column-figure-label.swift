// error: a figure column is isFigure: true, its cells aligned to the end
import CiderConsole

let column = ConsoleTableColumn(label: "Runs", figure: true) { (runs: Int) in "\(runs)" }
