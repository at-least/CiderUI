// error: GlobalNav takes link: the first and otherLinks: the rest, so it has one at least
import CiderSite

let nav = GlobalNav(
  wordmark: "Cider", home: "/", links: [GlobalNav.Link(label: "Store", action: .link("/store"))],
  ariaLabel: "Global", skipLabel: "Skip to Content", openAriaLabel: "Menu", closeAriaLabel: "Close")
