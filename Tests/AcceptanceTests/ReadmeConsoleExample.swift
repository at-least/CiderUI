import CiderConsole
import TypedHTML

let jobsPage = ConsolePage(
  lang: "en",
  content: ConsoleContent(
    sidebar: ConsoleSidebar(
      wordmark: "Acme", home: "/",
      section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
      ariaLabel: "Console", skipLabel: "Skip to Content", openAriaLabel: "Menu",
      closeAriaLabel: "Close"),
    title: "Jobs",
    children: [
      ConsoleTable(column: ConsoleTableColumn(label: "Job") { $0 }, rows: ["Backup", "Report"])
    ]))

let jobsHTML = jobsPage.document.render().html
