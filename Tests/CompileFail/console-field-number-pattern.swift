// error: a number takes no pattern:, which HTML's number input ignores: bound it, .number(1...100), or take digits as text, .input(pattern: "[0-9]+")
import CiderConsole

let field = ConsoleField(label: "Count", id: "n", control: .number(1...100, pattern: "[0-9]+"))
