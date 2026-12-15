// error: ConsoleTable takes column: the first and otherColumns: the rest, so it has one at least
import CiderConsole

let name = ConsoleTableColumn(label: "Job") { (job: String) in job }
let table = ConsoleTable(columns: [name], rows: ["backup"])
