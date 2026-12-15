// error: extra argument 'aria' in call
import CiderSite
import TypedHTML

let field = TextField(
  id: "email", type: .email, label: "Email", help: "Once a month.",
  aria: ARIA(describedby: ["note"]))
