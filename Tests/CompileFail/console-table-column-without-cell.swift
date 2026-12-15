// error: ConsoleTableColumn requires cell: a closure writing the cell of a record, { (row: Row) in ... }
import CiderConsole

let column = ConsoleTableColumn<String>(label: "Job")
