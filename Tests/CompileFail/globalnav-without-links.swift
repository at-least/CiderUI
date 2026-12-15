// error: GlobalNav requires link: the first GlobalNav.Link(label:action:), otherLinks: the rest
import CiderSite

let nav = GlobalNav(
  wordmark: "Cider", home: "/", ariaLabel: "Global", skipLabel: "Skip to Content",
  openAriaLabel: "Menu",
  closeAriaLabel: "Close")
