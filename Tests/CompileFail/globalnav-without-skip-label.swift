// error: missing argument for parameter 'skipLabel' in call
import CiderSite

let nav = GlobalNav(
  wordmark: "Cider", home: "/", link: GlobalNav.Link(label: "Store", action: .link("/store")),
  ariaLabel: "Global", openAriaLabel: "Menu", closeAriaLabel: "Close")
