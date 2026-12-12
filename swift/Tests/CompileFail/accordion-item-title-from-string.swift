// error: title takes Words, not a String: pass along the Words the text was made as, or write "\(text)" for a String known never to be empty
import CiderSite
import TypedHTML

let title = "Delivery?"
let item = Accordion.Item(title: title, children: [])
