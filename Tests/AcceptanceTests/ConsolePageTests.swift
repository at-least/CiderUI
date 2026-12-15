import CiderConsole
import CiderIcons
import Testing
import TypedHTML

private func content(title: Words, wordmark: Words) -> ConsoleContent {
  ConsoleContent(
    sidebar: ConsoleSidebar(
      wordmark: wordmark, home: "/",
      section: ConsoleSidebar.Section(
        item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs", icon: Lucide.clock())),
      ariaLabel: "Console", skipLabel: "Skip to Content", openAriaLabel: "Menu",
      closeAriaLabel: "Close", current: "/jobs"),
    title: title)
}

@Test func aConsolePageWritesTheDocumentAroundItsContent() {
  let page = ConsolePage(
    lang: "en",
    head: [Link(href: "/site.css", rel: "stylesheet")],
    content: ConsoleContent(title: "Jobs"))
  #expect(
    page.document.render().html
      == #"<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Jobs</title><meta name="viewport" content="width=device-width, initial-scale=1"><link href="\#(ConsoleStylesheet.path)" rel="stylesheet"><link href="/site.css" rel="stylesheet"></head><body class="cui-console-page"><div class="cui-console-content"><main id="main" class="cui-console-content-main" tabindex="-1"><header class="cui-console-header"><h1 class="cui-console-h2">Jobs</h1></header></main></div></body></html>"#
  )
  #expect(page.document.check() == [])
}

@Test func aConsolePagesTitleNamesTheSiteAfterThePage() {
  let jobs = ConsolePage(
    lang: "en", content: content(title: "Jobs", wordmark: "Acme"))
  let home = ConsolePage(
    lang: "en", content: content(title: "Acme", wordmark: "Acme"))
  #expect(jobs.document.render().html.contains("<title>Jobs - Acme</title>"))
  #expect(home.document.render().html.contains("<title>Acme</title>"))
}

@Test func aRefusalInsideAConsolePartNamesTheSitesLine() {
  let line = #line + 1
  let back = ConsoleContent.Back(label: "Jobs", href: "#nowhere")
  let content = ConsoleContent(back: back, title: "Job")
  let page = Document(lang: "en", head: Head(title: "x"), body: Body(children: [content]))
  let refusals = page.check()
  #expect(
    refusals.map(\.description) == [
      "AcceptanceTests/ConsolePageTests.swift:\(line): body > div > main > header > a: href names an id no element has: give the element it means the id it names, percent-decoded, or link elsewhere"
    ])
  #expect(refusals.map(\.value) == ["#nowhere"])
}
