// error: min and max are a number's bounds, in its kind: type: .number(1...100), .number(1...) or .number(...100)
import CiderConsole

let field = ConsoleField(
  label: "Count", id: "n", control: .input(type: .number, min: "1", max: "100"))
