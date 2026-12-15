// error: href takes a URLValue, not a String: write URLValue(text) for a URL made at run time
import CiderSite
import TypedHTML

let link = Link(href: SiteStylesheet.path, rel: "stylesheet")
