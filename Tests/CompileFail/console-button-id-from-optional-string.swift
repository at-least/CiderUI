// error: id takes an ID, not a String: pass along the ID the value was made as, or write "\(text)" for a String known to be one token; an id made of a row's key is ("row-" as ID).extended(byKey: key); for a String?, text.map { "\($0)" }
import CiderConsole

let slug = ["save"].first
let button = ConsoleButton(label: "Save", action: .submit(), id: slug)
