// error: cannot convert value of type 'String' to expected argument type 'ARIACurrent'
import TypedHTML

let state = "pgae"
let link = A(href: "/", aria: ARIA(current: state), children: ["Home"])
