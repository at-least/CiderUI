// error: id takes an ID, not a String: pass along the ID the value was made as, or write "\(text)" for a String known to be one token
import CiderConsole

let id = "confirm"
let dialog = ConsoleDialog(
  id: id, title: "Delete?", action: ConsoleButton(label: "OK", action: .submit()))
