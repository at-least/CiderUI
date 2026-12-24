// error: label takes Words, not a String: pass along the Words the text was made as
import CiderSite

let label = "Email"
let field = TextField(id: "email", type: .email, label: label)
