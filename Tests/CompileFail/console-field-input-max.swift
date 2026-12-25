// error: min and max are a number's bounds, a control of its own: control: .number(1...100), .number(1...) or .number(...100)
import CiderConsole

let field = ConsoleField(label: "Count", id: "n", control: .input(max: 9))
