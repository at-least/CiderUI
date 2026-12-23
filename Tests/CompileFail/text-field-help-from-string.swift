// error: help takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderSite

let help = "Once a month."
let field = TextField(id: "email", type: .email, label: "Email", help: help)
