// error: label takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"
import CiderSite

let label = "Email"
let field = TextField(id: "email", type: .email, label: label)
