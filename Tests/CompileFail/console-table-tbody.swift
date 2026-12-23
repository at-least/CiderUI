// error: 'tbody' is unavailable: a reply that swaps the table's rows holds bodySwap, its <tbody> in a <table> of its own with the swap written: write table.bodySwap in place of the <table> around tbody, and leave swapOOB: out of the ConsoleTableBody's hx:
import CiderConsole
import TypedHTML

let table = ConsoleTable(
  column: ConsoleTableColumn(label: "Job") { (job: String) in job }, rows: ["backup"],
  body: ConsoleTableBody(id: "jobs", hx: Hx(swapOOB: .replace)))
let reply = Table(rows: .bodies([table.tbody]))
