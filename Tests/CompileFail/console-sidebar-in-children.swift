// error: a sidebar is no flow a page places: give it to ConsoleContent(sidebar:), which writes it with the button that opens it below 1024px
import CiderConsole

let content = ConsoleContent(
  title: "Jobs",
  children: [
    ConsoleSidebar(
      wordmark: "Acme", home: "/",
      section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
      ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  ])
