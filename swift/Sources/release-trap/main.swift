// Decision 131: swift/scripts/release-trap.sh builds this optimized and wants this line's trap on standard error.
import CiderSite

_ = GlobalNav(
  wordmark: "Cider", home: "", link: GlobalNav.Link(label: "Store", action: .link("/store")),
  ariaLabel: "Global", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
