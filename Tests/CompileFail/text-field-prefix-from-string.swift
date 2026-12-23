// error: prefix takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderSite

let currency = "$"
let field = TextField(id: "amount", label: "Amount", prefix: currency)
