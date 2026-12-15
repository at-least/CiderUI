// error: prefix takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"
import CiderSite

let currency = "$"
let field = TextField(id: "amount", label: "Amount", prefix: currency)
