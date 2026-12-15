// error: ConsoleForm requires hx: the request the form asks before, hx: Hx(request: .post("/path")), on which confirm: writes its question as hx-confirm
import CiderConsole
import TypedHTML

let form = ConsoleForm(
  confirm: ConsoleConfirm(question: "Delete job 12?", action: "Delete"),
  children: [ConsoleButton(label: "Delete", action: .submit())])
