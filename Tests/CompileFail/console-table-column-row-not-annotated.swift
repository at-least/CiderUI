// error: cannot infer type of closure parameter '$0' without a type annotation
import CiderConsole

let column = ConsoleTableColumn(label: "Job") { $0.name }
