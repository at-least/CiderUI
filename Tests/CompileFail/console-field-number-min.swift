// error: a number's bounds are a range of Int that holds both its ends: .number(1...100), .number(1...) or .number(...100)
import CiderConsole

let field = ConsoleField(label: "Count", id: "n", control: .number(min: 1, max: 100))
