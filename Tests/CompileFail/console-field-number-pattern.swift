// error: extra argument 'pattern' in call
import CiderConsole

let field = ConsoleField(label: "Count", id: "n", control: .number(1...100, pattern: "[0-9]+"))
