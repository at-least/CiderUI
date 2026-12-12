// error: incorrect argument labels in call (have 'ariaLabel:home:wordmark:skipLabel:openAriaLabel:closeAriaLabel:section:', expected 'wordmark:home:section:otherSections:ariaLabel:skipLabel:openAriaLabel:closeAriaLabel:footer:current:fileID:line:')
import CiderConsole

let sidebar = ConsoleSidebar(
  ariaLabel: "Console", home: "/", wordmark: "Acme", skipLabel: "Skip to Content",
  openAriaLabel: "Menu", closeAriaLabel: "Close",
  section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")))
