// error: ConsoleButton requires hx: the request the button asks before, hx: Hx(request: .post("/path")), on which confirm: writes its question as hx-confirm
import CiderConsole

let button = ConsoleButton(
  label: "Delete", action: .button(),
  confirm: ConsoleConfirm(question: "Delete job 12?", action: "Delete"))
