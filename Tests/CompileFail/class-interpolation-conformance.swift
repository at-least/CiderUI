// error: extension declares a conformance of imported type 'Class' to imported protocol 'ExpressibleByStringInterpolation'; the owners of 'TypedHTML' have marked this conformance as unavailable
import CiderSite
import TypedHTML

extension Class: ExpressibleByStringInterpolation {}
let set = "cui"
let pill = PillButton(label: "Buy", action: .button(), class: ["\(set)-skip"])
