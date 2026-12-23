// error: a dialog's actions are its buttons, action: the first and otherActions: the rest: each a ConsoleButton(label:action:), .submit() to close the dialog
import CiderConsole
import TypedHTML

let dialog = ConsoleDialog(
  id: "d", title: "Delete?", action: Button(type: .submit, children: ["OK"]))
