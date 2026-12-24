// error: a Class is a whole literal, as "card", with nothing interpolated: a class chosen at run time is a switch over whole literals, as [wide ? "card-wide" : "card"]
import CiderSite
import TypedHTML

let set = "cui"
let pill = PillButton(label: "Buy", action: .button(), class: ["\(set)-skip"])
