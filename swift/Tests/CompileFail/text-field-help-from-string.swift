// error: help takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"
import CiderSite

let help = "Once a month."
let field = TextField(id: "email", type: .email, label: "Email", help: help)
