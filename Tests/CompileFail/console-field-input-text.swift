// error: 'text' is unavailable: a text input is the default: leave type out
import CiderConsole

let field = ConsoleField(label: "Name", id: "name", control: .input(type: .text))
