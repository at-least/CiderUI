// error: ConsoleForm requires confirm: ConsoleConfirm(question:action:), the question and the words of the page's confirm dialog; a form that does not ask is TypedHTML's Form
import CiderConsole
import TypedHTML

let form = ConsoleForm(
  hx: Hx(request: .post("/jobs/12/delete")),
  children: [ConsoleButton(label: "Delete", action: .submit())])
