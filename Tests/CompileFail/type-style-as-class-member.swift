// error: type 'Array<Class>.ArrayLiteralElement' (aka 'Class') has no member 'headline'
import CiderSite
import TypedHTML

let title = H1(class: [.headline], children: ["Store"])
