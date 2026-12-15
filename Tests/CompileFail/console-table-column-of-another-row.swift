// error: cannot convert value of type 'String' to expected element type 'Int'
import CiderConsole

let table = ConsoleTable(
  column: ConsoleTableColumn(label: "Runs") { (runs: Int) in "\(runs)" }, rows: ["backup"])
