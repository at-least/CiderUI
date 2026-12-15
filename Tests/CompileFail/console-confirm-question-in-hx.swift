// error: a ConsoleConfirm holds its question: ConsoleConfirm(question: "Delete job 12?", action: …), which ConsoleButton(hx:confirm:) and ConsoleForm(hx:confirm:children:) write as hx-confirm: leave confirm: out of the Hx
import CiderConsole
import TypedHTML

let button = ConsoleButton(
  label: "Delete", action: .button(),
  hx: Hx(request: .post("/jobs/12/delete"), confirm: "Delete job 12?"),
  confirm: ConsoleConfirm(action: "Delete"))
