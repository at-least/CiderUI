// error: 'link' is unavailable: link takes a URLValue, not a String: write .link(URLValue(text)) for a URL made at run time
import CiderSite

let path = "/store"
let link = GlobalNav.Link(label: "Store", action: .link(path))
