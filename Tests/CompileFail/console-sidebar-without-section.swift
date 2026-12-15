// error: ConsoleSidebar requires section: the first ConsoleSidebar.Section(title:item:), otherSections: the rest
import CiderConsole

let sidebar = ConsoleSidebar(
  wordmark: "Acme", home: "/", ariaLabel: "Console", skipLabel: "Skip to Content",
  openAriaLabel: "Menu", closeAriaLabel: "Close")
