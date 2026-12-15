// error: 'body' is unavailable: a table's <tbody> alone, for a reply that swaps its rows, is tbody; body: is what its init takes, a ConsoleTableBody
import CiderConsole

let table = ConsoleTable(
  column: ConsoleTableColumn(label: "Job") { (job: String) in job }, rows: ["backup"])
let reply = table.body.render()
