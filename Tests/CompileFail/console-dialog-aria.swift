// error: extra argument 'aria' in call
import CiderConsole
import TypedHTML

let dialog = ConsoleDialog(
  id: "confirm", title: "Delete?", action: ConsoleButton(label: "OK", action: .submit()),
  aria: ARIA(labelledby: ["other"]))
