// error: extra argument 'open' in call
import CiderConsole

let dialog = ConsoleDialog(
  id: "confirm", title: "Delete?", action: ConsoleButton(label: "OK", action: .submit()), open: true
)
