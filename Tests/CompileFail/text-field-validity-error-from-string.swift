// error: error takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"
import CiderSite

let message = "Too short."
let field = TextField(id: "invoice", label: "Invoice", validity: .error(message))
