// error: id takes an ID, not a String: pass along the ID the value was made as, or write "\(text)" for a String known to be one token
import CiderSite

let id = "email"
let field = TextField(id: id, type: .email, label: "Email")
