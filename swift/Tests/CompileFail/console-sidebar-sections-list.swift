// error: ConsoleSidebar takes section: the first and otherSections: the rest, so it has one at least
import CiderConsole

let sidebar = ConsoleSidebar(
  wordmark: "Acme", home: "/",
  sections: [ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs"))],
  ariaLabel: "Console", skipLabel: "Skip to Content", openAriaLabel: "Menu",
  closeAriaLabel: "Close")
