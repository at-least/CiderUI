// error: name takes an ID, not a String: pass along the ID the value was made as, or write "\(text)" for a String known to be one token; an id made of a row's key is ("row-" as ID).extended(byKey: key)
import CiderSite

let name = "model"
let group = OptionGroup(name: name, value: nil, options: [])
