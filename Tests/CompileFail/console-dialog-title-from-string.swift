// error: title takes Words, not a String: pass along the Words the text was made as
import CiderConsole

let title = "Delete job 12?"
let dialog = ConsoleDialog(
  id: "confirm", title: title, action: ConsoleButton(label: "OK", action: .submit()))
