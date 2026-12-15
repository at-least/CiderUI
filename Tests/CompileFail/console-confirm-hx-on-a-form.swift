// error: a form that asks is ConsoleForm(hx:confirm:children:), which writes the question as hx-confirm and the dialog's data-confirm-* together
import CiderConsole
import TypedHTML

let ask = ConsoleConfirm(question: "Delete job 12?", action: "Delete")
let form = Form(
  hx: ask.hx(Hx(request: .post("/jobs/12/delete"))), dataset: ask.dataset,
  children: [ConsoleButton(label: "Delete", action: .submit())])
