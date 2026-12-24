// error: cannot convert value of type '[String]' to expected argument type '[Class]'
import CiderSite
import TypedHTML

let set = "cui"
let pill = PillButton(label: "Buy", action: .button(), class: ["\(set)-skip"])
