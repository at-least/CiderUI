// Decision 131: built optimized by swift/scripts/gate.sh, which wants this line's trap named on standard error.
import CiderSite

_ = GlobalNav(
  wordmark: "Cider", home: "", link: GlobalNav.Link(label: "Store", action: .link("/store")),
  ariaLabel: "Global", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
