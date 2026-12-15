// error: an error is validity: .error("…"), which draws the invalid edge with it
import CiderSite

let field = TextField(id: "email", type: .email, label: "Email", error: "Wrong.")
