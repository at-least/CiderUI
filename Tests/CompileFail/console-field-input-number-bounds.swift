// error: a number is a control of its own: control: .number(1...100), .number(1...), .number(...100), or .number() of no bounds; it takes no pattern:, which HTML's number input ignores
import CiderConsole

let field = ConsoleField(
  label: "Count", id: "n", control: .input(type: .number(1...9), value: "3"))
