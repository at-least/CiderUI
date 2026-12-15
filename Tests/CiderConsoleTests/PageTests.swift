import CiderIcons
import Testing
import TypedHTML

@testable import CiderConsole

private func sidebar(wordmark: Words) -> ConsoleSidebar {
  ConsoleSidebar(
    wordmark: wordmark, home: "/",
    section: ConsoleSidebar.Section(
      item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs", icon: Lucide.clock())),
    ariaLabel: "Console", skipLabel: "Skip to Content", openAriaLabel: "Menu",
    closeAriaLabel: "Close", current: "/jobs")
}

private func content(title: Words, wordmark: Words) -> ConsoleContent {
  ConsoleContent(sidebar: sidebar(wordmark: wordmark), title: title)
}

@Test func aConsolePageOfEveryKindOfReferencePassesThePageCheck() {
  let page = ConsolePage(
    lang: "en", scheme: .light,
    content: ConsoleContent(
      sidebar: sidebar(wordmark: "Acme"), title: "Jobs",
      children: [
        ConsoleSection(
          title: "All",
          children: [
            ConsoleTable(
              column: ConsoleTableColumn(label: "Job") {
                ConsoleTableCell(label: $0, href: "/jobs/7")
              },
              rows: ["backup"]),
            ConsoleButton(label: "Delete…", action: .command(.showModal, for: "delete")),
          ])
      ]),
    overlays: [
      ConsoleDialog(
        id: "delete", title: "Delete the job?",
        action: ConsoleButton(label: "Delete", action: .submit()))
    ])
  #expect(
    page.document.render().html.hasPrefix(#"<!DOCTYPE html><html class="cui-light" lang="en">"#))
  #expect(page.document.check() == [])
}
