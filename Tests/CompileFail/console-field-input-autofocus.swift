// error: autofocus is the field's: ConsoleField(..., autofocus: true)
import CiderConsole

let field = ConsoleField(
  label: "Serial", id: "serial", control: .input(type: .search, autofocus: true))
