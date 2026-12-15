// error: title takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"
import CiderSite
import TypedHTML

let title = "Delivery?"
let item = Accordion.Item(title: title, children: [])
