// error: missing argument for parameter 'label' in call
import CiderConsole
import TypedHTML

let button = ConsoleButton(
  action: .button(), id: "delete-12", hx: Hx(request: .post("/jobs/12/delete")),
  confirm: ConsoleConfirm(question: "Delete job 12?", action: "Delete"))
