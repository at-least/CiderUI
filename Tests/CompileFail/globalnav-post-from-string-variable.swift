// error: 'post' is unavailable: post takes a URLValue, not a String: write .post(URLValue(text)) for a URL made at run time
import CiderSite

let path = "/sign-out"
let link = GlobalNav.Link(label: "Sign Out", action: .post(path))
